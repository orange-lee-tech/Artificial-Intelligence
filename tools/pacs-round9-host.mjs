// Load only in a private, network-denied DSH CLI test profile (see Round 9).
// AgentLoop, Agents, Session, Tools and the in-memory model service are native.
// No provider, transport, child scheduler or production controller plugin.
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {provision,receiver,inspect,settle,boundHost,requestCancel} from './pacs-round8.mjs';

export const name='pacs-round9-lab';
export const inject=['agents','agentLoop','sessions','tools','llm'];
const message = text => ({source:{kind:'user'},content:[{type:'text',text}]});
const end = agent => agent.session.snapshotEvents().filter(e=>e.type==='turn/end').at(-1)?.data.reason.kind;
const identity = r => JSON.stringify([r.project,r.session,r.task,r.generation,r.turn]);
const routes = ['desktop','wx'].map(channel=>({channel,account:'fixture',sender:'owner',conversation:'demo'}));

export async function apply(ctx) {
  assert.equal(process.env.PACS_ISOLATED_LAB,'9');
  assert.deepEqual(ctx.tools.schemas(),[]);
  const path=resolve(dirname(process.argv[1]),'../../dsh-llm/lib/index.js');
  const {LlmAdapter,createUserMessage}=await import(pathToFileURL(path));
  const waits=new Map(), runs=[];
  class Stub extends LlmAdapter {
    async *stream({sessionId,signal,tools,provider,model}) {
      assert.equal(provider,'fixture');
      assert.equal(model,'stub');
      assert.equal(tools?.length??0,0);
      runs.push(sessionId);
      const wait=waits.get(sessionId);
      if (wait) {
        waits.delete(sessionId);
        wait.resolve();
        await new Promise(done=>signal.addEventListener('abort',done,{once:true}));
        signal.throwIfAborted();
      }
      yield {type:'text-delta',index:0,text:'fixture'};
      yield {type:'finish',reason:{kind:'stop'}};
    }
  }
  ctx.llm.registerAdapter(['fixture'],new Stub());
  const make=async (sessionId,parentSession)=>{
    const meta={cwd:process.cwd()};
    if(parentSession) Object.assign(meta,{parentSession,origin:'subagent'});
    const handle=await ctx.agents.create({sessionId,meta,agentOptions:{provider:'fixture',model:'stub'}});
    assert.equal(ctx.agents.get(sessionId),handle.agent);
    assert.deepEqual(ctx.tools.schemas(handle.agent),[]);
    return handle;
  };
  const hold=agent=>{
    const wait=Promise.withResolvers();
    waits.set(agent.id,wait);
    agent.followup(createUserMessage(message('work')));
    return wait.promise;
  };
  for(const start of [0,1]) {
    const session='session-'+start;
    const root=await make(session);
    const sub=await make(session+'-child',session);
    const a=root.agent, b=sub.agent;
    assert.equal(b.session.header.parentSession,a.session.id);
    const ref={project:'p',session,task:'task-'+start,generation:1,turn:'1'};
    const dir=join(mkdtempSync(join(process.cwd(),'lab-')),'control');
    const exec=provision(dir,[{...ref,children:[b.id],routes,budget:4,allowed:['write'],model:'stub'}],()=>true);
    const send=receiver(dir,t=>routes[t]);
    let seq=0;
    const post=(t,text)=>{
      assert.equal(ctx.agents.get(ref.session),a);
      const id=String(++seq);
      return send(t,send.cursor(t),id,[{...routes[t],message:id,target:ref,text}]).receipts[0].decision;
    };
    assert.equal(post(start,'work'),'note');
    await hold(a);
    await hold(b);
    const action={action:'x',target:ref.task,op:'write',value:'draft'};
    const permit=exec.reserve(ref,action);
    assert.ok(permit);
    if (start) assert.equal(exec.execute(permit),'success');
    const queued=[];
    for (const text of ['supplement','更正：只读，不要写入文件。']) {
      const result=post(1-start,text);
      assert.equal(result,queued.length?'review-required':'note');
      const item=createUserMessage(message(text));
      a.steer(item);
      queued.push(item.id);
    }
    assert.deepEqual(a.inbox.nextStep.map(m=>m.id),queued);
    const busy=new DatabaseSync(join(dir,'intake'));
    busy.exec('BEGIN IMMEDIATE');
    const pauseId=String(++seq);
    const paused=send(start,send.cursor(start),pauseId,
      [{...routes[start],message:pauseId,target:ref,text:'/pause'}]);
    assert.equal(paused.state,'received');
    assert.equal(busy.prepare('SELECT state FROM tasks').get().state,'running');
    busy.exec('ROLLBACK');
    busy.close();
    assert.equal(send.recover(start)[0].receipts[0].decision,'pause-accepted');
    const lock=new DatabaseSync(join(dir,'business'));
    lock.exec('BEGIN IMMEDIATE');
    assert.equal(post(1-start,'/stop'),'stop-accepted');
    assert.equal(post(1-start,'/stop'),'stop-duplicate');
    assert.equal(send(1-start,send.cursor(1-start),String(seq+1),
      [{...routes[1-start],message:String(seq),target:ref,text:'/status'}]).receipts[0].decision,'conflict');
    lock.exec('ROLLBACK');
    lock.close();
    let live={ref,exclusive:true,agent:a};
    const host=boundHost(()=>live,agent=>{
      assert.equal(ctx.agents.get(ref.session),agent);
      agent.cancel({kind:'user'},{keepInbox:true});
      return {accepted:true};
    });
    assert.equal(requestCancel(dir,ref,host),'stopping');
    assert.equal(inspect(dir,ref).state,'sealed');
    assert.equal(a.inbox.hasPending,true);
    await a.whenIdle();
    assert.equal(end(a),'aborted');
    assert.equal(b.status,'running');
    if (!start) assert.equal(exec.execute(permit),'blocked');
    assert.equal(settle(dir,ref,{scope:identity(ref),terminal:true,targets:[ref.task]}),'stopping');
    b.cancel({kind:'parent'},{keepInbox:true});
    await b.whenIdle();
    assert.equal(end(b),'aborted');
    // Remove only the entries demonstrably owned by this binding.
    for(const id of queued) a.inbox.remove(id);
    assert.equal(a.inbox.hasPending || b.inbox.hasPending,false);
    assert.equal(inspect(dir,ref).dispatched,start);
    assert.equal(exec.reserve(ref,{...action,target:b.id,action:'late'}),null);
    const inventory={scope:identity(ref),targets:[ref.task,b.id],
      terminal:[a,b].every(agent=>agent.status==='idle' && end(agent)==='aborted'),
      inboxEmpty:!a.inbox.hasPending&&!b.inbox.hasPending,
      dispatched:start?[['x','success']]:[]};
    const state=settle(dir,ref,inventory);
    assert.equal(state,start?'stopped-with-effects':'stopped-no-effect');
    live={ref:{...ref,generation:2},exclusive:true,agent:a};
    await hold(a);
    assert.equal(requestCancel(dir,ref,host),'unconfirmed');
    assert.equal(a.status,'running');
    a.cancel({kind:'user'});
    await a.whenIdle();
    assert.equal(runs.filter(id=>id===session).length,2);
    assert.ok(!a.session.snapshotEvents().some(e=>e.type==='user/message' && queued.includes(e.data.id)));
    console.log(JSON.stringify({host:process.pid,source:routes[start].channel,ref,agent:a.id,
      child:b.id,turns:[end(a),end(b)],inbox:queued.length,tools:ctx.tools.schemas(a).length,state}));
    exec.close();
    await sub.dispose();
    await root.dispose();
  }
  // Unprotected control. An old next-turn item is actually claimed after a late wake.
  const control=await make('wake');
  const a=control.agent;
  await hold(a);
  const old=createUserMessage(message('old'));
  a.followup(old);
  a.cancel({kind:'user'},{keepInbox:true});
  a.steer(createUserMessage(message('late')));
  await a.whenIdle();
  const events=a.session.snapshotEvents();
  assert.ok(events.some(e=>e.type==='user/message' && e.data.id===old.id));
  assert.equal(runs.filter(id=>id==='wake').length,3);
  assert.equal(end(a),'completed');
  await control.dispose();
  console.log('PASS native shared host, both routes, retained item replay control',runs);
}
