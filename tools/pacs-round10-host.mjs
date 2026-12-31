// Loaded only by the sandboxed CLI profile. No provider or transport.
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {controller,digest} from './pacs-round10.mjs';

export const name='pacs-round10-lab';
export const inject=['agents','agentLoop','sessions','tools','llm'];
const end=a=>a.session.snapshotEvents().filter(e=>e.type==='turn/end').at(-1)?.data.reason.kind;
export async function apply(ctx) {
  assert.equal(process.env.PACS_ISOLATED_LAB,'10');
  assert.deepEqual(ctx.tools.schemas(),[]);
  if (process.env.PACS_IDLE==='1') {
    console.log('idle ready');
    await new Promise(done=>setTimeout(done,32000));
    console.log('idle end'); return;
  }
  const native=mod=>import(pathToFileURL(resolve(dirname(process.argv[1]),'../../dsh-'+mod+'/lib/index.js')));
  const {LlmAdapter,createUserMessage}=await native('llm');
  const {defineTool}=await native('tools');
  const message=text=>createUserMessage({source:{kind:'user'},content:[{type:'text',text}]});
  const plans=new Map(), active=new Map();
  class Stub extends LlmAdapter {
    async *stream({sessionId,signal,tools,provider,model,messages}) {
      assert.deepEqual([provider,model,tools.length],['fixture','stub',2]);
      const p=plans.get(sessionId);
      const calls=p.shift();
      if (calls?.resolve) {
        calls.resolve();
        await new Promise(done=>signal.addEventListener('abort',done,{once:true}));
        signal.throwIfAborted();
      }
      if (calls) {
        const batch=typeof calls==='function'?await calls(JSON.stringify(messages)):calls;
        for (const [index,{name,body}] of batch.entries()) {
          const id='c'+(++serial);
          yield {type:'tool-call-delta',index,id,name,argumentsDelta:JSON.stringify({body})};
        }
        yield {type:'finish',reason:{kind:'tool-calls'}};
      } else {
        yield {type:'text-delta',index:0,text:'fixture'};
        yield {type:'finish',reason:{kind:'stop'}};
      }
    }
  }
  let serial=0;
  ctx.llm.registerAdapter(['fixture'],new Stub());
  for (const name of ['lab_read','lab_write']) {
    ctx.tools.register(defineTool({name,description:'Restricted fixture only',
      parameters:{body:{type:'string',required:true}},
      output:{schema:{type:'string'},render:(_,text)=>[{type:'text',text}]},
      isConcurrencySafe:()=>name==='lab_read',
      async execute({body},exec) {
        const op=active.get(exec.agent);
        if (!op) throw Error('no binding');
        return op(name,body);
      }}));
  }
  const make=(sessionId,parentSession)=>ctx.agents.create({sessionId,
    meta:{cwd:process.cwd(),...(parentSession?{parentSession,origin:'subagent'}:{})},
    agentOptions:{provider:'fixture',model:'stub'}});
  const park=a=>{
    const w=Promise.withResolvers(); plans.set(a.id,[w]); a.followup(message('wait')); return w.promise;
  };
  const request='读取项目简报，整理一份进度草稿';
  const correction='第 2 项改为待核对，先别写文件';
  for (const start of [0,1]) {
    const peers=['wx','desktop'].map(peer=>[{}, {owner:'fixture',thread:'lab',peer}]);
    const dir=mkdtempSync(join(process.cwd(),'case-'));
    const base=join(dir,'store'), routes=new Map(peers);
    const c=controller(base,routes,{fresh:true});
    const post=(i,text,opts)=>c.receive(peers[i][0],String(++serial),text,opts);
    const offline=post(start,request,{newTopic:true});
    assert.equal(post(1-start,'/status').items[0].state,'waiting-model');
    assert.equal(post(1-start,'/stop').state,'stopping');
    const {id,generation,number}=post(start,request,{newTopic:true});
    const root=await make(id), child=await make(id+'-sub',id);
    const a=root.agent,b=child.agent;
    assert.equal(b.session.header.parentSession,a.session.id);
    const brief=join(dir,'brief');
    writeFileSync(brief,'1. 接口已核验\n2. 草稿完成',{flag:'wx'});
    const files=()=>readdirSync(join(base,'versions')).sort().map((f,i)=>{
      assert.equal(f,id+'-v'+(i+1));
      return {version:i+1,sha:digest(readFileSync(join(base,'versions',f)))};
    });
    const trace=[];
    let ticket,inject,parallel=0,peak=0;
    active.set(a,async (name,body)=>{
      trace.push(['dispatch',name,body]);
      if (name==='lab_read') {
        peak=Math.max(peak,++parallel);
        await new Promise(done=>setTimeout(done,20)); parallel--;
        if (c.inspect(id).stop || body!=='brief') {trace.push(['denied']); throw Error('outside fixture');}
        return readFileSync(brief,'utf8');
      }
      const ok=c.publish(ticket,body,inject);
      trace.push(['effect',ok]); return ok?'saved':'blocked';
    });
    const grant=(body,version)=>{
      const scope={generation,rev:c.inspect(id).rev,body,version,expires:Date.now()+30000};
      assert.ok(c.confirm(peers[1-start][0],id,scope));
      trace.push(['permit',version,scope.rev,digest(body)]);
      return c.reserve(id,body);
    };
    const run=async (text,...steps)=>{
      plans.set(id,steps); a.followup(message(text)); await a.whenIdle();
      assert.equal(end(a),'completed'); assert.equal(steps.length,0);
    };
    const write=body=>[{name:'lab_write',body}];
    // The adapter only sees messages. A separate fixture owner accepts the proposal.
    const proposal=Promise.withResolvers(), authorized=Promise.withResolvers();
    const first=run(request,[{name:'lab_read',body:'brief'},{name:'lab_read',body:'other'}],async history=>{
      const source=history.match(/1\. 接口已核验\\n2\. 草稿完成/u);
      assert.ok(source);
      const draft='进度草稿\n'+source[0].replace('\\n','\n');
      proposal.resolve(draft);
      await authorized.promise;
      return write(draft);
    });
    const v1=await Promise.race([proposal.promise,first.then(()=>{throw Error('no proposal');})]);
    assert.equal(v1,'进度草稿\n1. 接口已核验\n2. 草稿完成');
    trace.push(['proposal',v1]); ticket=grant(v1,1); authorized.resolve();
    await first;
    assert.deepEqual(files(),[{version:1,sha:digest(v1)}]);
    assert.equal(peak,2);
    assert.ok(trace.some(x=>x[0]==='denied'));
    ticket=grant('撤回',2);
    assert.equal(post(start,'/revoke').state,'revoked');
    await run('revoke',write('撤回'));
    ticket=grant('旧稿',2);
    assert.equal(post(1-start,correction).state,'read-only');
    await run(correction,write('旧稿'));
    assert.equal(files().length,1);
    const v2=v1.replace('草稿完成','待核对');
    trace.push(['proposal',v2]); ticket=grant(v2,2);
    await run('changed args',write(v2+'!'));
    assert.equal(files().length,1);
    ticket=grant(v2,2);
    await run('确认范围并保存修订',write(v2));
    assert.deepEqual(files(),[v1,v2].map((body,i)=>({version:i+1,sha:digest(body)})));
    assert.equal(post(start,'/stop',{generation:offline.generation,number}).state,'unbound');
    ticket=grant('v3',3);
    await park(b);
    inject=()=>{
      assert.equal(post(1-start,'先停一下').state,'paused');
      assert.equal(post(start,'/stop').state,'stopping');
      assert.equal(post(start,'/stop',{number,generation}).state,'stopping');
    };
    await parkDuringWrite();
    async function parkDuringWrite() {
      const wait=Promise.withResolvers();
      plans.set(id,[write('v3'),wait]); a.followup(message('v3')); await wait.promise;
    }
    assert.deepEqual(trace.filter(x=>x[0]==='effect').map(x=>x[1]),[true,false,false,false,true,false]);
    a.cancel({kind:'user'},{keepInbox:true}); await a.whenIdle();
    const proof=seq=>({source:'observer',generation,instance:c.inspect(id).instance,seq,
      terminal:[a,b].every(x=>x.status==='idle'&&end(x)==='aborted'),
      empty:!a.inbox.hasPending&&!b.inbox.hasPending,files:files()});
    assert.equal(b.status,'running');
    assert.equal(c.evidence(id,proof(1)),'stopping');
    assert.equal(c.reserve(id,'v3'),null);
    b.cancel({kind:'parent'},{keepInbox:true}); await b.whenIdle();
    assert.equal(c.evidence(id,proof(2)),'stopped-with-effects');
    const result=c.inspect(id).outbox;
    assert.equal(result.saved.length,2); assert.equal(result.unresolved,false);
    c.sending(id); c.close();
    console.log(JSON.stringify({host:process.pid,source:peers[start][1].peer,number,id,generation,
      offline:offline.number,dir,peak,tools:ctx.tools.schemas(a).length,trace,result,proof:proofSummary()}));
    function proofSummary(){return [end(a),end(b)];}
    active.delete(a); await child.dispose(); await root.dispose();
  }
  // Independent lost-ack task. Do not contaminate either primary task.
  const actor={}, routes=new Map([[actor,{owner:'fixture',thread:'lost',peer:'wx'}]]);
  const dir=join(mkdtempSync(join(process.cwd(),'fault-')),'store');
  const c=controller(dir,routes,{fresh:true});
  const r=c.receive(actor,'job','effect followed by lost ack',{newTopic:true});
  const root=await make(r.id), a=root.agent;
  const body='lost-ack';
  assert.ok(c.confirm(actor,r.id,{rev:r.rev,generation:r.generation,version:1,body,expires:Date.now()+30000}));
  const ticket=c.reserve(r.id,body);
  active.set(a,(_,value)=>c.publish(ticket,value,undefined,()=>{throw Error('lost response');}));
  plans.set(r.id,[[{name:'lab_write',body}]]);
  a.followup(message('fault')); await a.whenIdle();
  assert.equal(readFileSync(join(dir,'versions',r.id+'-v1'),'utf8'),body);
  assert.equal(c.receive(actor,'stop','/stop').state,'review');
  c.close(); active.delete(a); await root.dispose();
  const d=controller(dir,routes);
  assert.equal(d.inspect(r.id).outbox.state,'review');
  assert.equal(d.reserve(r.id,body),null);
  d.close();
  console.log('PASS native versions and lost-ack review');
}
