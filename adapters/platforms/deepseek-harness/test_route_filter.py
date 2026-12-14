"""Regression tests for the stdio boundary. No external service or data."""
import json
import subprocess
import sys
import unittest
from pathlib import Path

TARGET = Path(__file__).with_name("route_filter.py")
DRIVER = """
import runpy, subprocess, sys
orig = subprocess.Popen
def fake(command, **kwargs):
    return orig([sys.executable, '-I', '-u', '-c', sys.argv[2]], **kwargs)
subprocess.Popen = fake
ns = runpy.run_path(sys.argv[1])
ns['main'].__globals__['REPLY_TIMEOUT'] = .3
ns['main']()
"""
class FilterTest(unittest.TestCase):
    def probe(self, code, expected=-32000, data=None):
        q = data or dict(jsonrpc="2.0", method="ping", id=1)
        proc = subprocess.run(
            [sys.executable, "-I", "-B", "-c", DRIVER, str(TARGET),
             "import sys,time,json\nline=sys.stdin.readline()\n" + code],
            input=json.dumps(q)+"\n", text=True, capture_output=True, timeout=2.5)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        msg = json.loads(proc.stdout)
        self.assertEqual(msg["id"], 1)
        self.assertNotIn("PRIVATE", proc.stdout + proc.stderr)
        if expected is None:
            self.assertEqual(msg["result"], {})
        else:
            self.assertEqual(msg["error"]["code"], expected)
            self.assertNotIn("result", msg)

    def test_silent(self):
        self.probe("time.sleep(4)")
    def test_partial(self):
        self.probe("sys.stdout.write('{');time.sleep(4)")
    def test_exit(self):
        self.probe("sys.exit(9)")
    def test_corrupt(self):
        self.probe("print('PRIVATE')")
    def test_wrong_id(self):
        self.probe("print(json.dumps(dict(jsonrpc='2.0',id=2,result={})))")
    def test_wrong_version(self):
        self.probe("print(json.dumps(dict(id=1,result={})))")
    def test_both(self):
        self.probe("print(json.dumps(dict(jsonrpc='2.0',id=1,result={},error={})))")
    def test_oversize(self):
        self.probe("print('x' * 1048577)")
    def test_notifications(self):
        self.probe("while True: print(json.dumps(dict(jsonrpc='2.0',method='notice')));time.sleep(.02)")
    def test_valid(self):
        self.probe("print(json.dumps(dict(jsonrpc='2.0',method='notice')));print(json.dumps(dict(jsonrpc='2.0',id=1,result={})))",None)
    def test_denied(self):
        self.probe("sys.exit(1)",-32602,dict(jsonrpc="2.0",id=1,method="tools/call",params={"name":"messages_read"}))

if __name__=="__main__":
    unittest.main()
