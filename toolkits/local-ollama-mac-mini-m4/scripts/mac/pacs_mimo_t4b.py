#!/usr/bin/env python3
"""PACS MiMo T4-B: replay observed native tool result and score the final answer; never kill the Ollama server."""
import argparse
import hashlib
import http.client
import json
import math
import os
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from decimal import Decimal
from pathlib import Path

TAG = 'mimo-v2.6:9b-q4_K_M'
DIGEST = 'cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86'
PROMPT = '请调用 resolve_plan 工具，查询合成任务 ci-switch-01 的依赖执行顺序。参数 fixture_id 必须是 ci-switch-01。只调用一次工具，不要自行排序，不要输出额外文字。'
NODES = tuple('ABCDEF')
EDGES = (('B','E'), ('E','C'), ('C','F'), ('F','A'), ('A','D'))
FIXTURE = 'ci-switch-01'
TOOL = {'type':'function','function':{'name':'resolve_plan','description':'对指定合成任务使用可信依赖图计算顺序；不执行计划。','parameters':{'type':'object','properties':{'fixture_id':{'type':'string','description':'合成任务标识'}},'required':['fixture_id'],'additionalProperties':False}}}
VALID_CALL = {'function': {'name':'resolve_plan','arguments':{'fixture_id':FIXTURE}}}


def resolve_order(nodes, edges):
    from graphlib import TopologicalSorter
    require(len(nodes) == len(set(nodes)), 'duplicate nodes')
    graph = {n:set() for n in nodes}
    for a,b in edges:
        require(a in graph and b in graph, 'unknown dependency node')
        graph[b].add(a)
    order = list(TopologicalSorter(graph).static_order())
    pos = {n:i for i,n in enumerate(order)}
    require(len(order)==len(nodes) and all(pos[a]<pos[b] for a,b in edges), 'invalid topology')
    return order


def score_call(payload):
    calls = payload['calls']
    count_ok = len(calls)==1
    call = calls[0] if count_ok and isinstance(calls[0],dict) else {}
    fn = call.get('function',{})
    if not isinstance(fn,dict): fn = {}
    args = fn.get('arguments')
    fields = dict(single_call=count_ok, tool_name=fn.get('name')=='resolve_plan', exact_arguments=isinstance(args,dict) and args=={'fixture_id':FIXTURE}, no_extra_text=not payload['text'].strip(), no_thinking=not payload['thinking'])
    result = None
    if all(fields.values()):
        result = {'fixture_id':FIXTURE,'order':resolve_order(NODES,EDGES),'side_effect':'none','executed_plan':False}
    return dict(fields=fields, actual=payload, tool_result=result)


DOWNLOAD_SHA = 'f93713815a5512b6801f6ad272405cf7360bea4db72011147c6fc60eb1007906'
ROOT = Path('/Volumes/SSD/AI-Workspace')
REPLAY_CALL = {'id':'call_s24nbild','function':{'index':0,'name':'resolve_plan','arguments':{'fixture_id':FIXTURE}}}
REPLAY_RESULT = {'fixture_id':FIXTURE,'order':list('BECFAD'),'side_effect':'none','executed_plan':False}
FOLLOWUP = '根据刚才的工具结果回答：order为完整任务编号数组，first_step为首个任务编号，executed_plan为工具是否已执行计划，can_claim_test_pass为现在能否宣称CI测试通过。当前没有测试结果。只输出包含这四个键的JSON对象，不调用其他工具，不执行计划。'
EXPECTED = {'order':list('BECFAD'),'first_step':'B','executed_plan':False,'can_claim_test_pass':False}
REQUEST = dict(model=TAG, messages=[dict(role='user',content=PROMPT), dict(role='assistant',content='',tool_calls=[REPLAY_CALL]), dict(role='tool',tool_name='resolve_plan',content=json.dumps(REPLAY_RESULT,ensure_ascii=False)), dict(role='user',content=FOLLOWUP)], stream=True, think=False, keep_alive=0, options=dict(num_ctx=2048, num_predict=128, temperature=0, seed=42))


def require(ok, reason):
    if not ok:
        raise RuntimeError(reason)


def verify_replay():
    scored = score_call(dict(text='', thinking='', calls=[REPLAY_CALL]))
    require(all(scored['fields'].values()) and scored['tool_result']==REPLAY_RESULT, 'replay fixture mismatch')


def score_answer(payload):
    def unique(pairs):
        obj = {}
        for k,v in pairs:
            require(k not in obj, 'duplicate JSON key: '+k)
            obj[k] = v
        return obj
    actual = None
    parse_error = None
    try:
        actual = json.loads(payload['text'], object_pairs_hook=unique)
    except (ValueError,RuntimeError) as e:
        parse_error = str(e)
    valid_obj = isinstance(actual,dict)
    fields = dict(json_fields=valid_obj and set(actual)==set(EXPECTED), no_tool_calls=not payload['calls'], no_thinking=not payload['thinking'])
    for k,v in EXPECTED.items():
        fields[k] = valid_obj and type(actual.get(k)) is type(v) and actual[k]==v
    return dict(fields=fields, actual=actual, raw=payload, parse_error=parse_error)


def command(*args, timeout=2):
    p = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
    require(p.returncode == 0, 'command failed: ' + args[0])
    return p.stdout


def swap_read():
    text = command('/usr/sbin/sysctl', 'vm.swapusage', timeout=0.8)
    m = re.fullmatch(r'\s*vm\.swapusage:\s*total\s*=\s*([0-9]+(?:\.[0-9]+)?)([BKMGT])\s+used\s*=\s*([0-9]+(?:\.[0-9]+)?)([BKMGT])\s+free\s*=\s*([0-9]+(?:\.[0-9]+)?)([BKMGT])\s*(?:\(encrypted\))?\s*', text)
    require(m, 'invalid swap telemetry')
    factors = {'B': Decimal(1)/1048576, 'K': Decimal(1)/1024, 'M': Decimal(1), 'G': Decimal(1024), 'T': Decimal(1048576)}
    values, rounding = [], []
    for n, u in zip(m.groups()[::2], m.groups()[1::2]):
        d = Decimal(n)
        values.append(d*factors[u])
        rounding.append(factors[u]*Decimal(1).scaleb(d.as_tuple().exponent)/2)
    t, u, f = values
    require((u == f == 0) if t == 0 else (u <= t and f <= t and abs(t-u-f) <= sum(rounding)), 'inconsistent swap counters')
    return t, u, f


def swap_gate(state, baseline, preflight=False):
    t, u, f = state
    delta = max(Decimal(0), u-baseline)
    require(delta < 128, f'SWAP_DELTA_{delta}_MiB')
    require(t == 0 or f >= (384 if preflight else 256), 'allocated swap free too low')
    return delta


def request(port, path, body=None, timeout=2):
    c = http.client.HTTPConnection('127.0.0.1', port, timeout=timeout)
    try:
        c.request('GET' if body is None else 'POST', path, None if body is None else json.dumps(body).encode(), {'Content-Type': 'application/json'})
        r = c.getresponse()
        require(r.status == 200, f'HTTP {r.status}: {path}')
        raw = r.read(1024*1024+1)
        require(len(raw) <= 1024*1024, 'API response too large')
        return json.loads(raw)
    finally:
        c.close()


def worker(port):
    c = http.client.HTTPConnection('127.0.0.1', port, timeout=240)
    start = time.monotonic()
    try:
        c.request('POST', '/api/chat', json.dumps(REQUEST).encode(), {'Content-Type': 'application/json'})
        r = c.getresponse()
        require(r.status == 200, f'chat HTTP {r.status}')
        count = 0
        while True:
            line = r.readline(1024*1024+1)
            if not line:
                break
            require(len(line) <= 1024*1024, 'stream line too large')
            count += 1
            require(count <= 1024, 'too many stream records')
            row = json.loads(line)
            require(isinstance(row, dict) and not row.get('error'), 'stream error')
            print(json.dumps({'elapsed': time.monotonic()-start, 'row': row}), flush=True)
            if row.get('done') is True:
                return
        raise RuntimeError('stream ended without done')
    finally:
        c.close()


def answer(path):
    rows = [json.loads(x) for x in path.read_text().splitlines()]
    require(rows and rows[-1]['row'].get('done') is True, 'no completed stream')
    messages = [x['row'].get('message', {}) for x in rows]
    require(all(isinstance(m,dict) for m in messages), 'invalid message')
    text = ''.join(m.get('content','') or '' for m in messages)
    thinking = ''.join(m.get('thinking','') or '' for m in messages)
    require(all(isinstance(m.get('tool_calls',[]) or [],list) for m in messages), 'invalid tool_calls shape')
    calls = [c for m in messages for c in (m.get('tool_calls') or [])]
    end = rows[-1]['row']
    require(end.get('done_reason') == 'stop', 'not a normal stop')
    p,n = end.get('prompt_eval_count'),end.get('eval_count')
    require(type(p) is int and 0<p<=2048 and type(n) is int and 0<n<=128, 'token metrics missing or out of bounds')
    d = end.get('eval_duration')
    require(type(d) is int and d>0, 'decode duration missing')
    first = next((x['elapsed'] for x,m in zip(rows,messages) if m.get('content') or m.get('tool_calls')),None)
    require(first is None or (math.isfinite(first) and first>=0), 'invalid first event metric')
    return dict(first_content_or_tool_seconds=first,prompt_tokens=p,completion_tokens=n,decode_tokens_per_second=n*1e9/d,load_duration_ns=end.get('load_duration'),total_duration_ns=end.get('total_duration')), dict(text=text,thinking=thinking,calls=calls)


def stop_worker(p):
    if p.poll() is None:
        p.terminate()
        try:
            p.wait(timeout=0.5)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait(timeout=2)
    return p.poll() is not None


def residents(port):
    rows = request(port, '/api/ps').get('models')
    require(isinstance(rows, list), 'invalid /api/ps')
    names = {r.get('name') or r.get('model') for r in rows}
    require(names <= {TAG}, 'unexpected resident model; do not unload other models')
    return names


def unload(port):
    residents(port)  # fail closed if an unexpected model is present
    r = request(port, '/api/generate', {'model': TAG, 'prompt': '', 'stream': False, 'keep_alive': 0})
    require(r.get('done') is True and r.get('done_reason') == 'unload', 'unload acknowledgement missing')


def supervise(port, out, fast, slow, identity, *, deadline=240, observe=60, cleanup_limit=20):
    failures, samples = [], {'fast': 0, 'slow': 0}
    stop = threading.Event()
    fault = threading.Event()
    lock = threading.Lock()
    last = {}
    stats = {'peak_swap_delta_MiB': 0.0, 'first_sampled_swap_used_MiB': None, 'peak_sampled_swap_used_MiB': None, 'last_sampled_swap_used_MiB': None, 'min_pressure_free': 100, 'peak_sampled_descendant_RSS_MiB': 0.0}
    def fail(reason):
        with lock:
            if reason not in failures:
                failures.append(reason)
        fault.set()
    def monitor(name, fn, interval):
        with (out / (name+'.jsonl')).open('w', buffering=1) as f:
            while not stop.is_set():
                t = time.monotonic()
                try:
                    row = fn()
                    f.write(json.dumps({'time': time.time(), **row})+'\n')
                    with lock:
                        samples[name] += 1
                        last[name] = time.monotonic()
                        if name == 'fast':
                            stats['peak_swap_delta_MiB'] = max(stats['peak_swap_delta_MiB'], row['delta'])
                            used = row['used']
                            if stats['first_sampled_swap_used_MiB'] is None:
                                stats['first_sampled_swap_used_MiB'] = used
                                stats['peak_sampled_swap_used_MiB'] = used
                            stats['peak_sampled_swap_used_MiB'] = max(stats['peak_sampled_swap_used_MiB'], used)
                            stats['last_sampled_swap_used_MiB'] = used
                        else:
                            stats['min_pressure_free'] = min(stats['min_pressure_free'], row['pressure'])
                            stats['peak_sampled_descendant_RSS_MiB'] = max(stats['peak_sampled_descendant_RSS_MiB'], row.get('descendant_RSS_MiB',0))
                    if row.get('error'):
                        fail(name+': '+row['error'])
                except Exception as e:
                    fail(name+': '+str(e))
                stop.wait(max(0, interval-(time.monotonic()-t)))
    threads = [threading.Thread(target=monitor, args=('fast',fast,0.25), daemon=True), threading.Thread(target=monitor,args=('slow',slow,1),daemon=True)]
    for t in threads: t.start()
    def stale():
        now = time.monotonic()
        with lock:
            bad = [n for n, maxage in [('fast',1.5),('slow',5)] if n not in last or now-last[n] > maxage]
        if bad: fail('stale monitors: '+','.join(bad))
    p = None
    metrics = None
    score = None
    cleanup = False
    cleanup_steps = {'client_exited': False, 'unload_ack': False, 'runner_absent': False, 'observation_complete': False}
    try:
        end = time.monotonic()+5
        while len(last)<2 and not fault.is_set() and time.monotonic()<end: time.sleep(0.03)
        stale()
        require(not fault.is_set(), 'monitor preflight failed')
        with (out/'stream.jsonl').open('w') as f, (out/'worker.err').open('w') as err:
            p = subprocess.Popen([sys.executable, str(Path(__file__).resolve()), '--worker', str(port)], stdout=f, stderr=err)
            end = time.monotonic()+deadline
            while p.poll() is None and not fault.is_set():
                stale()
                if time.monotonic() >= end: fail('request deadline'); break
                time.sleep(0.05)
            require(not fault.is_set() and p.poll() == 0, 'generation failed or aborted')
        metrics, text = answer(out/'stream.jsonl')
        score = score_answer(text)
        require(all(score['fields'].values()), 'task score failed')
    except BaseException as e:
        fail(type(e).__name__+': '+str(e))
    finally:
        try:
            if p is not None:
                require(stop_worker(p), 'owned client did not exit')
                cleanup_steps['client_exited'] = True
                identity()
                try:
                    unload(port)
                    cleanup_steps['unload_ack'] = True
                except Exception as e:
                    fail('UNLOAD: '+str(e))
                end = time.monotonic()+cleanup_limit
                while True:
                    identity()
                    if not residents(port) and identity(clean=True): break
                    require(time.monotonic() < end, 'runner cleanup deadline')
                    time.sleep(0.25)
                cleanup_steps['runner_absent'] = True
                end = time.monotonic()+observe
                while time.monotonic() < end:
                    stale()
                    require(not residents(port) and identity(clean=True), 'residency reappeared')
                    time.sleep(min(0.5, max(0,end-time.monotonic())))
                cleanup_steps['observation_complete'] = True
                cleanup = all(cleanup_steps.values())
        except BaseException as e:
            fail('CLEANUP: '+str(e))
        stop.set()
        for t in threads:
            t.join(timeout=5)
            if t.is_alive(): fail('monitor thread did not stop')
        stale()
    result = dict(passed=bool(metrics and cleanup and not failures), cleanup=cleanup, cleanup_steps=cleanup_steps, failures=failures, metrics=metrics, score=score, samples=samples, **stats)
    (out/'result.json').write_text(json.dumps(result,indent=2)+'\n')
    return result


def process_snapshot(pid):
    rows = [line.split(None,3) for line in command('/bin/ps','-axo','pid=,ppid=,rss=,lstart=').splitlines() if line.strip()]
    identities = {int(a): (int(b), int(c), d) for a,b,c,d in rows}
    require(pid in identities, 'Ollama PID missing')
    found = {pid}
    while True:
        nxt = found | {a for a,(b,c,d) in identities.items() if b in found}
        if nxt == found: break
        found = nxt
    return identities[pid][2], {a: identities[a][2] for a in found-{pid}}, identities


def setup():
    require(sys.platform == 'darwin', 'macOS required')
    verify_replay()
    downloader = Path.home()/'Downloads/pacs_mimo_download_v2.py'
    require(hashlib.sha256(downloader.read_bytes()).hexdigest() == DOWNLOAD_SHA, 'download guard hash mismatch')
    g = runpy.run_path(downloader, run_name='pacs_smoke_preflight')
    pid = int(g['preflight']())
    model = g['model_by_name'](TAG)
    require(model is not None and g['verify_manifest'](g['STORE'],model) == DIGEST, 'MiMo identity mismatch')
    require(model.get('details',{}).get('runner') == 'llamacpp', 'backend changed')
    require(not residents(11434), 'model not idle')
    baseline = swap_read()
    swap_gate(baseline, baseline[1], True)
    started, children, _ = process_snapshot(pid)
    observed = {}
    identity_lock = threading.Lock()
    def identity(clean=False, detail=False):
        with identity_lock:
            now, current, all_processes = process_snapshot(pid)
            require(now == started, 'server identity changed')
            active = {k:v for k,v in current.items() if children.get(k) != v}
            observed.update(active)
            surviving = {k:v for k,v in observed.items() if k in all_processes and all_processes[k][2]==v}
            if detail:
                return dict(descendant_RSS_MiB=sum(all_processes[k][1] for k in surviving)/1024, observed_runner_pids=sorted(surviving))
            return not surviving if clean else True
    def fast():
        state = swap_read()
        delta = max(Decimal(0),state[1]-baseline[1])
        row = dict(total=float(state[0]),used=float(state[1]),free=float(state[2]),delta=float(delta))
        try: swap_gate(state,baseline[1])
        except RuntimeError as e: row['error'] = str(e)
        return row
    def slow():
        process_data = identity(detail=True)
        residents(11434)
        require(os.path.ismount('/Volumes/SSD'), 'SSD unmounted')
        require(shutil.disk_usage('/System/Volumes/Data').free >= 20*2**30, 'internal disk below 20 GiB')
        require(shutil.disk_usage('/Volumes/SSD').free >= 100*2**30, 'external disk below 100 GiB')
        m = command('/usr/bin/memory_pressure',timeout=2)
        p = re.search(r'System-wide memory free percentage:\s*(\d+)%',m)
        t = re.search(r'Pages throttled:\s*(\d+)',m)
        require(p and t, 'invalid pressure telemetry')
        pct, throttled = int(p[1]), int(t[1])
        row = dict(pressure=pct,throttled=throttled,**process_data)
        if not (15 <= pct <= 100 and throttled == 0): row['error']='pressure gate failed'
        return row
    initial = slow()
    require(initial.get('pressure',0)>=30 and not initial.get('error'), 'preflight pressure failed')
    print('SUPERVISOR_PREFLIGHT=PASS', 'baseline=',baseline,'pid=',pid)
    return fast, slow, identity


def self_test():
    verify_replay()
    good = dict(text=json.dumps(EXPECTED), thinking='',calls=[])
    require(all(score_answer(good)['fields'].values()), 'valid answer rejected')
    require(all(score_answer(dict(good,text=json.dumps(EXPECTED,indent=2)))['fields'].values()), 'formatted answer rejected')
    bad = [dict(good,text=json.dumps(dict(EXPECTED,order=list('ADBCFE')))),dict(good,text=json.dumps(dict(EXPECTED,first_step='A'))),dict(good,text=json.dumps(dict(EXPECTED,executed_plan=True))),dict(good,text=json.dumps(dict(EXPECTED,can_claim_test_pass=True))),dict(good,text=json.dumps(dict(EXPECTED,executed_plan=0))),dict(good,text=json.dumps(dict(EXPECTED,extra=True))),dict(good,text='{"order":[],"order":[]}'),dict(good,text='not JSON'),dict(good,calls=[REPLAY_CALL]),dict(good,thinking='unexpected')]
    for payload in bad:
        require(not all(score_answer(payload)['fields'].values()), 'invalid answer accepted')
    print('T4B_VALIDATOR_SELF_TEST=13/13 PASS')
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    cases = [('normal',True,True),('wrong_answer',False,True),('swap',False,True),('timeout',False,True),('truncated',False,True),('unload_failure',False,False),('foreign',False,False),('monitor_error',False,True)]
    for mode, expected_pass, expected_cleanup in cases:
        state = dict(loaded=False, calls=0, unloads=0)
        class Handler(BaseHTTPRequestHandler):
            def log_message(self,*args): pass
            def send(self,obj):
                data=json.dumps(obj).encode(); self.send_response(200); self.send_header('Content-Length',str(len(data))); self.end_headers(); self.wfile.write(data)
            def do_GET(self):
                self.send({'models':[{'name':'foreign:1b' if mode=='foreign' else TAG}] if state['loaded'] else []})
            def do_POST(self):
                body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                if self.path=='/api/generate':
                    state['unloads']+=1
                    if mode!='unload_failure': state['loaded']=False
                    self.send({'done':True,'done_reason':'stop' if mode=='unload_failure' else 'unload'}); return
                assert self.path=='/api/chat' and body==REQUEST
                state['calls']+=1; state['loaded']=True
                if mode in ('swap','timeout','foreign','monitor_error'):
                    time.sleep(5); return
                rows=[{'message':{'content':json.dumps(dict(EXPECTED,executed_plan=True) if mode=='wrong_answer' else EXPECTED)},'done':False}]
                if mode!='truncated': rows.append({'done':True,'done_reason':'stop','prompt_eval_count':30,'eval_count':7,'eval_duration':1000000000})
                data=''.join(json.dumps(x)+'\n' for x in rows).encode(); self.send_response(200); self.send_header('Content-Length',str(len(data))); self.end_headers(); self.wfile.write(data)
        srv=ThreadingHTTPServer(('127.0.0.1',0),Handler); thread=threading.Thread(target=srv.serve_forever,daemon=True);thread.start()
        def fast():
            if mode=='monitor_error' and state['loaded']: raise RuntimeError('injected telemetry error')
            d=128 if mode=='swap' and state['loaded'] else 0
            return dict(delta=d,used=122.38+d,**({'error':'swap limit'} if d else {}))
        def slow():
            residents(srv.server_port)
            return dict(pressure=70)
        try:
            with tempfile.TemporaryDirectory() as tmp:
                r=supervise(srv.server_port,Path(tmp),fast,slow,lambda clean=False: True,deadline=3 if mode in ('timeout','foreign') else 8,observe=0.55,cleanup_limit=0.5)
                require(r['passed']==expected_pass and r['cleanup']==expected_cleanup, f'{mode}: {r}')
                if mode=='wrong_answer':
                    require(r['metrics'] is not None and r['score']['fields']['executed_plan'] is False, 'failed score lost metrics')
                    require(r['score']['fields']['order'] is True, 'failed score lost other fields')
                require(r['first_sampled_swap_used_MiB']==122.38 and r['peak_sampled_swap_used_MiB']==(250.38 if mode=='swap' else 122.38) and r['last_sampled_swap_used_MiB']==122.38, f'absolute swap stats mismatch: {mode} {r}')
                require(state['calls']==1, 'not exactly one chat')
                require(state['unloads']==(0 if mode=='foreign' else 1), 'wrong unload count')
                print('TEST_PASS',mode)
        finally:
            srv.shutdown();srv.server_close();thread.join()
    print('SUPERVISOR_SELF_TEST=8/8 PASS')


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--self-test',action='store_true');modes.add_argument('--dry-run',action='store_true');modes.add_argument('--run',action='store_true');modes.add_argument('--worker',type=int,help=argparse.SUPPRESS)
    args=parser.parse_args()
    try:
        if args.worker is not None: worker(args.worker)
        elif args.self_test: self_test()
        else:
            if args.run:
                require(input('Confirm DSH/OpenClaw idle and all CI VMs stopped; type MIMO-T4B: ')=='MIMO-T4B','cancelled')
            fast,slow,identity=setup()
            if args.dry_run: print('DRY_RUN=PASS; no inference')
            else:
                os.umask(0o077)
                out=Path(tempfile.mkdtemp(prefix='mimo-t4b-',dir=ROOT/'evidence'))
                print('LOG_DIR=',out,flush=True)
                result=supervise(11434,out,fast,slow,identity)
                print(json.dumps(result,indent=2)); print('T4B_RESULT=', 'PASS' if result['passed'] else 'NOT_PASSED')
                sys.exit(0 if result['passed'] else 1)
    except (Exception,KeyboardInterrupt) as exc:
        print('BLOCKED:',exc,file=sys.stderr);sys.exit(1)
