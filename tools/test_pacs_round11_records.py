import concurrent.futures
import hashlib
import os
from pathlib import Path
import tempfile
import unittest

from pacs_round11_records import index_recovery, read_record, record


class PrivateRecords(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)

    def test_no_replacement_and_independent_namespaces(self):
        for batch in ('r11', 'r12'):
            for purpose in ('model', 'repository', 'recovery'):
                key = (self.root, batch, purpose, 'verified')
                body = dict(label=batch + purpose)
                path = record(*key, body)
                original = path.read_bytes()
                with self.assertRaises(FileExistsError):
                    record(*key, dict(label='different'))
                self.assertEqual(path.read_bytes(), original)
                self.assertEqual(read_record(*key), body)
                self.assertEqual(path.stat().st_mode & 0o777, 0o600)
                self.assertEqual(list(path.parent.iterdir()), [path])

    def test_competing_writers(self):
        key = (self.root, 'r11', 'repository', 'readback')

        def attempt(i):
            try:
                record(*key, i)
                return i
            except FileExistsError:
                return None

        with concurrent.futures.ThreadPoolExecutor(4) as pool:
            winners = [i for i in pool.map(attempt, range(12)) if i is not None]
        self.assertEqual(winners, [read_record(*key)])

    def test_recovery_is_not_an_original_observation(self):
        source = self.root / 'old.json'
        original = b'{"recovered":true}\n'
        source.write_bytes(original)
        source.chmod(0o400)
        meta = source.stat()
        index_recovery(self.root, 'r11', 'cache', source, 'r10', 'from transcript')
        info = read_record(self.root, 'r11', 'recovery', 'cache')
        self.assertEqual(info['provenance'], 'recovered')
        self.assertEqual(info['source_batch'], 'r10')
        self.assertEqual(info['sha256'], hashlib.sha256(original).hexdigest())
        self.assertEqual(info['mtime_ns'], meta.st_mtime_ns)
        self.assertEqual(info['mode'], 0o400)
        self.assertEqual(source.read_bytes(), original)
        self.assertEqual(source.stat().st_mtime_ns, meta.st_mtime_ns)
        self.assertEqual(source.stat().st_mode, meta.st_mode)
        self.assertFalse((self.root / 'r11' / 'model').exists())

    def test_wrong_purpose_and_corruption(self):
        a = record(self.root, 'r11', 'model', 'cache', 123)
        b = record(self.root, 'r11', 'repository', 'cache', 123)
        b.write_bytes(a.read_bytes())
        with self.assertRaises(ValueError):
            read_record(self.root, 'r11', 'repository', 'cache')
        a.write_bytes(a.read_bytes().replace(b'123', b'456'))
        with self.assertRaises(ValueError):
            read_record(self.root, 'r11', 'model', 'cache')

    def test_private_paths_only(self):
        for key in [('..', 'model', 'cache'), ('r11', 'misc', 'cache'),
                    ('r11', 'model', '../outside')]:
            with self.assertRaises(ValueError):
                record(self.root, *key, {})
        (self.root / 'r11').symlink_to(self.root)
        with self.assertRaises(OSError):
            record(self.root, 'r11', 'model', 'cache', {})
        self.assertFalse((self.root / 'model').exists())
        os.chmod(self.root, 0o755)
        with self.assertRaises(PermissionError):
            record(self.root, 'r12', 'model', 'cache', {})
        self.assertFalse((self.root / 'r12').exists())
