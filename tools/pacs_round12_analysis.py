"""Offline diagnostics for verified R11 samples. No probe or load authority.

The caller verifies the run seal and distinguishes completed runs from drills.
A/I are in MiB. A already includes I. Counts of shortages can overlap.
"""
from collections import Counter
from itertools import groupby
import math
import statistics

from pacs_round10_budget import A_MIN, I_MIN, scenario, strict
from pacs_round11_sample import summary

PAGE = 1 / 64  # the sampler enforces 16 KiB pages
PHASES = ('on', 'transition', 'off')


def _activity(row, phase):
    return row['inference'] or row['service_changed'] or (
        (phase == 'on' and not row['core']) or (phase == 'off' and row['codex_n'] != 0))


def _window(index, points, phase):
    first = 4 * (index - 1)
    expected = [(first+i, False) for i in range(4)] + [(first+3, True)]
    if [(r['n'], r['check']) for r in points] != expected:
        return dict(index=index, incomplete='missing-duplicate-or-order')
    for a, b in zip(points, points[1:]):
        dt = b['t'] - a['t']
        if (strict(a, b) == 'unknown' or abs(dt - (b['mono'] - a['mono'])) > 1
                or not (.5 < dt < 2 if b['check'] else 9 < dt < 11)):
            return dict(index=index, incomplete='interval-or-counter')
    if any(r['gap'] or r['late'] > 1 for r in points):
        return dict(index=index, incomplete='gap-or-delay')

    # Baseline per five-point *observation* window, exactly like R11.
    # Never use this split/reset for a real admission or live heartbeat.
    base = points[0]
    common = []
    if any(_activity(r, phase) for r in points):
        common.append('activity')
    if any(r['pressure'] != 1 for r in points):
        common.append('pressure')
    if any(r['swapout'] != base['swapout'] for r in points):
        common.append('swapout')
    if any(r['swap'] - base['swap'] > 16 for r in points):
        common.append('swap')
    if any(r['compressor'] - base['compressor'] > 512 for r in points):
        common.append('compressor')
    a = min(r['available'] for r in points)
    i = min(r['immediate'] for r in points)

    def policy(min_a, min_i, numeric_pass):
        failed = common + (['A'] if a < min_a else []) + (['I'] if i <= min_i else [])
        passed = numeric_pass and 'activity' not in common
        if passed != (not failed):
            raise ValueError('reason codes diverged from the pinned replay')
        return dict(passed=passed, reasons=failed,
                    shortfall_mib=dict(A=max(0, min_a-a), I=min_i+PAGE-i if i <= min_i else 0))

    changes = [k for k in ('inference', 'service_changed', 'apps_changed', 'host_changed', 'front_changed')
               if any(r.get(k) for r in points)]
    return dict(index=index, start=base['t'], end=points[-1]['t'], min_mib=dict(A=a, I=i),
                changes=changes, hard_stop=any(k != 'activity' for k in common),
                original=policy(6400, 512, all(strict(base, r, True) == 'admit' for r in points)),
                candidate=policy(A_MIN, I_MIN, all(scenario(base, r) for r in points)))


def _counts(windows):
    valid = [w for w in windows if 'incomplete' not in w]
    result = dict(complete=len(valid), missing=len(windows)-len(valid))
    for policy in ('original', 'candidate'):
        records = [w[policy] for w in valid]
        combinations = Counter('+'.join(r['reasons']) or 'pass' for r in records)
        gaps = {}
        for metric in ('A', 'I'):
            values = [r['shortfall_mib'][metric] for r in records]
            # Missing blocks break streaks. Minima for A and I can be in different windows.
            failures = (metric in w.get(policy, {}).get('reasons', []) for w in windows)
            longest = max((sum(group) for failed, group in groupby(failures) if failed), default=0)
            gaps[metric] = dict(failed=sum(x > 0 for x in values), longest_run=longest,
                                min_median_max_mib=[min(values), statistics.median(values), max(values)]
                                if values else None)
        result[policy] = dict(passed=combinations['pass'], by_reason=dict(combinations), gaps=gaps)
    result['candidate_only'] = sum(w['candidate']['passed'] and not w['original']['passed'] for w in valid)
    result['original_only'] = sum(w['original']['passed'] and not w['candidate']['passed'] for w in valid)
    return result


def windows(low, phase):
    """Use nominal window numbers. A dropped point must not move the held-out cut."""
    blocks = [[] for _ in range(45)]
    for row in low:
        if row['n'] < 180:  # n=180 is the endpoint, not a 46th window
            blocks[row['n']//4].append(row)
    details = [_window(i, block, phase) for i, block in enumerate(blocks, 1)]
    overall = _counts(details)
    return dict(windows=details, complete_windows=overall['complete'], passed=overall['original']['passed'],
                candidate_passed=overall['candidate']['passed'], overall=overall,
                fit=_counts(details[:30]), holdout=_counts(details[30:]))


def analyze(rows):
    """Extend the sampler summary without mutating the sealed observations."""
    data = []
    for record in rows:
        r = dict(record)
        if (r['phase'] not in PHASES or type(r['n']) is not int or r['n'] < 0
                or type(r['high']) is not int or r['high'] not in (0, 1, 2)
                or any(type(r[k]) is not int or r[k] < 0 for k in ('codex_n', 'apps_changed'))
                or any(r[k] is not None and (type(r[k]) not in (int, float)
                       or not math.isfinite(r[k]) or r[k] < 0) for k in ('codex_mib', 'chat_mib'))
                or any(type(r[k]) is not bool for k in ('check', 'gap', 'stable', 'core', 'inference',
                                                        'host_changed', 'service_changed', 'embedded'))
                or any(type(r[k]) not in (int, float) or not math.isfinite(r[k]) or r[k] < 0
                       for k in ('mono', 'late'))
                or strict(r, r) == 'unknown'):
            raise ValueError('invalid sample')
        if data:
            prev = data[-1]
            wall, mono = r['t']-prev['t'], r['mono']-prev['mono']
            if (strict(prev, r) == 'unknown' or min(wall, mono) <= 0 or abs(wall-mono) > 1 or
                    wall > (1 if r['high'] and r['n'] else 11)):
                r['gap'] = True
        data.append(r)

    result = summary(data)
    trace = [phase for phase, _ in groupby(r['phase'] for r in data)]
    paired = result['paired'] and tuple(trace) == PHASES
    quiet = None
    transition = [r for r in data if r['phase'] == 'transition']
    for index, r in enumerate(transition):
        if (r['n'] != index or r['high'] or r['check'] or
                (index and not 9 < r['t'] - transition[index-1]['t'] < 11)):
            paired = False
        if r['codex_n'] or r['gap']:
            quiet = None
        elif quiet is None:
            quiet = r['mono']
        if (r['host_changed'] or r['apps_changed'] or r['service_changed'] or r['inference']
                or r.get('front_changed', False) is not False):
            paired = False
        result['quiet_seconds'] = 0 if quiet is None else r['mono']-quiet
    result.setdefault('quiet_seconds', 0)
    for phase in ('on', 'off'):
        arm = result[phase]
        if not arm:
            continue
        points = [r for r in data if r['phase'] == phase]
        low = [r for r in points if not r['high']]
        arm.update(windows(low, phase))
        observed = [r.get('front_changed') for r in points if r.get('polled')]
        arm['foreground'] = dict(polls=len(observed), changed=observed.count(True),
                                 unknown=observed.count(None))
        if any(x is not False for x in observed):
            paired = False
        arm['low_seconds'] = low[-1]['mono']-low[0]['mono'] if low else 0
        if (not 1799 <= arm['low_seconds'] <= 1801 or arm['checks'] != 45
                or arm['complete_windows'] != 45 or low[-1]['n'] != 180
                or [k for k, _ in groupby(r['high'] for r in points)] != [0, 1, 2]
                or any(_activity(r, phase) or r['apps_changed'] or r['host_changed'] for r in points)):
            paired = False
        for i, series in enumerate(arm['high'], 1):
            h = [r for r in points if r['high'] == i]
            series['max_interval'] = max((b['mono']-a['mono'] for a, b in zip(h, h[1:])), default=None)
            if any(r['n'] != index or r['check'] for index, r in enumerate(h)):
                paired = False
    result['paired'] = paired and result['quiet_seconds'] >= 60
    if not result['paired']:
        result.pop('off_minus_on_median_mib', None)
    return result
