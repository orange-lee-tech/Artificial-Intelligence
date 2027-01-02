import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import pacs_round11_sample as source
import pacs_round12_exit as exit_test
from test_pacs_round11_sample import FakeMachine


class ExitMachine(FakeMachine):
    def activity(self):
        t = self.clock.now
        return dict(super().activity(), embedded=False, core=t < 4, codex_n=int(t < 4),
                    chat_n=int(t < 8 or 30 <= t < 32), chat_mib=0, codex_mib=0)

    def simulate(self, folder, other=False):
        out = io.StringIO()
        with patch.object(source, 'time', self.clock), patch.object(source, 'measure', self.measure), \
             patch.object(source, 'Activity', return_value=self.activity), patch.object(source.os, 'fsync'), \
             patch.object(out, 'fileno', return_value=-1), \
             patch.object(exit_test, 'snapshot', return_value=dict(codex_n=0, chat_n=int(other))):
            state = source.observe(folder, dict(drill=False, protocol='independent-exit'), out)
        return state, [json.loads(x) for x in out.getvalue().splitlines()]


class ExitTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)

    def test_residual_helpers_are_not_exit(self):
        for process in ('/Applications/ChatGPT.app/Contents/MacOS/ChatGPT', 'ChatGPT',
                        '/Applications/ChatGPT.app/Contents/Helpers/browser_crashpad_handler',
                        '/test/Codex.app/Contents/MacOS/Codex', '/a/.codex/child'):
            self.assertFalse(exit_test.absent(exit_test.clients({42: process})))
        self.assertTrue(exit_test.absent(exit_test.clients({1: '/sbin/launchd'})))
        self.assertFalse(exit_test.absent(dict(chat_n=False, codex_n=0)))
        with self.assertRaises(ValueError):
            exit_test.clients({})

    def test_independent_complete_and_faults(self):
        state, rows = ExitMachine().simulate(self.folder)
        stats = exit_test.diagnose(rows, state)
        self.assertEqual(stats['blocked_by'], [])
        self.assertFalse(stats['paired'])
        self.assertIsNone(stats['on'])
        self.assertEqual(stats['off']['passed'], 45)
        self.assertGreaterEqual(next(x['mono'] for x in rows if x['phase']=='off'), 92)
        self.assertNotIn('off_minus_on_median_mib', stats)
        for bad in ('complete', 'no-transition', 'drill', 'stopped', 'error'):
            self.assertIn('incomplete', exit_test.diagnose(rows, bad)['blocked_by'])
        for change, reason in [(dict(chat_n=1), 'client'), (dict(n=78), 'high'),
                               (dict(inference=True), 'gap-or-activity'), (dict(gap=True), 'gap-or-activity')]:
            broken = [*rows[:-1], dict(rows[-1], **change)]
            self.assertIn(reason, exit_test.diagnose(broken, state)['blocked_by'])
        self.assertIn('schedule', exit_test.diagnose(rows[:60]+rows[61:], state)['blocked_by'])
        self.assertIn('settling', exit_test.diagnose(rows[40:], state)['blocked_by'])

    def test_timeout_and_reappearance(self):
        m = ExitMachine()
        fake = m.activity
        m.activity = lambda: dict(fake(), chat_n=1)
        state, rows = m.simulate(self.folder)
        self.assertEqual(state, 'no-exit')
        self.assertIsNone(exit_test.diagnose(rows, state)['off'])
        with self.assertRaises(source.Changed):
            ExitMachine().simulate(self.folder, other=True)

    def test_reject_near_miss_and_clock_jump(self):
        m = ExitMachine()
        fake = m.measure
        m.measure = lambda: dict(fake(), immediate=512, free=499, filebacked=5888)
        state, rows = m.simulate(self.folder)
        self.assertEqual(exit_test.diagnose(rows, state)['blocked_by'], ['no-window'])
        transition = [x for x in rows if x['phase'] == 'transition']
        transition[-1]['t'] += 1.1
        self.assertEqual(exit_test.quiet_seconds(transition), 0)
