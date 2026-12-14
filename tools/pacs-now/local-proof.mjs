// Candidate for the existing pacs-now plugin. No inbound text becomes code or a URL.
import { createHash } from 'node:crypto'
import { get } from 'node:http'
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const channel = 'openclaw-weixin'
const clean = x => typeof x === 'string' && x.trim().length > 0
const skip = { handled: false }
export function mode(text) {
  if (typeof text !== 'string' || text.length > 160) return
  const q = text.trim()
  if (!/^(?:现在|当前)?(?:这台\s*Mac\s*的|本机的?)?\s*Ollama\s*(?:现在|当前|实际|目前|正在|已)*(?:运行|加载)(?:中|着|了|的|有)*(?:哪些|什么)模型[？?。]?(?:请现场查询[，,。]?)?(?:只(?:原样)?返回完整模型名[，,]一行一个[。]?)?$/iu.test(q)) return
  return q.includes('只') ? 'raw' : 'list'
}
export function snapshot() {
  return new Promise((resolve,reject) => {
    const fail = () => reject(new Error('local status unavailable'))
    const req = get({hostname:'127.0.0.1',port:11434,path:'/api/ps',agent:false,signal:AbortSignal.timeout(1800)}, res => {
      if (res.statusCode !== 200) { res.destroy(); fail(); return }
      const chunks = []
      let size = 0
      res.on('error',fail)
      res.on('data',b => {
        if ((size += b.length)>65536) { res.destroy(); fail(); return }
        chunks.push(b)
      })
      res.on('end',() => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')).models) }
        catch { fail() }
      })
    })
    req.on('error',fail)
  })
}
export function installProof(api, pin, read=snapshot, now=Date.now) {
  if (!/^[0-9a-f]{64}$/.test(pin)) throw Error('Missing private owner binding')
  // Retain consumed IDs only for the original 15 s window. Never refresh on replay.
  const pending=new Map()
  function prune(t) {
    for (const [id,item] of pending)
      if (t<item.at || t-item.at>15000) pending.delete(id)
  }
  api.on('message_received',(e,c)=>{
    if (c.channelId!==channel || !clean(c.sessionKey) || !c.sessionKey.includes(':direct:') ||
        !clean(c.accountId) || !clean(e.from) || c.conversationId!==e.from ||
        digest([c.accountId,e.from,c.sessionKey])!==pin) return
    if (!clean(c.messageId) || e.messageId!==c.messageId || e.sessionKey!==c.sessionKey ||
        (e.senderId && e.senderId!==e.from) || (c.senderId && c.senderId!==e.from) ||
        e.threadId!=null || e.replyToId!=null || e.replyToBody!=null || e.metadata?.mediaPath) return
    const kind=mode(e.content)
    if (!kind || c.messageId.length>256) return
    const at=now()
    prune(at)
    if (pending.has(c.messageId) || pending.size>=64) return
    const id=c.messageId
    const item={kind,at,session:c.sessionKey,owner:e.from,account:c.accountId,hash:digest(e.content.trim())}
    pending.set(id,item)
    setTimeout(()=>{ if (pending.get(id)===item) pending.delete(id) },15001).unref()
  })
  api.on('before_agent_reply',async(e,c)=>{
    if (!pending.size || c.channel!==channel || c.trigger!=='user' || !clean(e.cleanedBody)) return skip
    prune(now())
    const ids=[c.messageId,e.messageId].filter(id=>id!==undefined)
    if (ids.some(id=>!clean(id) || id!==ids[0])) return skip
    const hash=digest(e.cleanedBody.trim())
    const matches=item=>item && item.session===c.sessionKey && item.hash===hash &&
      [item.owner,item.owner.toLowerCase()].includes(c.channelId) &&
      (c.senderId===undefined || c.senderId===item.owner) &&
      (c.accountId===undefined || c.accountId===item.account)
    // Some OpenClaw versions omit the reply-side ID. Never guess between two matches.
    const candidates=ids.length ? [pending.get(ids[0])] : [...pending.values()]
    const hits=candidates.filter(matches)
    if (hits.length!==1 || hits[0].used) return skip
    const [item]=hits
    item.used=true
    let text='未核实。', ok=false
    try {
      const rows=await read()
      if (!Array.isArray(rows) || rows.length>16 || !rows.every(m=>typeof m?.name==='string' &&
          /^[a-zA-Z0-9][a-zA-Z0-9./_:-]{0,119}$/.test(m.name))) throw Error()
      const names=rows.map(m=>m.name)
      text=names.length ? (item.kind==='raw' ? names.join('\n') : '当前加载的模型\n'+names.join('\n')) : '当前没有已加载的模型。'
      ok=true
    } catch {}
    api.logger.info(JSON.stringify({event:'pacs-local-proof',source:'ollama-ps',ok,elapsedMs:now()-item.at}))
    return {handled:true,reply:{text}}
  })
  api.on('before_tool_call',(e,c)=>{
    if (c.agentId!=='weixin-personal' || e.toolName!=='exec') return
    if (!clean(e.params?.command)) return {block:true,blockReason:'exec 需要非空字符串 command，未执行。请核对工具参数，不要重复空调用。'}
  })
}
