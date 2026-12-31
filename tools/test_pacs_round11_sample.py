import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import pacs_round11_sample as sampler


class Clock:
    def __init__(self):
        self.now = 0
        self.jump = 0

    def monotonic(self):
        return self.now

    def time(self):
        return self.now + self.jump

    def sleep(self, delay):
        self.now += delay


class FakeMachine:
    """Known timestamps and no commands. No virtual sample counts as a host observation."""
    def __init__(self):
        self.clock = Clock()

    def measure(self):
        t = self.clock.time()
        self.clock.sleep(.02)
        return dict(t=t, free=500, purgeable=13, immediate=513, filebacked=5887, available=6400,
                    pressure=1, scheduler=6400, wired=1800, compressor=1600, swap=1, swapout=0,
                    swapin=0, pageout=0)

    def activity(self):
        on = self.clock.now < 2000
        return dict(core=on, embedded=True, codex_n=int(on), codex_mib=512 * int(on), chat_n=1,
                    chat_mib=1200, host_changed=False, apps_changed=0, service_changed=False, inference=False)

    def simulate(self, folder):
        trace = io.StringIO()
        with patch.object(sampler, 'time', self.clock), patch.object(sampler, 'Activity', return_value=self.activity), \
             patch.object(sampler, 'measure', self.measure), patch.object(sampler.os, 'fsync'), \
             patch.object(trace, 'fileno', return_value=-1):
            state = sampler.observe(folder, {'drill': False}, trace)
        return state, [json.loads(x) for x in trace.getvalue().splitlines()]


class Sampler(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.folder = Path(scratch.name).resolve()

    def test_full_virtual_clock_pair(self):
        state, rows = FakeMachine().simulate(self.folder)
        self.assertEqual(state, 'complete')
        result = sampler.summary(rows)
        self.assertTrue(result['paired'])
        self.assertGreaterEqual(result['transition_points'], 7)
        for stage in ('on', 'off'):
            arm = result[stage]
            self.assertEqual((arm['regular'], arm['checks'], arm['complete_windows'], arm['passed']),
                             (181, 45, 45, 45))
            for high in arm['high']:
                self.assertTrue(94 <= high['seconds'] <= 96)
            seq = [r for r in rows if r['phase'] == stage and not r['high']]
            self.assertAlmostEqual(seq[-1]['mono'] - seq[0]['mono'], 1800)
        self.assertFalse(sampler.summary(rows, True)['paired'])

    def test_exact_boundaries_and_incomplete_windows(self):
        rows = []
        machine = FakeMachine()
        for n, check, offset in sampler.schedule(9, 10, 1):
            rows.append(dict(machine.measure(), **machine.activity(), n=n, phase='on', mono=offset, check=check,
                             high=0, gap=False, stable=True, late=0))
        self.assertEqual(sampler.summary(rows)['on']['passed'], 2)
        for change in [dict(immediate=512, free=499, filebacked=5888), dict(pressure=2),
                       dict(available=6399, filebacked=5886), dict(swapout=1),
                       dict(compressor=2112.01), dict(swap=17.01)]:
            modified = [dict(rows[0]), dict(rows[1], **change), *rows[2:]]
            self.assertEqual(sampler.summary(modified)['on']['passed'], 1)
        # A counter can regress between two points while remaining above the first.
        regressed = [*rows[:3], dict(rows[3], pageout=2), dict(rows[4], pageout=1), *rows[5:]]
        arm = sampler.summary(regressed)['on']
        self.assertEqual((arm['complete_windows'], arm['passed']), (1, 1))
        rows[4]['gap'] = True
        self.assertEqual(sampler.summary(rows)['on']['complete_windows'], 1)
        self.assertIsNone(sampler.summary(rows)['off'])

    def test_changed_environment_cannot_be_paired(self):
        class Disturbed(FakeMachine):
            def activity(self):
                if 400 <= self.clock.now < 410:
                    self.clock.jump = 500
                return dict(super().activity(), host_changed=self.clock.now > 2100,
                            apps_changed=int(self.clock.now > 2500), inference=self.clock.now > 2600)
        state, rows = Disturbed().simulate(self.folder)
        self.assertEqual(state, 'complete')
        result = sampler.summary(rows)
        self.assertFalse(result['paired'])
        self.assertGreater(result['on']['flags']['gap'], 0)
        self.assertGreater(result['off']['flags']['host_changed'], 0)
        self.assertGreater(result['off']['flags']['apps_changed'], 0)
        self.assertGreater(result['off']['flags']['inference'], 0)

    def test_timeout_and_early_exit(self):
        class NoExit(FakeMachine):
            def activity(self):
                return dict(super().activity(), core=True, codex_n=1)
        state, rows = NoExit().simulate(self.folder)
        self.assertEqual(state, 'no-transition')
        self.assertIsNone(sampler.summary(rows)['off'])
        machine = FakeMachine()
        machine.clock.now = 2001
        with self.assertRaises(sampler.Changed):
            machine.simulate(self.folder)

    def test_footprint_partition(self):
        chat = '/Applications/ChatGPT.app/Contents/'
        processes = {1: chat + 'MacOS/ChatGPT', 2: chat + 'Frameworks/Codex Framework/Helpers/Codex (Aperitif)',
                     3: chat + 'Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex',
                     4: '/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness',
                     5: '/private/llama-server'}
        codex, host, apps, active, core, embedded = sampler.groups(processes)
        self.assertEqual((codex, host, len(apps), active, core, embedded), ({3}, {1, 2}, 1, {5}, True, True))
        del processes[3]
        self.assertFalse(sampler.groups(processes)[4])

    def test_stop_fault_and_recheck(self):
        for name, state in [('fault', 'error-OSError'), ('manual', 'stopped')]:
            folder = self.folder / name
            folder.mkdir(mode=0o700)
            sampler.exclusive(folder / 'plan.json', {'drill': True})
            if name == 'manual':
                sampler.exclusive(folder / 'STOP', {})
            with patch.object(sampler, 'Activity'), patch.object(sampler, 'measure', side_effect=OSError):
                self.assertEqual(sampler.collect(folder), state)
            self.assertEqual(sampler.verify(folder)['state'], state)
            with self.assertRaises(FileExistsError):
                sampler.collect(folder)
            self.assertEqual(sampler.verify(folder)['state'], state)
            with (folder / 'plan.json').open('a') as f:
                f.write(' ')
            with self.assertRaises(ValueError):
                sampler.verify(folder)

    def test_reject_public_or_redirected_directories(self):
        folder = self.folder / 'client'
        folder.mkdir(mode=0o700)
        sampler.private(folder, self.folder)
        link = self.folder / 'redirect'
        link.symlink_to(folder)
        with self.assertRaises(ValueError):
            sampler.private(link, self.folder)
        folder.chmod(0o755)
        with self.assertRaises(ValueError):
            sampler.private(folder, self.folder)
