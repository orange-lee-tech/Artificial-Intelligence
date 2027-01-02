"""Evidence checks for an independent, exit-only observation. No load capability."""
from collections import Counter
from itertools import groupby

from pacs_round11_sample import command, groups, schedule
from pacs_round12_analysis import analyze


def clients(processes):
    """Count the app, bundled helpers and standalone workers without saving names."""
    if not processes or not all(isinstance(p, str) and p.strip() for p in processes.values()):
        raise ValueError('incomplete process inventory')
    codex, chat = groups(processes)[:2]
    return dict(chat_n=len(chat), codex_n=len(codex))


def snapshot():
    rows = command('/bin/ps', '-axww', '-o', 'pid=,comm=').splitlines()
    return clients({int(pid): path for pid, path in
                    (row.strip().split(None, 1) for row in rows if row.strip())})


def absent(row):
    return all(type(row.get(k)) is int and row[k] == 0 for k in ('codex_n', 'chat_n')) and (
        row.get('core', False) is False and row.get('embedded', False) is False)


def quiet_seconds(rows):
    start = prev = None
    for r in rows:
        if prev is not None:
            dt, wall = r['mono'] - prev['mono'], r['t'] - prev['t']
            if not (0 < dt < 3 and 0 < wall < 3 and abs(dt-wall) < 1):
                start = None
        if r['gap'] or not absent(r):
            start = None
        elif start is None:
            start = r
        prev = r
    return 0 if start is None else min(prev[k]-start[k] for k in ('t', 'mono'))


def diagnose(rows, state):
    """Recompute eligibility for a separate fresh preflight from a verified trace."""
    stats = analyze(rows)
    stats['paired'] = False
    stats.pop('off_minus_on_median_mib', None)
    transition = [r for r in rows if r['phase'] == 'transition']
    stats['quiet_seconds'] = quiet_seconds(transition)
    off = [r for r in rows if r['phase'] == 'off']
    arm = stats['off']
    failures = []
    if state != 'exit-complete':
        failures.append('incomplete')
    if [k for k, _ in groupby(r['phase'] for r in rows)] != ['transition', 'off']:
        failures.append('phase')
    if stats['quiet_seconds'] < 60 or not all(
            r['n'] == i and r['polled'] and not r['high'] and not r['check']
            for i, r in enumerate(transition)):
        failures.append('settling')
    if any(not absent(r) for r in off):
        failures.append('client')
    if arm:
        if ([(r['n'], r['check']) for r in off if not r['high']] !=
                [(n, c) for n, c, _ in schedule(181, 10, 1)] or
                not 1799 <= arm['low_seconds'] <= 1801 or arm['complete_windows'] != 45):
            failures.append('schedule')
        if (any(arm['flags'][k] for k in ('gap', 'service_changed', 'inference')) or
                any(r['late'] > 1 or r['polled'] != (not r['high'] or r['n'] % 4 == 0) for r in off)):
            failures.append('gap-or-activity')
        if ([k for k, _ in groupby(r['high'] for r in off)] != [0, 1, 2] or
                any(not 94 <= h['seconds'] <= 96 or not h['max_interval']
                    or h['max_interval'] >= 1 for h in arm['high']) or
                any(r['n'] != i or r['check'] for j in (1, 2)
                    for i, r in enumerate(x for x in off if x['high'] == j))):
            failures.append('high')
        if not arm['passed']:
            failures.append('no-window')
        # Diagnostic only. Joint minima avoid combining two different windows.
        valid = [w for w in arm['windows'] if 'incomplete' not in w]
        arm['joint_frontier'] = [w['index'] for w in valid if not any(
            all(v['min_mib'][k] >= w['min_mib'][k] for k in ('A', 'I'))
            and v['min_mib'] != w['min_mib'] for v in valid)]
        arm['failures'] = dict(Counter(reason for w in valid for reason in w['original']['reasons']))
    else:
        failures.append('no-data')
    stats['blocked_by'] = failures
    return stats
