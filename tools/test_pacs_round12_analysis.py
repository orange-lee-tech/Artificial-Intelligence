"""Synthetic rows only. No host sampling, callbacks, files or weights."""
from copy import deepcopy
import json
import unittest

from pacs_round11_sample import schedule
from pacs_round12_analysis import analyze, PAGE


def point(t, n, check=False, phase='on', high=0, **changes):
    on = phase == 'on'
    row = dict(t=t, mono=t, n=n, check=check, phase=phase, high=high, late=0, gap=False,
               core=on, embedded=on, codex_n=int(on), codex_mib=int(on)*1000, chat_mib=1024,
               stable=True, host_changed=False, apps_changed=0, service_changed=False,
               inference=False, free=500, purgeable=13, immediate=513, filebacked=5887,
               available=6400, scheduler=6400, pressure=1, wired=1024, compressor=1024,
               swap=1, swapin=0, swapout=0, pageout=0)
    row.update(changes)
    return row


def low(phase='on', t=0):
    return [point(t+offset, n, check, phase) for n, check, offset in schedule(181, 10, 1)]


def arm(phase, t):
    return low(phase, t) + [point(t+1800.5+i*95.5+n*.95, n, False, phase, i+1)
                            for i in (0, 1) for n in range(101)]


def pair():
    return (arm('on', 0) + [point(1992+10*i, i, False, 'transition') for i in range(7)]
            + arm('off', 2053))


class Analysis(unittest.TestCase):
    def test_match_thresholds_without_an_inferred_exit(self):
        rows = low()
        rows[0].update(free=499, immediate=512, filebacked=5888)
        rows[5].update(free=499+PAGE, immediate=512+PAGE, filebacked=5888-PAGE)
        # A lower candidate A can help only if the higher I also passes.
        rows[10:15] = [dict(r, available=5753, free=924, immediate=937, filebacked=4816)
                       for r in rows[10:15]]
        result = analyze(rows)
        self.assertIsNone(result['off'])
        self.assertFalse(result['paired'])
        on = result['on']
        self.assertEqual((on['passed'], on['candidate_passed']), (43, 1))
        self.assertEqual(on['windows'][0]['original']['shortfall_mib']['I'], PAGE)
        self.assertEqual((on['fit']['complete'], on['holdout']['complete']), (30, 15))
        self.assertEqual((on['fit']['candidate_only'], on['fit']['original_only']), (1, 28))

    def test_missing_duplicate_or_invalid_does_not_renumber(self):
        for defect in ('missing', 'duplicate', 'counter', 'gap'):
            rows = low()
            if defect == 'missing':
                del rows[148]
            elif defect == 'duplicate':
                rows.insert(148, dict(rows[148]))
            elif defect == 'counter':
                rows[147]['swapin'] = 1
            else:
                rows[148]['gap'] = True
            arm_data = analyze(rows)['on']
            self.assertEqual(arm_data['fit']['complete'], 29, defect)
            self.assertEqual(arm_data['holdout']['complete'], 15, defect)
            self.assertEqual(arm_data['windows'][30]['index'], 31)
            self.assertEqual(arm_data['overall']['candidate']['gaps']['I']['longest_run'], 29)

    def test_hard_and_activity_codes_are_simultaneous(self):
        rows = low()
        rows[1].update(pressure=2, inference=True, swap=17+PAGE, compressor=1536+PAGE)
        rows[6].update(swap=17, compressor=1536)
        rows[11]['service_changed'] = True
        for r in rows[13:]:
            r['swapout'] = 1
        on = analyze(rows)['on']
        self.assertEqual(on['passed'], 43)
        self.assertTrue(on['windows'][0]['hard_stop'])
        self.assertEqual(on['windows'][0]['changes'], ['inference'])
        self.assertFalse(on['windows'][1]['hard_stop'])
        a, b, c = [x['original'] for x in on['windows'][:3]]
        self.assertEqual(a['reasons'], ['activity', 'pressure', 'swap', 'compressor'])
        self.assertTrue(b['passed'])
        self.assertEqual(c['reasons'], ['activity', 'swapout'])

    def test_quiet_condition_and_attribution_are_separate_from_resources(self):
        rows = pair()
        previous = deepcopy(rows)
        good = analyze(rows)
        self.assertEqual(rows, previous)
        self.assertTrue(good['paired'])
        self.assertEqual(good['quiet_seconds'], 60)
        json.dumps(good, allow_nan=False)
        for flag in ('n', 'codex_n', 'host_changed', 'apps_changed', 'front_changed'):
            changed = pair()
            next(r for r in changed if r['phase']=='transition' and r['n']==3)[flag] = (
                True if flag in ('host_changed', 'front_changed') else 1)
            result = analyze(changed)
            self.assertFalse(result['paired'])
            self.assertNotIn('off_minus_on_median_mib', result)
            self.assertEqual(result['off']['passed'], 45)

    def test_nonfinite_and_invalid_page_aggregates_are_rejected(self):
        for changes in (dict(mono=float('nan')), dict(free=0), dict(phase='other')):
            with self.assertRaises(ValueError):
                analyze([point(1, 0, **changes)])
