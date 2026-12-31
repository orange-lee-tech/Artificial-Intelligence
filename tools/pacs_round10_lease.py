"""Disposable worker and independent observer. No models or service registration."""
import json
import os
from pathlib import Path
import select
import socket
import subprocess as sp
import sys
import tempfile
import time

CMD = [sys.executable, '-B', str(Path(__file__).resolve())]


def expect(ok):
    if not ok:
        raise RuntimeError('lease evidence incomplete')


def stamp(pid):
    return sp.run(['ps','-p',str(pid),'-o','ppid=,lstart=,comm='],
                  text=True,capture_output=True,check=False).stdout.strip()


def listener(port):
    rows = sp.run(['lsof','-nP','-iTCP:'+str(port),'-sTCP:LISTEN','-Fp'],
                  text=True,capture_output=True,check=False).stdout.splitlines()
    return [line for line in rows if line.startswith('p')]


def worker():
    # An executor which does not implement a lease cannot inherit this result.
    with socket.socket() as server:
        server.bind(('127.0.0.1',0))
        server.listen(1)
        print(json.dumps([os.getpid(),os.getppid(),server.getsockname()[1]]),flush=True)
        deadline = time.monotonic()+5
        while True:
            ready=select.select([0,server],[],[],max(0,deadline-time.monotonic()))[0]
            if not ready:
                why='expired'
                break
            if 0 in ready:
                packet=os.read(0,1)
                if packet!=b'+':
                    why='lost' if not packet else 'closed'
                    break
                deadline=time.monotonic()+1
            if server in ready:
                with server.accept()[0] as client:
                    client.sendall(b'fixture')
    print(why,flush=True)


def supervisor(mode):
    child=sp.Popen(CMD+['worker'],stdin=sp.PIPE)
    expect(sys.stdin.readline().strip()=='go')
    child.stdin.write(b'+')
    child.stdin.flush()
    if mode=='parent-exit':
        os._exit(73)
    if mode=='storage':
        try:
            with open('unavailable/path','xb') as target:
                target.write(b'never')
        except FileNotFoundError:
            child.stdin.close()
        else:
            raise RuntimeError('missing fault')
    elif mode=='disconnect':
        child.stdin.close()
    elif mode=='normal':
        child.stdin.write(b'!')
        child.stdin.flush()
    elif mode!='heartbeat':
        raise ValueError(mode)
    expect(child.wait(timeout=5)==0)


def observe(mode,root):
    with sp.Popen(CMD+['supervisor',mode],cwd=root,stdin=sp.PIPE,stdout=sp.PIPE,text=True) as parent:
        pid,ppid,port=json.loads(parent.stdout.readline())
        key=stamp(pid)
        expect(parent.pid==ppid and key.split()[0]==str(ppid))
        expect(listener(port)==['p'+str(pid)] and stamp(pid)==key)
        with socket.create_connection(('127.0.0.1',port),timeout=1) as sock:
            expect(sock.recv(32)==b'fixture')
        t=time.monotonic()
        output=parent.communicate('go\n',timeout=8)[0].strip()
        expect(parent.returncode==(73 if mode=='parent-exit' else 0))
        expect(output==dict(normal='closed',heartbeat='expired').get(mode,'lost'))
        for _ in range(25):
            if not stamp(pid):
                break
            time.sleep(.04)
        expect(not stamp(pid) and not listener(port))
        print(json.dumps(dict(case=mode,parent=parent.pid,child=pid,port=port,
                              result=output,exit=parent.returncode,elapsed=time.monotonic()-t,
                              listener=False,residual=False)),flush=True)


if __name__=='__main__':
    if sys.argv[1:]==['worker']:
        worker()
    elif len(sys.argv)==3 and sys.argv[1]=='supervisor':
        supervisor(sys.argv[2])
    elif len(sys.argv)==3 and sys.argv[1]=='--isolated':
        with tempfile.TemporaryDirectory() as root:
            for name in ['normal','parent-exit','disconnect','storage','heartbeat']:
                expect(not Path(sys.argv[2]).exists())
                observe(name,root)
    else:
        raise SystemExit('use --isolated STOP_PATH')
