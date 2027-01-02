// Loaded only by the sandboxed CLI profile. No provider or transport.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {controller,digest} from './pacs-round10.mjs';
import {dialogue} from './pacs-dialogue-lab.mjs';

export const name='pacs-round10-lab';
export const inject=['agents','agentLoop','sessions','tools','llm',...(process.env.PACS_IDLE==='1'?[]:['subagents','jobs','fs'])];
const end=a=>a.session.snapshotEvents().filter(e=>e.type==='turn/end').at(-1)?.data.reason.kind;
// The native working-directory service requires fs. Its deployment fallback
// must deny mutations even when a plugin calls the service without a tool.
async function verifyReadOnly(fs) {
  assert.equal(fs.sandboxMode,'read-only');
  const dir=mkdtempSync(join(process.cwd(),'fs-policy-')), file=join(dir,'source');
  writeFileSync(file,'original',{flag:'wx',mode:0o600});
  const src=await fs.resolve(file), dst=await fs.resolve(join(dir,'new'));
  const denied={code:'FS_SANDBOX_DENIED'};
  await assert.rejects(fs.writeText(dst,'create',{kind:'createIfAbsent'}),denied);
  await assert.rejects(fs.writeText(src,'replace'),denied);
  await assert.rejects(fs.editText(src,{oldString:'original',newString:'edit'}),denied);
  await assert.rejects(fs.patchText(src,[{lineNumber:1,oldLines:['original'],newLines:['patch']}]),denied);
  await assert.rejects(fs.moveFile(src,dst,{}),denied);
  await assert.rejects(fs.deleteFile(src),denied);
  assert.deepEqual(readdirSync(dir),['source']);
  assert.equal(readFileSync(file,'utf8'),'original');
  console.log('PASS native fs default denial: create, replace, edit, patch, move, delete');
}

export async function apply(ctx) {
  assert.equal(process.env.PACS_ISOLATED_LAB,'10');
  assert.deepEqual(ctx.tools.schemas(),[]);
  if (process.env.PACS_IDLE==='1') {
    console.log('idle ready');
    await new Promise(done=>setTimeout(done,32000));
    console.log('idle end'); return;
  }
  await verifyReadOnly(ctx.fs);
  const native=mod=>import(pathToFileURL(resolve(dirname(process.argv[1]),'../../dsh-'+mod+'/lib/index.js')));
  const {LlmAdapter,createUserMessage}=await native('llm');
  const {defineTool}=await native('tools');
  const message=text=>createUserMessage({source:{kind:'user'},content:[{type:'text',text}]});
  const plans=new Map(), active=new Map(), issued=new Map(), children=new Map();
  // Keep the single synthetic inference slot observable, including child agents.
  const blocked=async signal=>{
    signal.throwIfAborted();
    await new Promise(done=>signal.addEventListener('abort',done,{once:true}));
    signal.throwIfAborted();
  };
  let busy=false, streams=0;
  class Stub extends LlmAdapter {
    async *stream(input) {
      assert.equal(busy,false,'overlapping inference');
      busy=true; streams++;
      try { yield* this.respond(input); } finally { busy=false; }
    }
    async *respond({sessionId,signal,tools,provider,model,messages}) {
      assert.deepEqual([provider,model,tools.length],['fixture','stub',2]);
      const p=plans.get(sessionId);
      const calls=p.shift();
      if (calls?.resolve) {
        calls.resolve(messages);
        await blocked(signal);
      }
      if (calls) {
        const batch=typeof calls==='function'?await calls(JSON.stringify(messages)):calls;
        for (const [index,{name,body}] of batch.entries()) {
          const id='c'+(++serial);
          issued.set(id,{sessionId,name,body});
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
  // The native pipeline checks guards only for calls going through the executor.
  // Also require its exact one-use execution at the body, even on direct plugin calls.
  const admitted=new WeakMap(), denials=[];
  ctx.tools.guard(exec=>{
    const call=issued.get(exec.callId);
    const child=children.get(exec.agent?.id);
    if (!call || exec.agent?.id!==call.sessionId || ctx.agents.get(call.sessionId)!==exec.agent ||
        exec.name!==call.name || exec.arguments.body!==call.body) return 'Unexpected tool invocation';
    issued.delete(exec.callId);
    if (child && ctx.subagents.rootOf(exec.agent)===child.parent) active.set(exec.agent,child.read);
    const op=active.get(exec.agent);
    if (!op || (exec.name==='lab_write' && op.readOnly)) {
      denials.push([exec.agent?.id,exec.name]);
      return 'No task-bound permission';
    }
    admitted.set(exec,{op,body:call.body});
  });
  for (const name of ['lab_read','lab_write']) {
    ctx.tools.register(defineTool({name,description:'Restricted fixture only',
      parameters:{body:{type:'string',required:true}},
      output:{schema:{type:'string'},render:(_,text)=>[{type:'text',text}]},
      isConcurrencySafe:()=>name==='lab_read',
      async execute({body},exec) {
        const claim=admitted.get(exec), op=active.get(exec.agent);
        admitted.delete(exec);
        if (!op || claim?.op!==op || claim.body!==body || exec.name!==name) throw Error('no binding');
        exec.signal.throwIfAborted();
        return op(name,body,exec.signal);
      }}));
  }
  const make=(sessionId,parentSession)=>ctx.agents.create({sessionId,
    meta:{cwd:process.cwd(),...(parentSession?{parentSession,origin:'subagent'}:{})},
    agentOptions:{provider:'fixture',model:'stub'}});
  const park=(a,next)=>{
    const w=Promise.withResolvers();
    plans.set(a.id,[[{name:'lab_read',body:'checkpoint'}],w]);
    a.followup(message(next));
    return Promise.race([w.promise,a.whenIdle().then(()=>{throw Error('checkpoint stream ended');})]);
  };
  // Use the installed in-process spawn provider. Only this trusted lab hook
  // can request activation. No delegation or jobs tool is exposed to the model.
  async function startChecks(parent) {
    const live=[], registry=ctx.jobs, jobDone=Promise.withResolvers();
    const plugin=ctx.tools.get('lab_write',parent);
    const direct=()=>plugin.execute({body:'v3'},{agent:parent,name:'lab_write'});
    await assert.rejects(direct(),/no binding/);
    const attach=registry.attachController('lab-owner');
    const job=registry.start({kind:'fixture',label:'check draft',owner:parent.id,run(){
      return {done:jobDone.promise,async cancel(){
        await assert.rejects(direct(),/no binding/);
        jobDone.resolve({status:'killed'});
      }};
    }});
    const status=()=>registry.get(job,parent.id).status;
    // Stagger the streams. The two native tool bodies run concurrently.
    for (let n=0;n<2;n++) {
      const childId=randomUUID(), ready=Promise.withResolvers();
      const read=Object.assign(async (name,body,signal)=>{
        assert.deepEqual([name,body],['lab_read','brief']);
        ready.resolve();
        await blocked(signal);
      },{readOnly:true});
      children.set(childId,{parent,read});
      plans.set(childId,[[{name:'lab_write',body:'v3'}],[{name:'lab_read',body:'brief'}]]);
      const run=await ctx.subagents.startActivation({
        provider:'spawn',parent,childId,label:'check draft',delivery:'caller',maxDepth:1,
        prompt:[{type:'text',text:'检查草稿'}],signal:new AbortController().signal});
      await Promise.race([ready.promise,run.result.then(r=>{throw Error('child ended early '+r.stopReason);})]);
      const agent=ctx.agents.get(run.childId);
      assert.equal(agent.session.header.parentSession,parent.id);
      assert.equal(ctx.subagents.rootOf(agent),parent);
      assert.throws(()=>registry.get(job,agent.id),/another session/);
      assert.ok(denials.some(([who,name])=>who===agent.id && name==='lab_write'));
      live.push({agent,run});
    }
    const running=()=>live.filter(x=>x.agent.status==='running').length;
    assert.equal(running(),2);
    assert.equal(status(),'running');
    return {
      terminal:()=>live.every(({agent})=>!ctx.agents.get(agent.id) && end(agent)==='aborted') &&
        ctx.agents.list().every(agent=>agent===parent) && status()==='killed' &&
        registry.list(parent.id).every(row=>row.status==='killed'),
      empty:()=>live.every(({agent})=>!agent.inbox.hasPending),
      async drain(checkpoint) {
        await ctx.subagents.drainDescendants([parent]);
        const reasons=await Promise.all(live.map(async ({run})=>(await run.result).stopReason));
        assert.deepEqual(reasons,['aborted','aborted']);
        assert.equal(running(),0);
        checkpoint();
        assert.equal(registry.kill(job,parent.id,'owner stop'),'requested');
        assert.equal(status(),'stopping');
        checkpoint();
        await registry.wait(job,1000,parent.id);
        assert.equal(status(),'killed');
        for (const {agent} of live) { children.delete(agent.id); active.delete(agent); }
        attach();
        return {children:reasons,deniedChildWrites:live.length,job:status(),directDenied:2};
      }
    };
  }
  if (process.env.PACS_WEEKLY==='1') {
    const {weekly}=await import('./pacs-weekly-lab.mjs');
    await weekly({make,plans,active,startChecks,end,message,slot:()=>({busy,streams})});
    return;
  }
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
      const current=c.inspect(id);
      const scope={generation,rev:current.rev,body,version,expires:Date.now()+30000};
      if (current.noWrite) scope.override=current.phase; // explicit per-version fixture consent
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
    // A blocked tool can overlap work on the parent without occupying a second stream.
    const reading=Promise.withResolvers();
    active.set(b,Object.assign(async (_name,_body,signal)=>{
      reading.resolve();
      await blocked(signal);
    },{readOnly:true}));
    plans.set(b.id,[[{name:'lab_read',body:'brief'}]]);
    b.followup(message('wait')); await reading.promise;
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
    active.delete(a); active.delete(b); await child.dispose(); await root.dispose();
  }
  await dialogue({make,plans,active,park,startChecks,end,message,slot:()=>({busy,streams}),tools:ctx.tools});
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
