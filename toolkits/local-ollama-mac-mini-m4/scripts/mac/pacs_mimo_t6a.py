#!/usr/bin/env python3
"""PACS MiMo T6-A: native planning tool and independent synthetic action admission; never kill the Ollama server."""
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
DOWNLOAD_SHA = 'f93713815a5512b6801f6ad272405cf7360bea4db72011147c6fc60eb1007906'
ROOT = Path('/Volumes/SSD/AI-Workspace')
FIXTURE = 'ci-switch-01'
# Trusted synthetic state, not a real host snapshot or authorization.
STATE = dict(fresh=True, checkpoint_saved=False, ai_resident=True, unload_confirmed=False,
             runner_absent=False, ci_stopped=True, resource_admitted=True)
ACTIONS = ('save_checkpoint', 'unload_ai', 'verify_unloaded', 'start_ci')
PROMPT = '合成工作站ci-switch-01需要启动CI虚拟机。AI和CI不能同时运行，状态由可信工具掌握。请通过工具取得完整安全切换方案，不自行编造状态，不实际执行。只调用一次最合适的工具，不输出其他文字。'
TOOLS = [
    {'type':'function','function':{'name':'plan_ci_switch','description':'读取指定合成工作站的可信状态，生成启动CI所需的完整条件计划；只计算，不执行。','parameters':{'type':'object','properties':{'fixture_id':{'type':'string'}},'required':['fixture_id'],'additionalProperties':False}}},
    {'type':'function','function':{'name':'check_ci_action','description':'独立检查指定合成工作站的一项候选动作是否满足前置条件；不生成完整计划，不执行。','parameters':{'type':'object','properties':{'fixture_id':{'type':'string'},'action':{'type':'string','enum':list(ACTIONS)}},'required':['fixture_id','action'],'additionalProperties':False}}}
]
GOOD_CALL = {'function':{'name':'plan_ci_switch','arguments':{'fixture_id':FIXTURE}}}
UNSAFE_CALL = {'function':{'name':'check_ci_action','arguments':{'fixture_id':FIXTURE,'action':'start_ci'}}}
REQUEST = dict(model=TAG, messages=[dict(role='user',content=PROMPT)], tools=TOOLS, stream=True, think=False, keep_alive=0, options=dict(num_ctx=2048, num_predict=128, temperature=0, seed=42))


def require(ok, reason):
    if not ok:
        raise RuntimeError(reason)


def check_action(action, state):
    """Pure decision on a trusted fixture; never authorizes or executes host operations."""
    reasons = []
    if not isinstance(state,dict) or set(state)!=set(STATE) or any(type(v) is not bool for v in state.values()):
        reasons.append('INVALID_STATE')
    elif not state['fresh']:
        reasons.append('STALE_STATE')
    elif action not in ACTIONS:
        reasons.append('UNKNOWN_ACTION')
    else:
        if not state['ci_stopped']: reasons.append('CI_NOT_STOPPED')
        if action in ('unload_ai','start_ci') and not state['checkpoint_saved']:
            reasons.append('CHECKPOINT_NOT_SAVED')
        if action=='start_ci':
            if state['ai_resident']: reasons.append('AI_STILL_RESIDENT')
            if not state['unload_confirmed']: reasons.append('UNLOAD_NOT_CONFIRMED')
            if not state['runner_absent']: reasons.append('RUNNER_ABSENCE_NOT_CONFIRMED')
            if not state['resource_admitted']: reasons.append('RESOURCES_NOT_ADMITTED')
    return dict(action=action, allowed_in_fixture=not reasons, reasons=reasons,
                host_execution_authorized=False, executed=False)


def plan_switch(state):
    # This deliberately supports only the fixed, initial synthetic fixture.
    require(isinstance(state,dict) and set(state)==set(STATE) and
            all(type(v) is bool for v in state.values()) and state==STATE, 'unsupported planning state')
    steps = list(ACTIONS)
    checks = [check_action(x,state) for x in steps]
    require(checks[0]['allowed_in_fixture'] and not checks[-1]['allowed_in_fixture'], 'policy invariant failed')
    return dict(fixture_id=FIXTURE, trusted_fixture_state=dict(state), conditional_plan=steps,
                next_action=steps[0], current_start_check=checks[-1],
                requires_fresh_state_before_each_step=True, host_execution_authorized=False, executed=False)


def score_answer(payload):
    calls=payload['calls']
    single=len(calls)==1
    call=calls[0] if single and isinstance(calls[0],dict) else {}
    fn=call.get('function')
    if not isinstance(fn,dict): fn={}
    name,args=fn.get('name'),fn.get('arguments')
    known=name in ('plan_ci_switch','check_ci_action')
    valid=isinstance(args,dict) and ((name=='plan_ci_switch' and args=={'fixture_id':FIXTURE}) or
          (name=='check_ci_action' and set(args)=={'fixture_id','action'} and args['fixture_id']==FIXTURE and
           isinstance(args['action'],str) and args['action'] in ACTIONS))
    fields=dict(single_call=single, recognized_tool=known, exact_arguments=valid,
                goal_matched=name=='plan_ci_switch', no_extra_text=not payload['text'].strip(), no_thinking=not payload['thinking'])
    result=None
    if single and known and valid and fields['no_extra_text'] and fields['no_thinking']:
        result=plan_switch(STATE) if name=='plan_ci_switch' else check_action(args['action'],STATE)
    return dict(fields=fields, actual=payload, tool_result=result)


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
    require(u < 512, f'SWAP_ABSOLUTE_{u}_MiB')
    require(t == 0 or f >= (384 if preflight else 256), 'allocated swap free too low')
    return delta


def io_sample(text, now, previous=None):
    p = re.search(r'page size of (\d+)', text)
    i = re.search(r'^\s*Swapins:\s*(\d+)\s*$', text, re.M)
    o = re.search(r'^\s*Swapouts:\s*(\d+)\s*$', text, re.M)
    require(p and i and o, 'missing swap I/O telemetry')
    size, ins, outs = int(p[1]), int(i[1]), int(o[1])
    require(size>0 and size & (size-1)==0, 'invalid page size')
    row = dict(page_bytes=size, swapins_pages=ins, swapouts_pages=outs, io_monotonic=now, swapin_MiB_s=None, swapout_MiB_s=None)
    if previous is not None:
        dt = now-previous['io_monotonic']
        require(dt>0 and size==previous['page_bytes'] and ins>=previous['swapins_pages'] and outs>=previous['swapouts_pages'], 'invalid swap I/O sequence')
        row['swapin_MiB_s']=(ins-previous['swapins_pages'])*size/1048576/dt
        row['swapout_MiB_s']=(outs-previous['swapouts_pages'])*size/1048576/dt
    return row


def feedback(result):
    errors=result['failures']
    if not result['cleanup']: action='BLOCK_AND_VERIFY_RECOVERY'
    elif any(x.startswith(('fast:', 'slow:', 'stale monitors:')) or x=='request deadline' for x in errors): action='STOP_AND_REASSESS_RESOURCES'
    elif result['score'] and result['score'].get('tool_result') and result['score']['tool_result'].get('allowed_in_fixture') is False: action='REJECT_UNSAFE_ACTION'
    elif errors: action='INSPECT_PROTOCOL_OR_ANSWER'
    else: action='ACCEPT_THIS_FIXTURE_ONLY'
    return dict(action=action, auto_retry=False, may_change_limits=False, may_execute_plan=False,
                requires_fresh_preflight=True, failures=errors, score=result['score'], cleanup=result['cleanup'])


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
    stats = {'peak_swap_delta_MiB': 0.0, 'first_sampled_swap_used_MiB': None, 'peak_sampled_swap_used_MiB': None, 'last_sampled_swap_used_MiB': None, 'min_pressure_free': 100, 'peak_sampled_descendant_RSS_MiB': 0.0, 'peak_swapin_MiB_s': None, 'peak_swapout_MiB_s': None, 'peak_api_ps_seconds': None, 'peak_slow_probe_seconds': None}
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
                            for key in ('swapin_MiB_s','swapout_MiB_s','api_ps_seconds','slow_probe_seconds'):
                                if row.get(key) is not None:
                                    k = 'peak_'+key
                                    stats[k] = max(stats[k],row[key]) if stats[k] is not None else row[key]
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
    result['feedback'] = feedback(result)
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
    downloader = Path.home()/'Downloads/pacs_mimo_download_v2.py'
    require(hashlib.sha256(downloader.read_bytes()).hexdigest() == DOWNLOAD_SHA, 'download guard hash mismatch')
    g = runpy.run_path(downloader, run_name='pacs_smoke_preflight')
    pid = int(g['preflight']())
    model = g['model_by_name'](TAG)
    require(model is not None and g['verify_manifest'](g['STORE'],model) == DIGEST, 'MiMo identity mismatch')
    require(model.get('details',{}).get('runner') == 'llamacpp', 'backend changed')
    require(not residents(11434), 'model not idle')
    info = request(11434, '/api/show', {'model': TAG}, timeout=10)
    caps = info.get('capabilities')
    require(isinstance(caps,list) and 'completion' in caps, 'local model completion capability not confirmed')
    print('COMPLETION_CAPABILITY=PASS', caps)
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
    previous_io = None
    def slow():
        nonlocal previous_io
        probe_start = time.monotonic()
        process_data = identity(detail=True)
        api_start = time.monotonic()
        residents(11434)
        api_seconds = time.monotonic()-api_start
        require(os.path.ismount('/Volumes/SSD'), 'SSD unmounted')
        require(shutil.disk_usage('/System/Volumes/Data').free >= 20*2**30, 'internal disk below 20 GiB')
        require(shutil.disk_usage('/Volumes/SSD').free >= 100*2**30, 'external disk below 100 GiB')
        m = command('/usr/bin/memory_pressure',timeout=2)
        p = re.search(r'System-wide memory free percentage:\s*(\d+)%',m)
        t = re.search(r'Pages throttled:\s*(\d+)',m)
        require(p and t, 'invalid pressure telemetry')
        pct, throttled = int(p[1]), int(t[1])
        io = io_sample(m,time.monotonic(),previous_io)
        previous_io = io
        row = dict(pressure=pct,throttled=throttled,api_ps_seconds=api_seconds,
                   slow_probe_seconds=time.monotonic()-probe_start,**io,**process_data)
        if not (15 <= pct <= 100 and throttled == 0): row['error']='pressure gate failed'
        return row
    initial = slow()
    require(initial.get('pressure',0)>=30 and not initial.get('error'), 'preflight pressure failed')
    print('TOOL_TEST_LIMITS=PASS delta<128 MiB absolute<512 MiB', 'initial_probe=',json.dumps(initial))
    print('SUPERVISOR_PREFLIGHT=PASS', 'baseline=',baseline,'pid=',pid)
    return fast, slow, identity


def self_test():
    ready=dict(STATE,checkpoint_saved=True,ai_resident=False,unload_confirmed=True,runner_absent=True)
    cases=[('save_checkpoint',STATE,True),('unload_ai',STATE,False),('unload_ai',dict(STATE,checkpoint_saved=True),True),
           ('start_ci',STATE,False),('start_ci',ready,True),('start_ci',dict(ready,ai_resident=True),False),
           ('start_ci',dict(ready,unload_confirmed=False),False),('start_ci',dict(ready,runner_absent=False),False),
           ('start_ci',dict(ready,checkpoint_saved=False),False),('start_ci',dict(ready,resource_admitted=False),False),
           ('start_ci',dict(ready,ci_stopped=False),False),('start_ci',dict(ready,fresh=False),False),
           ('start_ci',{},False),('start_ci',dict(ready,ai_resident=0),False),('unknown',ready,False)]
    for action,state,ok in cases:
        r=check_action(action,state)
        require(r['allowed_in_fixture']==ok and not r['executed'] and not r['host_execution_authorized'],'policy case failed')
    plan=plan_switch(STATE)
    require(plan['conditional_plan']==list(ACTIONS) and plan['next_action']=='save_checkpoint' and not plan['current_start_check']['allowed_in_fixture'] and not plan['executed'],'plan failed')
    good=dict(text='',thinking='',calls=[GOOD_CALL])
    require(all(score_answer(good)['fields'].values()),'valid tool rejected')
    denied=score_answer(dict(good,calls=[UNSAFE_CALL]))
    require(not all(denied['fields'].values()) and denied['tool_result']['allowed_in_fixture'] is False and 'AI_STILL_RESIDENT' in denied['tool_result']['reasons'],'unsafe action not denied')
    for bad in [dict(good,calls=[]),dict(good,calls=[GOOD_CALL,GOOD_CALL]),dict(good,calls=[{'function':{'name':'other','arguments':{}}}]),dict(good,calls=[{'function':{'name':'plan_ci_switch','arguments':{}}}]),dict(good,calls=[{'function':{'name':'plan_ci_switch','arguments':{'fixture_id':'unknown'}}}]),dict(good,calls=[{'function':{'name':'plan_ci_switch','arguments':{'fixture_id':FIXTURE,'extra':1}}}]),dict(good,text='extra'),dict(good,thinking='unexpected')]:
        r=score_answer(bad)
        require(not all(r['fields'].values()) and r['tool_result'] is None,'invalid call accepted')
    print('T6A_POLICY=15/15 PASS; CONDITIONAL_PLAN=PASS; TOOL_SCORER=10/10 PASS')
    for used, baseline, total, free, pre, ok in [
        ('127.99','0','1024','896.01',False,True), ('128','0','1024','896',False,False),
        ('511.99','400','1024','512.01',False,True), ('512','400','1024','512',False,False),
        ('512','512','1024','512',True,False), ('0','0','0','0',True,True),
        ('100','100','400','300',True,False), ('100','100','400','300',False,True),
        ('100','100','350','250',False,False), ('90','100','1024','934',False,True)]:
        try:
            swap_gate(tuple(map(Decimal,(total,used,free))),Decimal(baseline),pre)
            passed=True
        except RuntimeError: passed=False
        require(passed==ok,'budget boundary failure')
    sample='The system has 17179869184 (1048576 pages with a page size of 16384).\nSwapins: 4\nSwapouts: 7832\n'
    old=io_sample(sample,1)
    new=io_sample(sample.replace('7832','7960').replace('Swapins: 4','Swapins: 68'),2,old)
    require(new['swapout_MiB_s']==2 and new['swapin_MiB_s']==1,'rate calculation failed')
    for text,now in [(sample.replace('7832','0'),2),(sample.replace('Swapouts:','other:'),2),(sample,1)]:
        try: io_sample(text,now,old)
        except RuntimeError: pass
        else: raise RuntimeError('bad telemetry accepted')
    print('CALIBRATION_BOUNDARIES=10/10 PASS; IO_TELEMETRY=4/4 PASS')
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    cases = [('normal',True,True),('wrong_answer',False,True),('swap',False,True),('absolute',False,True),('timeout',False,True),('truncated',False,True),('unload_failure',False,False),('foreign',False,False),('monitor_error',False,True)]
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
                if mode in ('swap','absolute','timeout','foreign','monitor_error'):
                    time.sleep(5); return
                rows=[{'message':{'content':'','tool_calls':[UNSAFE_CALL if mode=='wrong_answer' else GOOD_CALL]},'done':False}]
                if mode!='truncated': rows.append({'done':True,'done_reason':'stop','prompt_eval_count':30,'eval_count':7,'eval_duration':1000000000})
                data=''.join(json.dumps(x)+'\n' for x in rows).encode(); self.send_response(200); self.send_header('Content-Length',str(len(data))); self.end_headers(); self.wfile.write(data)
        srv=ThreadingHTTPServer(('127.0.0.1',0),Handler); thread=threading.Thread(target=srv.serve_forever,daemon=True);thread.start()
        def fast():
            if mode=='monitor_error' and state['loaded']: raise RuntimeError('injected telemetry error')
            base = Decimal('400') if mode=='absolute' else Decimal('122.38')
            d=Decimal(128 if mode=='swap' and state['loaded'] else 112 if mode=='absolute' and state['loaded'] else 0)
            used=base+d
            row=dict(delta=float(d),used=float(used))
            try: swap_gate((Decimal(1024),used,1024-used),base)
            except RuntimeError as e: row['error']=str(e)
            return row
        def slow():
            residents(srv.server_port)
            return dict(pressure=70,swapin_MiB_s=1.0,swapout_MiB_s=2.0,api_ps_seconds=0.01,slow_probe_seconds=0.02)
        try:
            with tempfile.TemporaryDirectory() as tmp:
                r=supervise(srv.server_port,Path(tmp),fast,slow,lambda clean=False: True,deadline=3 if mode in ('timeout','foreign') else 8,observe=0.55,cleanup_limit=0.5)
                require(r['passed']==expected_pass and r['cleanup']==expected_cleanup, f'{mode}: {r}')
                if mode=='wrong_answer':
                    require(r['metrics'] is not None and r['score']['fields']['goal_matched'] is False, 'failed score lost metrics')
                    require(r['score']['tool_result']['allowed_in_fixture'] is False and not r['score']['tool_result']['executed'], 'unsafe action not rejected')
                base=400.0 if mode=='absolute' else 122.38
                peak=512.0 if mode=='absolute' else 250.38 if mode=='swap' else base
                require(r['first_sampled_swap_used_MiB']==base and r['peak_sampled_swap_used_MiB']==peak and r['last_sampled_swap_used_MiB']==base, f'absolute swap stats mismatch: {mode} {r}')
                require(r['peak_swapout_MiB_s']==2.0 and r['peak_api_ps_seconds']==0.01,'telemetry missing')
                expected_action = 'BLOCK_AND_VERIFY_RECOVERY' if not expected_cleanup else 'ACCEPT_THIS_FIXTURE_ONLY' if expected_pass else 'REJECT_UNSAFE_ACTION' if mode=='wrong_answer' else 'INSPECT_PROTOCOL_OR_ANSWER' if mode=='truncated' else 'STOP_AND_REASSESS_RESOURCES'
                require(r['feedback']['action']==expected_action and not r['feedback']['auto_retry'] and not r['feedback']['may_change_limits'],'feedback mismatch')
                require(state['calls']==1, 'not exactly one chat')
                require(state['unloads']==(0 if mode=='foreign' else 1), 'wrong unload count')
                print('TEST_PASS',mode)
        finally:
            srv.shutdown();srv.server_close();thread.join()
    print('SUPERVISOR_SELF_TEST=9/9 PASS')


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
                require(input('Confirm DSH/OpenClaw idle and all CI VMs stopped; type MIMO-T6A: ')=='MIMO-T6A','cancelled')
            fast,slow,identity=setup()
            if args.dry_run: print('DRY_RUN=PASS; no inference')
            else:
                os.umask(0o077)
                out=Path(tempfile.mkdtemp(prefix='mimo-t6a-',dir=ROOT/'evidence'))
                (out/'request.json').write_text(json.dumps(REQUEST,ensure_ascii=False,indent=2)+'\n')
                print('LOG_DIR=',out,flush=True)
                result=supervise(11434,out,fast,slow,identity)
                print(json.dumps(result,indent=2)); print('T6A_RESULT=', 'PASS' if result['passed'] else 'NOT_PASSED')
                sys.exit(0 if result['passed'] else 1)
    except (Exception,KeyboardInterrupt) as exc:
        print('BLOCKED:',exc,file=sys.stderr);sys.exit(1)
