import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { installProof } from './local-proof.mjs'

const raw='本机的 Ollama 运行着哪些模型？只返回完整模型名，一行一个。'
const list='当前 Ollama 正在运行哪些模型？'
function fixture(){
  const owner='Owner', accountId='test', sessionKey='agent:weixin-personal:openclaw-weixin:direct:owner'
  const pin=createHash('sha256').update(JSON.stringify([accountId,owner,sessionKey])).digest('hex')
  const hooks={}, channel='openclaw-weixin'
  let time=1000, reads=0
  installProof({on:(k,v)=>hooks[k]=v,logger:{info(){}}},pin,
    async()=>{reads++;return [{name:'sample:9b'}]},()=>time)
  return {
    receive:(messageId,content=raw,extra={})=>hooks.message_received(
      {from:owner,sessionKey,messageId,content,...extra},
      {channelId:channel,accountId,conversationId:owner,sessionKey,messageId}),
    reply:async(messageId,cleanedBody=raw,extra={},event={})=>
      (await hooks.before_agent_reply({cleanedBody,...event},
        {channel,trigger:'user',channelId:'owner',sessionKey,messageId,...extra})).handled,
    advance:n=>{time+=n}, reads:()=>reads
  }
}
test('different messages can complete out of order, including an intervening ordinary turn',async()=>{
  const f=fixture()
  f.receive('1');f.receive('2',list);f.receive('3','普通问答')
  assert(await f.reply('2',list))
  assert(await f.reply('1'))
  assert.equal(f.reads(),2)
})
test('consumed ID cannot be replayed or rebound to another body',async()=>{
  const f=fixture()
  f.receive('1');assert(await f.reply('1'))
  f.receive('1');assert.equal(await f.reply('1'),false)
  f.receive('1',list);assert.equal(await f.reply('1',list),false)
  assert.equal(f.reads(),1)
})
test('duplicates do not renew the time window or consume a newer request',async()=>{
  const f=fixture()
  f.receive('1');f.advance(14900);f.receive('1');f.receive('2',list);f.advance(101)
  assert.equal(await f.reply('1'),false)
  assert(await f.reply('2',list))
})
test('wrong ID, disagreeing IDs, body or account never use a valid pending entry',async()=>{
  const f=fixture()
  f.receive('1')
  for(const bad of ['2',' ',null,42])assert.equal(await f.reply(bad),false)
  assert.equal(await f.reply('1',raw,{}, {messageId:'2'}),false)
  assert.equal(await f.reply('1',list),false)
  assert.equal(await f.reply('1',raw,{accountId:'other'}),false)
  assert.equal(f.reads(),0)
  assert(await f.reply(undefined,raw,{}, {messageId:'1'}))
})
test('ID-less runtime needs a unique matching body and identity',async()=>{
  const f=fixture()
  f.receive('1');f.receive('2')
  assert.equal(await f.reply(undefined),false)
  assert.equal(f.reads(),0)
  assert(await f.reply('2'))
  assert(await f.reply('1'))
  f.receive('3',list);assert(await f.reply(undefined,list))
})
test('another sender or malformed inbound cannot overwrite the original',async()=>{
  const f=fixture()
  f.receive('1');f.receive('2',list,{from:'other'});f.receive('3',list,{messageId:'4'})
  assert(await f.reply('1'))
})
test('only one concurrent read per ID, expired or reversed clock cannot match',async()=>{
  const f=fixture()
  f.receive('1')
  assert.deepEqual(await Promise.all([f.reply('1'),f.reply('1')]),[true,false])
  f.receive('2');f.advance(15001);assert.equal(await f.reply('2'),false)
  f.receive('3');f.advance(-1);assert.equal(await f.reply('3'),false)
})
test('a late ID-less duplicate cannot take an identical second message',async()=>{
  const f=fixture()
  f.receive('first');assert(await f.reply('first'))
  f.receive('next')
  assert.equal(await f.reply(undefined),false)
  assert(await f.reply('next'))
})
test('an ID-less single request with a different body remains usable',async()=>{
  const f=fixture()
  f.receive('first');f.receive('next',list)
  assert(await f.reply(undefined,list))
  assert(await f.reply(undefined))
})
test('full window cannot evict a valid ID or keep it alive past its deadline',async()=>{
  const f=fixture()
  for(let n=0;n<65;n++)f.receive(String(n))
  assert.equal(await f.reply('64'),false)
  assert(await f.reply('0'))
  f.advance(15001);f.receive('65');assert(await f.reply('65'))
})
