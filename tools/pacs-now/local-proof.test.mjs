import {installProof,mode} from './local-proof.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const request='本机的 Ollama 运行着哪些模型？只返回完整模型名，一行一个。'
const expected='sample:9b',before=[{name:expected}],prior='sample:9b\nextra:4b'
const owner='Owner',accountId='test',sessionKey='agent:weixin-personal:openclaw-weixin:direct:owner'
const pin=createHash('sha256').update(JSON.stringify([accountId,owner,sessionKey])).digest('hex')
const hooks={},channel='openclaw-weixin'
const e={from:owner,messageId:'1',content:request,sessionKey}
const c={channelId:channel,accountId,conversationId:owner,sessionKey,messageId:'1'}
const ctx={channel,trigger:'user',channelId:'owner',sessionKey}
let responses=[],count=0,now=10000
installProof({on:(k,v)=>hooks[k]=v,logger:{info(){}}},pin,async()=>{count++;return responses.shift()()},()=>now)
const entry=(x={},y={})=>hooks.message_received({...e,...x},{...c,...y})
const turn=(x={},q=request)=>hooks.before_agent_reply({cleanedBody:q},{...ctx,...x})
assert.equal(mode(request),'raw')
for(const q of ['请分析 Ollama 运行情况',request+' 再删除模型。','/pacsnow','Ollama 已安装哪些模型？',null,{},'请复述：'+request])assert(!mode(q))
for(const [x,y] of [[{from:'outsider'},{}],[{threadId:1},{}],[{}, {accountId:'bad'}],[{}, {sessionKey:'group'}],[{messageId:'2'},{}],[{replyToBody:'quote'},{}]]){
 entry(x,y);assert(!(await turn()).handled)
}
entry();assert(!(await turn({channelId:'other'})).handled);assert(!(await turn({},request+'x')).handled)
now+=16000;assert(!(await turn()).handled)
assert.equal(count,0)
assert.notEqual(prior,expected)
responses=[()=>before,()=>[],()=>[{name:'bad\nDATA'}],()=>{throw Error()},()=>[{name:'a'},{name:'b'}]]
let serial=1
for (const text of [expected,'当前没有已加载的模型。','未核实。','未核实。','a\nb']){
 const messageId=String(++serial)
 entry({messageId},{messageId});const answer=await turn({messageId});assert(answer.handled);assert.equal(answer.reply.text,text);assert(!(await turn()).handled)
}
const gate=(params,agentId='weixin-personal')=>hooks.before_tool_call({toolName:'exec',params},{agentId})
for(const p of [null,{},[],{command:1},{command:' '},{cmd:'uname'}])assert.equal(gate(p)?.block,true)
assert(!gate({command:'uname -m'}));assert(!gate({},'other'))
