"""One local, weightless macOS observation. Never opens a model or a service."""
import argparse
import collections
import ctypes
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import statistics
import subprocess
import sys
import time

from pacs_round10_budget import strict


def command(*args):
    return subprocess.check_output(args, text=True, timeout=2, stderr=subprocess.DEVNULL,
                                   env={'LC_ALL': 'C', 'PATH': '/usr/bin:/bin:/usr/sbin:/sbin'})


def measure():
    t = time.time()
    pressure, swap, ram = command('/usr/sbin/sysctl', '-n', 'kern.memorystatus_vm_pressure_level',
                                  'vm.swapusage', 'hw.memsize').splitlines()
    raw = command('/usr/bin/vm_stat')
    if 'page size of 16384 bytes' not in raw or int(ram) != 16 * 2**30:
        raise ValueError('expected 16 GiB and 16 KiB pages')
    counts = {k: int(v) for k, v in re.findall(r'^([a-zA-Z -]+):\s+(\d+)', raw, re.M)}
    free, active, inactive, wired, purge, spec, comp, files = [
        counts[k] / 64 for k in ('Pages free', 'Pages active', 'Pages inactive', 'Pages wired down',
                                  'Pages purgeable', 'Pages speculative', 'Pages occupied by compressor',
                                  'File-backed pages')]
    return dict(t=t, pressure=int(pressure), free=free, purgeable=purge, filebacked=files,
                immediate=free + purge, available=free + purge + files, compressor=comp, wired=wired,
                scheduler=16384 - (active + inactive + spec + wired + comp - purge - files),
                swap=float(re.search(r'used\s*=\s*([.0-9]+)M', swap)[1]), swapin=counts['Swapins'],
                swapout=counts['Swapouts'], pageout=counts['Pageouts'])


def groups(processes):
    """Classify each PID at most once. Shared ChatGPT helpers alone cannot establish Codex use."""
    codex, chat, apps, inference = set(), set(), set(), set()
    core = embedded = False
    for pid, path in processes.items():
        name = os.path.basename(path).lower()
        if name in ('ollama', 'llama-server', 'llama-cli', 'mlx_lm.server', 'mlx_lm.generate',
                    'ollama_llama_server') and not path.endswith('/Ollama.app/Contents/MacOS/Ollama'):
            inference.add(pid)
        if name == 'codex' or '/Codex.app/Contents/MacOS/Codex' in path:
            core = True
            embedded |= '/ChatGPT.app/' in path
            codex.add(pid)
        elif any(k in path for k in ('/codex-cli/', '/Codex.app/', '/.codex/', '/Application Support/Codex/')):
            codex.add(pid)
        elif name == 'chatgpt' or '/ChatGPT.app/' in path:
            chat.add(pid)
        elif '/Applications/' in path and '.app/' in path:
            apps.add(path.split('.app/')[0])
    return codex, chat, apps, inference, core, embedded


class Activity:
    def __init__(self):
        self.lib = ctypes.CDLL('/usr/lib/libproc.dylib')
        self.baseline = None
        self.foreground = None

    def usage(self, pid):
        # Darwin RUSAGE_INFO_V2, ri_phys_footprint and ri_proc_start_abstime.
        buf = (ctypes.c_uint64 * 64)()
        if self.lib.proc_pid_rusage(pid, 2, ctypes.byref(buf)) == 0:
            return buf[9], buf[10]
        return None, None

    def __call__(self):
        rows = command('/bin/ps', '-axww', '-o', 'pid=,comm=').splitlines()
        processes = {int(p): path for p, path in (row.strip().split(None, 1) for row in rows if row.strip())}
        codex, chat, apps, inference, core, embedded = groups(processes)
        lines = command('/usr/sbin/lsof', '-nP', '-iTCP:11434').splitlines()[1:]
        listeners = [int(l.split()[1]) for l in lines if l.split()[-2:] == ['127.0.0.1:11434', '(LISTEN)']]
        pid = listeners[0] if len(listeners) == 1 else None
        if processes.get(pid) != '/Applications/Ollama.app/Contents/Resources/ollama':
            raise RuntimeError('unknown listener')
        service = (pid, self.usage(pid)[1])
        if not service[1]:
            raise RuntimeError('unknown service start')
        # Orphan helpers can outlive the main ChatGPT app. Do not infer its presence from them.
        host = {p for p in chat if processes[p].endswith('/ChatGPT.app/Contents/MacOS/ChatGPT')}
        if self.baseline is None:
            self.baseline = (apps, host, service)
        original, hosted, server = self.baseline

        def footprint(pids):
            values = [self.usage(p)[0] for p in pids]
            return None if None in values else round(sum(values) / 2**20, 2)

        # Compare opaque application handles in memory only. Do not log
        # bundle identifiers, window titles or which app the owner uses.
        try:
            front = command('/usr/bin/lsappinfo', 'front').strip()
        except (OSError, subprocess.SubprocessError):
            front = ''
        if self.foreground is None:
            self.foreground = front
        changed = front != self.foreground if front and self.foreground else None
        return dict(core=core, embedded=embedded, codex_n=len(codex), chat_n=len(chat),
                    front_changed=changed,
                    codex_mib=footprint(codex), chat_mib=footprint(chat), host_changed=hosted != host,
                    apps_changed=len(apps ^ original), service_changed=server != service,
                    inference=bool(inference - {pid}) or len(lines) != 1)


def schedule(count, interval, check):
    for n in range(count):
        yield n, False, n * interval
        if n % 4 == 3:
            yield n, True, n * interval + check


def summary(rows, drill=False):
    result = {}
    for phase in ('on', 'off'):
        samples = [r for r in rows if r['phase'] == phase]
        if not samples:
            result[phase] = None
            continue
        low = [r for r in samples if not r['high']]
        regular = [r for r in low if not r['check']]
        windows = 0
        passes = 0
        for i in range(0, len(low) - 4, 5):
            w = low[i:i+5]
            start = i // 5 * 4
            if (drill or [(r['n'], r['check']) for r in w] !=
                    [(start+j, False) for j in range(4)] + [(start+3, True)]
                    or any(r['gap'] or r['late'] > 1 for r in w)
                    or any(strict(a, b) == 'unknown' for a, b in zip(w, w[1:]))):
                continue
            windows += 1
            # Keep resource ratios visible even when changing another app confounds attribution.
            if all(strict(w[0], r, True) == 'admit' and not r['inference'] and not r['service_changed']
                   and (r['core'] if phase == 'on' else not r['codex_n']) for r in w):
                passes += 1
        high = []
        for n in (1, 2):
            h = [r for r in samples if r['high'] == n]
            high.append(dict(points=len(h), seconds=round(h[-1]['mono']-h[0]['mono'], 3) if h else 0,
                             grades=dict(collections.Counter(strict(h[0], x) for x in h))))
        bounds = {}
        for k in ('available', 'immediate', 'pressure', 'compressor', 'swap', 'swapout', 'swapin',
                  'pageout', 'codex_mib', 'chat_mib'):
            values = [x[k] for x in regular if x[k] is not None]
            bounds[k] = [min(values), statistics.median(values), max(values)] if values else None
        flags = {k: sum(bool(x[k]) for x in samples) for k in
                 ('gap', 'inference', 'service_changed', 'apps_changed', 'host_changed', 'embedded')}
        result[phase] = dict(regular=len(regular), checks=len(low)-len(regular), high=high,
                             min_median_max=bounds, complete_windows=windows, passed=passes, flags=flags,
                             stable=all(r['stable'] and not r['gap'] for r in samples))
    transition = [r for r in rows if r['phase'] == 'transition']
    result['transition_points'] = len(transition)
    result['transition_gaps'] = sum(r['gap'] for r in transition)
    result['paired'] = not drill and len(transition) >= 7 and not result['transition_gaps'] and all(
        p and p['stable'] and p['regular'] == 181 and p['complete_windows'] == 45
        and all(94 <= h['seconds'] <= 96 for h in p['high']) for p in (result['on'], result['off']))
    if result['paired']:
        result['off_minus_on_median_mib'] = {
            k: result['off']['min_median_max'][k][1] - result['on']['min_median_max'][k][1]
            for k in ('available', 'immediate', 'compressor', 'swap')}
    return result


def line(record):
    return json.dumps(record, ensure_ascii=False, allow_nan=False, sort_keys=True) + '\n'


def create(path):
    return os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w')


def read(path):
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), 'rb') as f:
        info = os.fstat(f.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise PermissionError('需要本人私有文件')
        return f.read()


def exclusive(path, data):
    with create(path) as f:
        f.write(line(data))
        f.flush()
        os.fsync(f.fileno())


class Stopped(Exception):
    pass


class Changed(Exception):
    pass


def observe(folder, plan, out, progress=None, tick=None):
    independent = plan.get('protocol') == 'independent-exit'
    if independent:
        from pacs_round12_exit import absent, quiet_seconds, snapshot
    poll = Activity()
    last = {}
    previous = None
    regular_at = None
    drill = plan['drill']

    off_started = False
    last_check = 0

    def wait(target):
        nonlocal last_check
        while True:
            if (folder / 'STOP').exists():
                raise Stopped
            if tick:
                tick()
            if off_started and time.monotonic() - last_check >= 1:
                last_check = time.monotonic()
                if not absent(snapshot()):
                    raise Changed
            delay = target - time.monotonic()
            if delay <= 0:
                return
            time.sleep(min(delay, .25))

    def sample(phase, high, n, target, check=False):
        nonlocal last, previous, regular_at
        wait(target)
        start = time.monotonic()
        r = measure()
        polled = not high or n % 4 == 0
        if polled:
            last = poll()
        end = time.monotonic()
        on_target = last['core'] if phase == 'on' else not last['codex_n']
        if independent and phase == 'off':
            on_target = absent(last)
        gap = end - target > 1
        valid = strict(r, r) != 'unknown'
        if previous:
            dt = r['t'] - previous['t']
            gap |= abs(dt - (start - previous['mono'])) > 1
            valid &= strict(previous, r) != 'unknown'
            if high and n:
                gap |= dt > 1
            elif phase != 'transition' and not high and n and not drill:
                # t=40 follows the check at 31. Compare regular points against t=30.
                gap |= not (.5 < dt < 2 if check else 9 < r['t'] - regular_at < 11)
        if not high and not check:
            regular_at = r['t']
        stable = valid and on_target and last.get('front_changed', False) is False and not any(
            last[k] for k in ('host_changed', 'apps_changed', 'service_changed', 'inference'))
        r.update(last, phase=phase, high=high, n=n, check=check, mono=start, late=end-target,
                 gap=gap, polled=polled, stable=stable, parent=os.getppid())
        out.write(line(r))
        out.flush()
        os.fsync(out.fileno())
        previous = r
        if progress:
            progress(r)
        if not valid:
            raise ValueError('invalid sample')
        if not drill and phase != 'transition' and not on_target:
            raise Changed
        return r

    def segment(phase):
        start = time.monotonic()
        setting = (5, .7, .25) if drill else (181, 10, 1)
        for n, check, offset in schedule(*setting):
            sample(phase, 0, n, start + offset, check)
        for high in (1, 2):
            end = time.monotonic() + (.9 if drill else 95)
            n = 0
            while time.monotonic() < end:
                sample(phase, high, n, time.monotonic())
                n += 1
                wait(time.monotonic() + .14)

    if independent:
        # No fallback to an on-arm, no pairing across sessions. Restart the
        # 60 s interval after every residual process, missed poll or clock gap.
        if drill:
            raise ValueError('exit observations cannot be drills')
        transition = []
        started = time.monotonic()
        for n in range(1801):
            r = sample('transition', 0, n, started + n*2)
            transition.append(r)
            if quiet_seconds(transition[-33:]) >= 60:
                off_started = True
                poll = Activity()
                segment('off')
                return 'exit-complete'
        return 'no-exit'

    segment('on')
    if drill:
        return 'drill'
    # Only the owner can exit Codex. Exclude the change and the settling period from both arms.
    quiet = None
    start = time.monotonic()
    for n in range(181):
        r = sample('transition', 0, n, start + 10*n)
        if r['codex_n'] or r['gap']:
            quiet = None
        elif quiet is None:
            quiet = r['mono']
        elif r['mono'] - quiet >= 60:
            segment('off')
            return 'complete'
    return 'no-transition'


def report(folder, state):
    plan = read(folder / 'plan.json')
    data = read(folder / 'points.jsonl')
    result = summary([json.loads(x) for x in data.splitlines()], json.loads(plan)['drill'])
    if state != 'complete':
        result['paired'] = False
        result.pop('off_minus_on_median_mib', None)
    payload = plan + read(folder / 'worker.json') + data + state.encode()
    return dict(state=state, sha256=hashlib.sha256(payload).hexdigest(), result=result)


def collect(folder, progress=None, tick=None):
    plan = json.loads(read(folder / 'plan.json'))
    exclusive(folder / 'worker.json', dict(pid=os.getpid(), start=time.time()))
    with create(folder / 'points.jsonl') as out:
        try:
            state = observe(folder, plan, out, progress, tick)
        except (Stopped, KeyboardInterrupt):
            state = 'stopped'
        except Changed:
            state = ('client-returned' if plan.get('protocol') == 'independent-exit'
                     else 'codex-condition-changed')
        except Exception as error:
            state = 'error-' + type(error).__name__
    exclusive(folder / 'result.json', report(folder, state))
    return state


def verify(folder):
    raw = read(folder / 'result.json')
    saved = json.loads(raw)
    if line(report(folder, saved['state'])).encode() != raw:
        raise ValueError('校验失败')
    return saved


def private(folder, base):
    if (not folder.is_absolute() or folder.resolve() != folder or base not in folder.parents
            or folder.stat().st_dev != base.stat().st_dev or not folder.is_dir()
            or folder.stat().st_uid != os.getuid() or folder.stat().st_mode & 0o077):
        raise ValueError('需要本人主目录内的私有目录')


def main():
    p = argparse.ArgumentParser(description='只读采样，无模型、无网络。两段各约 33 分钟，转换期最多 30 分钟。')
    p.add_argument('action', choices=['start', 'status', 'stop', 'result'])
    p.add_argument('--root', type=Path, default=Path.home() / '.pacs-samples')
    p.add_argument('--run', help='查看历史记录，默认最近一次')
    p.add_argument('--drill', action='store_true', help='仅短时演练')
    args = p.parse_args()
    root = args.root
    if args.action == 'start':
        if (args.run or root.resolve() != root or Path.home() not in root.parents
                or root.parent.stat().st_dev != Path.home().stat().st_dev):
            raise ValueError('目录或参数不合要求')
        if 'FileVault is On' not in command('/usr/bin/fdesetup', 'status'):
            raise RuntimeError('FileVault 状态未知')
        root.mkdir(mode=0o700, exist_ok=True)
    private(root, Path.home())
    lock = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        running = False
    except BlockingIOError:
        running = True
    latest = max((d.name for d in root.iterdir() if re.fullmatch(r'run-\d{19}', d.name)), default='')
    if args.action == 'start':
        if running:
            raise RuntimeError('已有采样在进行')
        number = max(time.time_ns(), int(latest[4:] or 0) + 1)
        folder = root / ('run-' + str(number))
        folder.mkdir(mode=0o700)
        exclusive(folder / 'plan.json', dict(drill=args.drill, launcher=os.getpid(), start=time.time(),
                  protocol='drill' if args.drill else '181x10s + 45 checks + 2x95s per arm'))
        # Retain the directory lock across exec without a persistent agent or PID-based signals.
        script = Path(__file__).resolve()
        subprocess.Popen([sys.executable, '-B', '-I', '-c',
                          'import sys; sys.path.insert(0,sys.argv[1]); '
                          'from pacs_round11_sample import collect,Path; collect(Path.cwd())',
                          str(script.parent)], start_new_session=True, pass_fds=(lock,), cwd=folder,
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print(folder, '已请求启动，请用 status 核实。')
        print('短时演练，无需退出。' if args.drill else
              '请保持 Codex 开启，约 34 分钟后用 status 确认进入 transition，届时自行退出。')
        return
    name = args.run or latest
    if not re.fullmatch(r'run-\d{19}', name):
        raise ValueError('未找到记录')
    folder = root / name
    private(folder, root)
    print(folder)
    if (folder / 'result.json').exists():
        saved = verify(folder)
        print('校验通过', saved['state'])
        if args.action == 'result':
            print('摘要 SHA-256', saved['sha256'])
            print('仅作观测，未查网关任务，不能据此加载模型。')
            print('成对对照有效。' if saved['result']['paired'] else
                  '未取得可比较的双段样本。演练、缺测或其他应用变动均不能用于归因。')
            for phase in ('on', 'off'):
                arm = saved['result'][phase]
                if arm and arm['complete_windows']:
                    passes, windows = arm['passed'], arm['complete_windows']
                    print(phase, '完整窗口', f'{passes}/{windows} ({passes/windows:.1%})')
                    if arm['flags']['host_changed']:
                        print('ChatGPT 宿主同时变动，不能单独归因于 Codex。')
                else:
                    print(phase, '未测或无完整窗口')
            print(json.dumps(saved['result'], indent=2))
    elif not running or name != latest:
        raise RuntimeError('未正常封存，仅保留原始记录')
    elif args.action == 'stop':
        if not (folder / 'STOP').exists():
            exclusive(folder / 'STOP', dict(requested=time.time()))
        print('已请求停止，请用 status 核实。')
    else:
        path = folder / 'points.jsonl'
        rows = read(path).splitlines(keepends=True) if path.exists() else []
        last = next((json.loads(r) for r in reversed(rows) if r.endswith(b'\n')), None)
        if last:
            print(last['phase'], '高频组', last['high'], '序号', last['n'], '更新于', time.ctime(last['t']))
            if last['phase'] == 'transition':
                print('现在可自行保存并退出 Codex，保持其他应用不变。未退出会超时，仅保留前段。')
        else:
            print('启动中')


if __name__ == '__main__':
    os.umask(0o077)
    try:
        main()
    except (ValueError, RuntimeError, OSError, KeyError, TypeError, subprocess.SubprocessError) as exc:
        sys.exit(str(exc))
