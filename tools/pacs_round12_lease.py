"""One-shot Darwin lab lease for a child without its own heartbeat protocol.

A pipe blocks exec until an independent observer pins the child. The owner
retains the Popen handle. Either side can terminate only that child. There
is no service registration, PID file adoption or model command here.
"""
import ctypes
import os
from pathlib import Path
import select
import signal
import subprocess as sp
import sys
import time


def birth(pid):
    buf = (ctypes.c_uint64 * 64)()
    lib = ctypes.CDLL('/usr/lib/libproc.dylib')
    for _ in range(5):
        if lib.proc_pid_rusage(pid, 2, ctypes.byref(buf)) == 0 and buf[10]:
            return buf[10]
        try:
            os.kill(pid, 0)  # existence only
        except ProcessLookupError:
            return None
        time.sleep(.01)
    raise RuntimeError('unresolved process identity')


def observer(pid, stamp, limit, wall):
    def same():
        return birth(pid) == stamp

    # A standalone invocation may never adopt a foreign PID.
    owner = os.getppid()
    ppid = sp.check_output(['/bin/ps','-p',str(pid),'-o','ppid='],text=True,timeout=.3)
    if owner == 1 or int(ppid) != owner or owner != os.getppid() or not stamp or not same():
        raise RuntimeError('missing lease owner or child')
    last = time.clock_gettime(time.CLOCK_MONOTONIC)
    os.write(1, b'+')
    try:
        while same():
            now = time.clock_gettime(time.CLOCK_MONOTONIC)
            remaining = min(limit-now, wall-time.time(), last+1-now)
            if remaining <= 0 or not select.select([0], [], [], remaining)[0]:
                break
            # An old queued heartbeat cannot extend the lease.
            packet = os.read(0, 8)
            if len(packet) != 8:
                break
            beat = int.from_bytes(packet, 'big') / 1e9
            if not last <= beat <= time.clock_gettime(time.CLOCK_MONOTONIC) or beat-last >= 1:
                break
            last = beat
    finally:
        if same():
            try:
                os.kill(pid, signal.SIGKILL)
            except ProcessLookupError:
                pass


class Lease:
    def __init__(self, args, env, out, check, seconds=95):
        if not 0 < seconds <= 95:
            raise ValueError('time limit')
        self.limit = time.clock_gettime(time.CLOCK_MONOTONIC)+seconds
        self.wall = time.time()+seconds
        self.watcher = None
        # This bootstrap only waits for the owner's grant. EOF means no exec.
        bootstrap = ('import os,sys,select; '
                     'ok=select.select([0],[],[],1)[0] and os.read(0,1)==b"+"; '
                     'ok or sys.exit(73); os.dup2(os.open(os.devnull,os.O_RDONLY),0); '
                     'os.execv(sys.argv[1],sys.argv[1:])')
        self.child = sp.Popen([sys.executable, '-I', '-B', '-c', bootstrap, *args],
                              env=env, stdin=sp.PIPE, stdout=out, stderr=sp.STDOUT,
                              start_new_session=True)
        try:
            self.stamp = birth(self.child.pid)
            if not self.stamp:
                raise RuntimeError('no birth stamp')
            self.watcher = sp.Popen([sys.executable, '-I', '-B', str(Path(__file__).resolve()),
                                     str(self.child.pid), str(self.stamp), str(self.limit), str(self.wall)],
                                    stdin=sp.PIPE, stdout=sp.PIPE, start_new_session=True)
            pipe = self.watcher.stdout
            if not select.select([pipe], [], [], .7)[0] or pipe.read(1) != b'+':
                raise RuntimeError('observer failed')
            check()
            self.beat()
            os.write(self.child.stdin.fileno(), b'+')
            self.child.stdin.close()
        except BaseException:
            self.close()
            raise

    def beat(self):
        if self.watcher.poll() is not None or self.child.poll() is not None:
            raise RuntimeError('lost observer or child')
        if time.clock_gettime(time.CLOCK_MONOTONIC) >= self.limit or time.time() >= self.wall:
            raise TimeoutError('lease expired')
        if birth(self.child.pid) != self.stamp:
            raise RuntimeError('identity changed')
        os.write(self.watcher.stdin.fileno(), time.clock_gettime_ns(time.CLOCK_MONOTONIC).to_bytes(8, 'big'))

    def close(self):
        self.child.stdin.close()
        if self.watcher:
            self.watcher.stdin.close()
        # An unreaped direct child cannot have its PID reused.
        if self.child.poll() is None:
            self.child.kill()
        self.child.wait(timeout=2)
        if self.watcher:
            self.watcher.wait(timeout=2)
            self.watcher.stdout.close()


if __name__ == '__main__':
    observer(int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]))
