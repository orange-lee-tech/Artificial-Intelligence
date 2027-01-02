"""Explicit macOS drills with a non-cooperating loopback child, no weights."""
import json
import os
from pathlib import Path
import socket
import subprocess as sp
import sys
import tempfile
import time

from pacs_round12_lease import Lease, birth

FIXTURE = """
import signal,socket,sys,time
signal.signal(signal.SIGINT,signal.SIG_IGN)
signal.signal(signal.SIGTERM,signal.SIG_IGN)
s=socket.socket()
s.bind(('127.0.0.1',0))
s.listen()
print(s.getsockname()[1],flush=True)
time.sleep(10)
"""
POLICY = """(version 1)(allow default)(deny process-fork)(deny network*)
(allow network-bind network-inbound (local ip "localhost:*"))
(deny file-write*)(allow file-write* (literal "/dev/null"))"""
COMMAND = ['/usr/bin/sandbox-exec','-p',POLICY,sys.executable,'-I','-B','-c',FIXTURE]


def check(test):
    if not test:
        raise RuntimeError('lease drill failed')


def owner(mode):
    deadline = .75 if mode == 'limit' else 5
    with open('child.log', 'xb') as out:
        lease = Lease(COMMAND, {'PATH':'/usr/bin:/bin'}, out, lambda: None, deadline)
        try:
            while not Path('child.log').read_text().strip():
                lease.beat()
                time.sleep(.01)
            port = int(Path('child.log').read_text())
            print(json.dumps([lease.child.pid,lease.stamp,port,lease.watcher.pid]),flush=True)
            check(input() == 'go')
            lease.beat()
            if mode == 'parent':
                os._exit(73)
            elif mode == 'observer':
                lease.watcher.kill()
                lease.watcher.wait(timeout=1)
                try:
                    lease.beat()
                except RuntimeError:
                    return
                raise RuntimeError('lost observer ignored')
            elif mode == 'disconnect':
                lease.watcher.stdin.close()
            elif mode == 'evidence':
                try:
                    open('missing/event','xb')
                except FileNotFoundError:
                    return
                raise RuntimeError('unexpected evidence')
            elif mode == 'manual':
                check(Path('STOP').exists())
                return
            elif mode == 'exit':
                lease.child.kill()
            elif mode == 'limit':
                while lease.child.poll() is None:
                    try:
                        lease.beat()
                    except (RuntimeError,TimeoutError):
                        break
                    time.sleep(.04)
            else:
                check(mode == 'stale')
            check(lease.child.wait(timeout=2) == -9)
        finally:
            lease.close()


def run(stop):
    for mode in ['parent','observer','disconnect','manual','limit','stale','evidence','exit']:
        check(not stop.exists())
        with tempfile.TemporaryDirectory() as d:
            with sp.Popen([sys.executable,'-B',str(Path(__file__).resolve()),'owner',mode],
                          cwd=d,stdin=sp.PIPE,stdout=sp.PIPE,text=True) as parent:
                pid, stamp, port, watcher = json.loads(parent.stdout.readline())
                check(birth(pid) == stamp)
                with socket.create_connection(('127.0.0.1',port),timeout=.25):
                    pass
                if mode == 'manual':
                    (Path(d)/'STOP').touch(exist_ok=False)
                start=time.monotonic()
                parent.communicate('go\n',timeout=4)
                check(parent.returncode == (73 if mode=='parent' else 0))
                for _ in range(80):
                    if birth(pid) != stamp and not birth(watcher):
                        break
                    time.sleep(.02)
                check(birth(pid) != stamp and not birth(watcher))
                with socket.socket() as s:
                    check(s.connect_ex(('127.0.0.1',port)) != 0)
                print(json.dumps(dict(case=mode,elapsed=time.monotonic()-start,residual=False,
                                      listener=False,owner=parent.returncode)),flush=True)


if __name__ == '__main__':
    os.umask(0o077)
    if len(sys.argv)==3 and sys.argv[1]=='owner':
        owner(sys.argv[2])
    elif len(sys.argv)==3 and sys.argv[1]=='--isolated':
        run(Path(sys.argv[2]))
    else:
        raise SystemExit('use --isolated STOP_PATH')
