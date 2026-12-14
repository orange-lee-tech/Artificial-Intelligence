"""Restrict one existing OpenClaw MCP stdio process to a bounded metadata count."""
import json, os, select, subprocess, sys, time

NAME = "conversations_list"
ARGS = {"channel":"openclaw-weixin","limit":50,"includeDerivedTitles":False,"includeLastMessage":False}

def allowed(p):
    a = p.get("arguments")
    return (p.get("name")==NAME and isinstance(a,dict) and a==ARGS
            and all(type(a[k]) is type(v) for k,v in ARGS.items()))

def project(method, result):
    if method=="initialize":
        return {"protocolVersion":result["protocolVersion"],"capabilities":{"tools":{}},
                "serverInfo":{k:result["serverInfo"][k] for k in ("name","version")}}
    if method=="tools/list":
        tools=[t for t in result["tools"] if t["name"]==NAME]
        if len(tools)!=1: raise ValueError()
        schema=tools[0]["inputSchema"]
        if not ARGS.keys()<=schema["properties"].keys(): raise ValueError()
        return {"tools":[{"name":NAME,"description":"Count WeChat routes in a bounded local snapshot. No previews or identifiers.",
                "inputSchema":{"type":"object","additionalProperties":False,"required":list(ARGS),
                "properties":{k:{"type":schema["properties"][k]["type"],"enum":[v]} for k,v in ARGS.items()}}}]}
    if method=="tools/call":
        if result.get("isError"):raise ValueError()
        rows=result["structuredContent"]["conversations"]
        if not isinstance(rows,list) or len(rows)>50 or any(r.get("channel")!=ARGS["channel"] or r.get("lastMessage") for r in rows):raise ValueError()
        return {"content":[{"type":"text","text":"WeChat routes in snapshot: "+str(len(rows))}]}
    if method=="ping":return {}
    raise ValueError()

def send(f,d):
    f.write(json.dumps(d,separators=(",",":")).encode()+b"\n")
    f.flush()

REPLY_TIMEOUT = 12.0
MAX_FRAME = 1 << 20


def wait(fd, reading, deadline):
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise TimeoutError()
    rd, wr, _ = select.select([fd] if reading else [], [] if reading else [fd], [], remaining)
    if not (rd or wr):
        raise TimeoutError()


def exchange(proc, pending, request):
    deadline = time.monotonic() + REPLY_TIMEOUT
    data = memoryview(json.dumps(request, separators=(",", ":")).encode() + b"\n")
    if len(data) > MAX_FRAME:
        raise ValueError()
    while data:
        fd = proc.stdin.fileno()
        wait(fd, False, deadline)
        n = os.write(fd, data)
        if not n:
            raise BrokenPipeError()
        data = data[n:]
    if "id" not in request:
        return
    for _ in range(65):
        while b"\n" not in pending:
            if len(pending) >= MAX_FRAME:
                raise ValueError()
            fd = proc.stdout.fileno()
            wait(fd, True, deadline)
            chunk = os.read(fd, min(MAX_FRAME - len(pending), 65536))
            if not chunk:
                raise EOFError()
            pending.extend(chunk)
        end = pending.index(b"\n")
        msg = json.loads(bytes(pending[:end]).decode("utf-8"))
        del pending[:end+1]
        if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0":
            raise ValueError()
        if "id" not in msg and isinstance(msg.get("method"), str) and not ({"result","error"} & msg.keys()):
            continue
        if ("method" in msg or "error" in msg or not isinstance(msg.get("result"), dict)
                or type(msg.get("id")) is not type(request["id"]) or msg["id"] != request["id"]):
            raise ValueError()
        return project(request["method"], msg["result"])
    raise ValueError()


def main():
    env = {"HOME":os.path.expanduser("~"), "PATH":"/opt/homebrew/bin:/usr/bin:/bin", "LANG":"en_US.UTF-8"}
    with subprocess.Popen(["/opt/homebrew/bin/openclaw","mcp","serve","--claude-channel-mode","off"],
            cwd=env["HOME"], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, env=env, bufsize=0) as proc:
        pending = bytearray()
        try:
            os.set_blocking(proc.stdin.fileno(), False)
            os.set_blocking(proc.stdout.fileno(), False)
            while True:
                line = sys.stdin.buffer.readline(MAX_FRAME + 1)
                if not line or len(line) > MAX_FRAME or not line.endswith(b"\n"):
                    break
                try:
                    q = json.loads(line)
                except (ValueError, RecursionError):
                    break
                if not isinstance(q, dict) or q.get("jsonrpc") != "2.0":
                    break
                method = q.get("method")
                if "id" not in q:
                    if method == "notifications/initialized":
                        exchange(proc, pending, {"jsonrpc":"2.0","method":method})
                    continue
                if type(q["id"]) not in (int, str):
                    break
                reply = {"jsonrpc":"2.0", "id":q["id"]}
                params = q.get("params", {})
                if (method not in ("initialize","tools/list","tools/call","ping")
                        or not isinstance(params, dict) or (method == "tools/call" and not allowed(params))):
                    reply["error"] = {"code":-32602,"message":"Only the approved count query is available"}
                    send(sys.stdout.buffer, reply)
                    continue
                if method == "tools/call":
                    params = {"name":NAME, "arguments":ARGS}
                elif method != "initialize":
                    params = {}
                try:
                    reply["result"] = exchange(proc, pending, dict(reply, method=method, params=params))
                except (ValueError, KeyError, TypeError, AttributeError, OSError, EOFError, RecursionError):
                    reply["error"] = {"code":-32000,"message":"MCP upstream unavailable or invalid response"}
                    send(sys.stdout.buffer, reply)
                    break  # Never use a late or mismatched response for another call.
                send(sys.stdout.buffer, reply)
        except (OSError, ValueError):
            pass
        finally:
            proc.stdin.close()
            try:
                proc.wait(timeout=0.4)
            except subprocess.TimeoutExpired:
                proc.terminate()
                try:
                    proc.wait(timeout=0.5)
                except subprocess.TimeoutExpired:
                    proc.kill()  # Only this private stdio child, never Gateway.
                    proc.wait()


if __name__ == "__main__":
    main()
