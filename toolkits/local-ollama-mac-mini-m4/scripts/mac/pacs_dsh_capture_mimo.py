#!/usr/bin/env python3
"""DSH-01 capture-only: no forwarding, no model loading, no production edits."""
import argparse, errno, hashlib, http.client, json, os, runpy, signal, socket
import subprocess, sys, tempfile, threading, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path('/Volumes/SSD/AI-Workspace')
HIST = ROOT/'pacs-g6.4/logs/dsh-local-integration-20261121-134903'
CLI = '/usr/local/bin/dsh'
TAG = 'mimo-v2.6:9b-q4_K_M'
TASK = 'Reply with exactly PACS-DSH-MIMO-OK and nothing else.'
GUARD_SHA = '1fa3c2ff006eebcc482e815ed67d08faabf2181f925675bc1f94fc18f64fa921'
DISABLE = ('session-title-llm','tool-working-directory','llm-deepseek','llm-deepseek-account','deepseek-account','credentials','otel','session-telemetry-otel','web-search-deepseek','web-deepseek-api','web-fetch-http','remote-access')
MINIMAL = ('bash','pwsh','jobs','fs','fs-search','skill','agent-team','subagent-control','subagent','subagent-fork','workflow','todo','goal','web','mcp-resources')


def require(ok, msg):
    if not ok: raise RuntimeError(msg)


def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()


def validate(b):
    require(isinstance(b,dict) and b.get('model')==TAG and b.get('stream') is True,'model/stream mismatch')
    require(type(b.get('max_tokens')) is int and b['max_tokens']==128 and 'max_completion_tokens' not in b,'output cap mismatch')
    require(b.get('tools') in (None,[]) and b.get('functions') in (None,[]) and b.get('n',1)==1,'unexpected tools/choices')
    ms=b.get('messages'); require(isinstance(ms,list) and ms,'missing messages')
    sizes=[]; task_seen=False
    for m in ms:
        require(isinstance(m,dict) and m.get('role') in ('system','user') and not m.get('tool_calls') and not m.get('function_call'),'unexpected role/call')
        c=m.get('content')
        if isinstance(c,list):
            require(all(isinstance(x,dict) and set(x)=={'type','text'} and x['type']=='text' and isinstance(x['text'],str) for x in c),'nontext content')
            c=''.join(x['text'] for x in c)
        require(isinstance(c,str),'nontext message')
        sizes.append(len(c.encode('utf-8')))
        task_seen |= m['role']=='user' and TASK in c
    require(task_seen and sum(sizes)<=1800,'task or text byte gate')
    return dict(model=TAG,stream=True,max_tokens=128,tool_count=0,has_images=False,message_utf8_bytes=sizes)


class Capture(ThreadingHTTPServer):
    daemon_threads=True
    def __init__(self):
        super().__init__(('127.0.0.1',0),Handler)
        self.lock=threading.Lock(); self.phase='locked'; self.counts={'locked':0,'capture':0}; self.errors=[]; self.records=[]


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def reply(self,status,obj):
        raw=json.dumps(obj).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(raw))); self.end_headers(); self.wfile.write(raw)
    def do_GET(self):
        if self.path=='/v1/models': self.reply(200,{'object':'list','data':[{'id':TAG,'object':'model'}]})
        else:
            with self.server.lock: self.server.errors.append('unexpected GET')
            self.reply(404,{'error':{'message':'PACS_REJECTED'}})
    def do_POST(self):
        s=self.server
        try:
            with s.lock:
                phase=s.phase; s.counts[phase]+=1; count=s.counts[phase]
            require(phase=='capture' and count==1 and self.path=='/v1/chat/completions','unexpected POST')
            n=int(self.headers.get('Content-Length','0')); require(0<n<=65536,'request size')
            self.connection.settimeout(3); raw=self.rfile.read(n); require(len(raw)==n,'truncated request')
            rec=validate(json.loads(raw)); rec.update(request_bytes=n,path=self.path)
            with s.lock: s.records.append(rec)
            self.reply(400,{'error':{'type':'invalid_request_error','message':'PACS_CAPTURE_ONLY_NO_INFERENCE'}})
        except Exception as e:
            with s.lock: s.errors.append(str(e))
            try: self.reply(400,{'error':{'message':'PACS_REJECTED'}})
            except OSError: pass


def stop_owned(p):
    if p is None: return True
    if p.poll() is None:
        require(os.getpgid(p.pid)==p.pid,'owned group identity mismatch')
        os.killpg(p.pid,signal.SIGTERM)
        try: p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            if p.poll() is None and os.getpgid(p.pid)==p.pid: os.killpg(p.pid,signal.SIGKILL)
            p.wait(timeout=5)
            return False
    end=time.monotonic()+3
    while time.monotonic()<end:
        try: os.killpg(p.pid,0)
        except ProcessLookupError: return True
        except PermissionError: return False
        time.sleep(.1)
    return False


def self_test():
    good=dict(model=TAG,stream=True,max_tokens=128,messages=[dict(role='user',content=TASK)])
    require(validate(good)['tool_count']==0,'valid capture rejected')
    for patch in (dict(model='other'),dict(stream=False),dict(max_tokens=1),dict(tools=[{}]),dict(messages=[dict(role='user',content='other')]),dict(messages=[dict(role='user',content=[dict(type='image_url',image_url={})])])):
        try: validate(dict(good,**patch))
        except RuntimeError: pass
        else: raise RuntimeError('bad wire accepted')
    s=Capture(); t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
    try:
        s.phase='capture'
        for _ in range(2):
            c=http.client.HTTPConnection('127.0.0.1',s.server_port,timeout=3)
            c.request('POST','/v1/chat/completions',json.dumps(good),{'Content-Type':'application/json'}); r=c.getresponse(); require(r.status==400,'not capture rejection');r.read();c.close()
        require(len(s.records)==1 and s.counts['capture']==2 and len(s.errors)==1,'repeat not rejected')
    finally: s.shutdown();s.server_close();t.join()
    print('CAPTURE_SELF_TEST=PASS (wire 7/7, HTTP single/repeat PASS)')


def main():
    require(sys.platform=='darwin','macOS required')
    home=Path.home().resolve(); os.umask(0o077)
    protected={home/'.dsh/profiles/desktop/cordis.patch.yml':'93a74b8cf5bc1baa7e2b114f4f04677cd9bd6c2ef5c0a9f791b5593850e54926',home/'.dsh/profiles/headless/cordis.patch.yml':'ef189a8c27db6d63930aa3046a3040482e952eafcb7487c644d508e8d461f027',HIST/'pacs-local-provider.patch.yml':'64f308b344e8cb273695157592609d758581f8b628135648de8cc4057a1bb7a2',HIST/'pacs-minimal-smoke.patch.yml':'18566c4a7618c3fcf4e69840bec8459ea1c674ac794a9a47cf7112d2bd856c6d'}
    require(all(sha(p)==v for p,v in protected.items()),'protected baseline changed')
    require(Path(CLI).resolve()==Path('/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh'),'CLI target changed')
    guard=home/'Downloads/pacs_mimo_t6b.py'; require(sha(guard)==GUARD_SHA,'T6-B guard hash mismatch')
    g=runpy.run_path(str(guard),run_name='pacs_capture_guard_import'); fast,slow,identity=g['setup']()
    require(not g['residents'](11434) and identity(clean=True),'Ollama not idle')
    out=Path(tempfile.mkdtemp(prefix='dsh-mimo-capture-',dir=ROOT/'evidence')).resolve(); print('LOG_DIR=',out,flush=True)
    s=Capture(); thread=threading.Thread(target=s.serve_forever,daemon=True);thread.start()
    port=s.server_port; p=None; halt=threading.Event(); errors=[]; last={}; monitors=[]; ok=False; cleanup=False
    def watch(name,fn,interval):
        with (out/(name+'.jsonl')).open('w',buffering=1) as f:
            while not halt.is_set():
                t=time.monotonic()
                try:
                    row=fn(); f.write(json.dumps(dict(time=time.time(),**row))+'\n'); require(not row.get('error'),str(row.get('error')))
                    if name=='slow': require(not g['residents'](11434) and identity(clean=True),'unexpected model activity')
                    last[name]=time.monotonic()
                except Exception as e: errors.append(name+': '+str(e)); return
                halt.wait(max(0,interval-(time.monotonic()-t)))
    def check():
        require(not errors and not s.errors,'monitor/capture fault: '+str((errors+s.errors)[:1]))
        require(all(k in last and time.monotonic()-last[k]<=v for k,v in [('fast',1.5),('slow',5)]),'stale monitor')
    def launch(args,name):
        nonlocal p
        check()
        with (out/(name+'.out')).open('x') as o,(out/(name+'.err')).open('x') as e:
            p=subprocess.Popen(['/usr/bin/sandbox-exec','-f',str(sb)]+args,cwd=work,env=env,stdout=o,stderr=e,start_new_session=True)
        end=time.monotonic()+90
        while p.poll() is None:
            check(); require(time.monotonic()<end,'child deadline'); time.sleep(.05)
        rc=p.returncode; require(stop_owned(p),'owned child group remains');p=None;check();return rc
    try:
        for name,fn,interval in [('fast',fast,.25),('slow',slow,1)]:
            t=threading.Thread(target=watch,args=(name,fn,interval),daemon=True);t.start();monitors.append(t)
        end=time.monotonic()+5
        while len(last)<2 and not errors and time.monotonic()<end: time.sleep(.03)
        check()
        provider=out/'provider.patch.yml'; raw=(HIST/'pacs-local-provider.patch.yml').read_text(); target='baseURL: http://127.0.0.1:18861/v1'; local=f'baseURL: http://127.0.0.1:{port}/v1'
        require(raw.count(target)==1 and raw.count('contextWindow: 2048')==1 and 'maxTokens: 128' in raw and 'pacs-qwen36-vlm' in raw,'overlay anchors mismatch')
        provider.write_text(raw.replace(target,local).replace('contextWindow: 2048','contextWindow: 6400').replace('pacs-qwen36-vlm',TAG))
        minimal=out/'minimal.patch.yml'; minimal.write_bytes((HIST/'pacs-minimal-smoke.patch.yml').read_bytes())
        aux=out/'isolation.patch.yml'; aux.write_text(''.join(f'- id: {x}\n  disabled: true\n' for x in DISABLE))
        sb=out/'dsh.sb'; sb.write_text('\n'.join(['(version 1)','(allow default)','(deny network*)',f'(allow network-outbound (remote ip "localhost:{port}"))',f'(deny file-read* (subpath {json.dumps(str(home))}))','(deny file-write*)',f'(allow file-write* (subpath {json.dumps(str(out))}) (literal "/dev/null"))'])+'\n')
        h,work,tmp=(out/x for x in ('home','work','tmp'))
        for x in (h,work,tmp): x.mkdir()
        env=dict(HOME=str(h),DSH_HOME=str(h/'.dsh'),TMPDIR=str(tmp)+'/',XDG_CONFIG_HOME=str(h/'.config'),XDG_CACHE_HOME=str(h/'.cache'),XDG_DATA_HOME=str(h/'.local/share'),PATH='/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',LANG='en_US.UTF-8',PACS_LOCAL_API_KEY='local-placeholder',NO_PROXY='*',no_proxy='*',DSH_TELEMETRY_DISABLED='1',HF_HUB_OFFLINE='1',DSH_PERMISSION_MODE='read-only')
        probe='''import socket,sys,os,http.client,errno
c=http.client.HTTPConnection('127.0.0.1',int(sys.argv[1]),timeout=3); c.request('GET','/v1/models'); assert c.getresponse().status==200; c.close()
for port in (int(sys.argv[2]),11434):
    try: s=socket.create_connection(('127.0.0.1',port),timeout=3)
    except OSError as e: assert e.errno in (errno.EPERM,errno.EACCES),repr(e)
    else: s.close(); raise RuntimeError('FORBIDDEN_PORT_ALLOWED')
try: os.listdir(sys.argv[3])
except PermissionError: pass
else: raise RuntimeError('PRODUCTION_HOME_READ_ALLOWED')
print('SANDBOX_PROBE=PASS')'''
        with socket.socket() as decoy:
            decoy.bind(('127.0.0.1',0));decoy.listen()
            require(launch([sys.executable,'-c',probe,str(port),str(decoy.getsockname()[1]),str(home/'.dsh')],'sandbox-test')==0,'sandbox probe failed')
        print('SANDBOX_PROBE=PASS',flush=True)
        args=[CLI,'--profile','headless']+sum((['--patch',str(x)] for x in (provider,minimal,aux)),[])
        require(launch(args+['--dump-config'],'config')==0,'isolated config failed')
        import yaml
        from yaml.nodes import MappingNode,SequenceNode,ScalarNode
        cp=out/'config.out'; require(cp.stat().st_size<=2*1024*1024,'config too large'); text=cp.read_text()
        require(text.count(local)==1 and TAG in text and 'contextWindow: 6400' in text and 'maxTokens: 128' in text,'provider config mismatch')
        rows={};seen=set()
        def walk(node):
            if id(node) in seen:return
            seen.add(id(node))
            if isinstance(node,MappingNode):
                fields={k.value:v for k,v in node.value if isinstance(k,ScalarNode)}; rid=fields.get('id');flag=fields.get('disabled')
                if isinstance(rid,ScalarNode): rows.setdefault(rid.value,[]).append(getattr(flag,'value',None))
                for k,v in node.value: walk(v)
            elif isinstance(node,SequenceNode):
                for v in node.value:walk(v)
        walk(yaml.compose(text)); require(all(rows.get(x) and all(v=='true' for v in rows[x]) for x in DISABLE+MINIMAL),'disabled rows not verified')
        require(s.counts['locked']==0,'bootstrap POST'); print('ISOLATED_CONFIG=PASS',flush=True)
        with s.lock:s.phase='capture'
        rc=launch(args+['--json','--permission-mode','read-only','--approval-policy','never',TASK],'dsh')
        require(rc==1 and s.counts['capture']==1 and len(s.records)==1,'capture exit/count mismatch')
        check();ok=True
    except (Exception,KeyboardInterrupt) as e: errors.append(str(e))
    finally:
        with s.lock:s.phase='locked'
        try: cleanup=stop_owned(p)
        except Exception as e: errors.append('cleanup: '+str(e));cleanup=False
        halt.set()
        for t in monitors:t.join(timeout=5)
        cleanup=cleanup and all(not t.is_alive() for t in monitors)
        s.shutdown();s.server_close();thread.join(timeout=5)
        cleanup=cleanup and not thread.is_alive()
        try:
            unchanged=all(sha(p)==v for p,v in protected.items()); idle=not g['residents'](11434) and identity(clean=True)
        except Exception as e:errors.append(str(e));unchanged=idle=False
        result=dict(passed=ok and cleanup and unchanged and idle and not errors and not s.errors,cleanup=cleanup,protected_unchanged=unchanged,ollama_idle=idle,counts=s.counts,forwarded=0,wire=s.records,errors=errors+s.errors)
        (out/'result.json').write_text(json.dumps(result,indent=2)+'\n'); print(json.dumps(result,indent=2));print('DSH_CAPTURE_RESULT='+('PASS' if result['passed'] else 'NOT_PASSED'))
    return 0 if result['passed'] else 1


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__); modes=parser.add_mutually_exclusive_group(required=True);modes.add_argument('--self-test',action='store_true');modes.add_argument('--run',action='store_true');args=parser.parse_args()
    try:
        if args.self_test: self_test()
        else:
            require(input('Confirm other agents idle and CI VMs stopped; type DSH-MIMO-CAPTURE: ')=='DSH-MIMO-CAPTURE','cancelled');sys.exit(main())
    except (Exception,KeyboardInterrupt) as e:print('BLOCKED:',e,file=sys.stderr);sys.exit(1)
