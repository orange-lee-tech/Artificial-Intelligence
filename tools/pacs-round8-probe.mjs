// Optional probe. Supply four reviewed source files, never a live host.
// Evaluate pinned methods with inert stub objects only. Do not import plugins.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { provision, receiver, inspect, boundHost, requestCancel } from './pacs-round8.mjs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';

const expected = [
  'a8aaf7bc6709b0b7187b6ea776c497349edaaf516cf7eed2d2159fb5061bfeac',
  'c6ce8f8014d943c8f2dceaf7a9b184a56b2de757de6097938646549d2d2a9087',
  'f09f60814d4e96a880f41b9fc3832f33c56a28f954f48810d8439ce83ad6ffa8',
  'f08aa661595ab91b01f7095262082f2c75fda5b86c4f474701abc5a6b580ac57'
];
const [monitor,controller,loop,bridge] = expected.map((hash,i)=>{
  const src=readFileSync(process.argv[2+i],'utf8');
  assert.equal(createHash('sha256').update(src).digest('hex'),hash,'source changed, review first');
  return src;
});
const extract = (source,start,end) => {
  const a=source.indexOf(start), b=source.indexOf(end,a+1);
  assert.ok(a>=0 && b>a);
  return source.slice(a,b);
};
const compile = (body,env={})=>runInNewContext(body,env,{timeout:500});
const noop=()=>{};

async function checkMonitor(second,sameBatch,fail=false) {
  const log=[], signal={aborted:false};
  const hold=Promise.withResolvers();
  let polls=0;
  const entry=compile(monitor.replace(/^import .*$/gm,'').replace('export async','async')+
    '\nmonitorWeixinProvider',{
    logger:{withAccount:()=>({debug:noop,info:noop,error:noop})},
    getSyncBufFilePath:noop, loadGetUpdatesBuf:noop,
    saveGetUpdatesBuf:(_,v)=>log.push(v),
    WeixinConfigManager:class {async getForUser(){return {};}},
    async getUpdates(){
      assert.ok(++polls<=2);
      log.push('poll');
      return {ret:0,get_updates_buf:'cursor'+polls,msgs:polls===2?[second]:
        sameBatch?['work',second]:['work']};
    },
    async processOneMessage(message){
      log.push(message);
      if(message!== 'work'){signal.aborted=true;return;}
      if(fail){signal.aborted=true;throw Error('simulated interruption');}
      await hold.promise;
    },
    classifyFetchError(e){throw e;}
  });
  const done=entry({channelRuntime:{},accountId:'fixture',abortSignal:signal});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(log,['poll','cursor1','work']);
  hold.resolve();
  await done;
  assert.equal(log.includes(second),!fail);
  assert.equal(polls,sameBatch?1:2);
}
for(const event of ['stop','supplement','approval']) {
  await checkMonitor(event,true);
  await checkMonitor(event,false);
}
await checkMonitor('stop',true,true);
console.log('Reproduced 2.4.10 blocking and cursor-before-interruption');

// Driver finishes the aborted turn and latches a wake, without invoking an LLM.
const methods=compile('('+extract(loop,'function abortedCancelCause','/** Drives')+')');
const Loop=compile('(class {'+extract(loop,'\tsend(message, target, wakeup)','\trunMaintenance(')
  +extract(loop,'\twakeDriver(wakeAfterAbort','\tasync whenIdle(')
  +extract(loop,'\tasync kick()','\n\t}',)+'\n\t}\n})',{abortedCancelCause:methods,AbortController});
const host=compile('({'+extract(controller,'\tcancel(request) {','\n\tasync resolveAgent')+'})',
  {hasApiSessionSubagentOwner:()=>false});
const agent=new Loop();
const pending=['old'];
Object.assign(agent,{
  session:{},phase:{kind:'running',abort:new AbortController(),wakeRequested:false,turn:1},
  lifetimeSignal:new AbortController().signal,
  inbox:{clear(){pending.length=0;},get hasPending(){return !!pending.length;},
    splice(_,a,n,items){pending.push(...items);}},
  setPhase(p){this.phase=p;},async turn(){return false;}
});
let wakes=0;
agent.loopCtx={agents:{withInitiator(){wakes++;return Promise.resolve();}}};
host.ctx={agents:new Map([['s',agent]])};
assert.equal(host.cancel({sessionId:'s'}).accepted,true);
assert.equal(agent.phase.abort.signal.aborted,true);
assert.deepEqual(pending,['old']);
agent.steer('new');
assert.equal(agent.phase.wakeRequested,true);
await agent.kick();
assert.equal(wakes,1);
assert.deepEqual(pending,['old','new']);
console.log('Reproduced keepInbox + wake after steer, no claim of actual redispatch');

const selection=compile('({'+extract(controller,'\tasync selectModel(request)','\n\t}')+'\n}})');
let selected,warning;
const failure=Promise.withResolvers();
Object.assign(selection,{resolveAgent:async()=>({model:{select:x=>{selected=x;}}}),
  agents:{serializeImageAdmission:(_,fn)=>fn()},requireModel:noop,
  ctx:{llm:{resolveCallConfig:noop},agentDefaultModel:{saveSelection:()=>failure.promise},
    logger:{warn:x=>{warning=x;}}}});
const ack=await selection.selectModel({sessionId:'s',provider:'fixture',model:'candidate'});
assert.equal(ack.selected.model,selected.model);
failure.reject(Error('fixture persistence failed'));
await new Promise(resolve=>setImmediate(resolve));
assert.ok(warning.includes('not saved'));
console.log('Reproduced selected session with failed default persistence');

const stopBody=extract(bridge,'    // ① Generation bump','\n  }');
const stop=compile('(async function(event,key,text){'+stopBody+'\n})',{AbortController});
for(const live of [true,false]){
  const calls=[], notices=[];
  let binding='old', barrier;
  await stop.call({bumpGeneration:noop,sendCommandNotice:(_,s)=>notices.push(s),
    enqueueConversation:(_,fn)=>{barrier=fn;},
    options:{bindingStore:{get:()=>({sessionId:binding})},ctx:{commands:{execute:noop}},
      agentManager:{getLiveAgent:id=>live||id==='new'?{cancel:()=>calls.push(id)}:undefined}}
  },{},'chat','/stop');
  assert.match(notices[0],/已停止/);
  assert.equal(calls.length,Number(live));
  binding='new';
  await barrier();
  assert.equal(calls.at(-1),'new');
}
console.log('Reproduced early stop notice and cancellation of a newer binding');

// Same installed controller method, two synthetic transports, one attached agent.
// No desktop RPC or new headless session is opened.
const root=mkdtempSync(join(tmpdir(),'pacs-controller-'));
try {
  const dir=join(root,'fixture');
  const ref={project:'p',session:'s',task:'t',generation:1,turn:'r'};
  const routes=['desktop','wx'].map(channel=>({channel,account:'a',sender:'u',conversation:'c'}));
  const exec=provision(dir,[{...ref,routes,budget:2,allowed:['write'],children:[],model:'fixture'}],()=>true);
  const receive=receiver(dir,t=>routes[t]);
  const post=(t,text)=>receive(t,'','cursor',[{...routes[t],target:ref,message:'1',text}]);
  post(0,'work');
  const permit=exec.reserve(ref,{target:'t',action:'x',op:'write',value:'v'});
  assert.ok(permit);
  post(1,'/stop');
  const live={ref,exclusive:true,agent};
  assert.equal(requestCancel(dir,ref,boundHost(()=>live,attached=>{
    assert.equal(host.ctx.agents.get(ref.session),attached);
    return host.cancel({sessionId:ref.session});
  })),'stopping');
  assert.equal(agent.phase.abort.signal.aborted,true);
  assert.equal(exec.execute(permit),'blocked');
  const result=inspect(dir,ref);
  assert.equal(result.events.length,2);
  assert.equal(result.state,'sealed');
  assert.equal(result.effects.length,0);
  console.log('Scoped two-entry cancellation on one stub agent, no terminal claim');
} finally { rmSync(root,{recursive:true,force:true}); }
