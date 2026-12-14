"""Restrict one existing OpenClaw MCP stdio process to a bounded metadata count."""
import json, os, subprocess, sys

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

def main():
    env={"HOME":os.path.expanduser("~"),"PATH":"/opt/homebrew/bin:/usr/bin:/bin","LANG":"en_US.UTF-8"}
    with subprocess.Popen(["/opt/homebrew/bin/openclaw","mcp","serve","--claude-channel-mode","off"],
            cwd=env["HOME"],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,env=env) as p:
        try:
            for line in sys.stdin.buffer:
                q=json.loads(line)
                if not isinstance(q,dict):break
                method=q.get("method")
                if "id" not in q:
                    if method=="notifications/initialized":send(p.stdin,{"jsonrpc":"2.0","method":method})
                    continue
                reply={"jsonrpc":"2.0","id":q["id"]}
                try:
                    if method not in ("initialize","tools/list","tools/call","ping"):raise ValueError()
                    if method=="tools/call" and not allowed(q.get("params",{})):raise ValueError()
                    params=q.get("params",{}) if method=="initialize" else {}
                    if method=="tools/call":params={"name":NAME,"arguments":ARGS}
                    send(p.stdin,dict(reply,method=method,params=params))
                    while True:
                        raw=p.stdout.readline(2**20)
                        if not raw or not raw.endswith(b"\n"):raise ValueError()
                        msg=json.loads(raw)
                        if "id" not in msg:continue
                        if "method" in msg or msg["id"]!=q["id"]:raise ValueError()
                        reply["result"]=project(method,msg["result"])
                        break
                except (ValueError,KeyError,TypeError,AttributeError,OSError):
                    reply["error"]={"code":-32602,"message":"Only the approved count query is available, or upstream unavailable"}
                send(sys.stdout.buffer,reply)
        finally:
            p.stdin.close()
            try:p.wait(timeout=3)
            except subprocess.TimeoutExpired:p.terminate()

if __name__=="__main__":main()
