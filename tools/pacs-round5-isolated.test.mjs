import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskControls, route, BranchProgress, assemble, recover, recommendRelease,
  TurnRecovery, outputRoom }
  from './pacs-round5-isolated.mjs';

const scope = { actor:'owner', session:'conversation', task:'root', turn:'turn', version:'v1' };
const state = { ...scope, status:'running', rev:4, complete:true, activeIds:['root'],
  children:[], evidence:'snapshot' };
const msg = { ...scope, kind:'message', text:'终止工作', ownerVerified:true,
  complete:true, event:'m1', rev:4, evidence:'ingress' };
const native = text => ['/stop','停止','暂停'].includes(text);
const writer = patch => new TaskControls({ ...state, ...patch }, native);
const receipt = { ...msg, kind:'receipt', request:'m1', event:'ack', confirmed:true,
  rev:5, settled:['root'], result:'cancelled', evidence:'proof' };
const timeout = { ...msg, kind:'approval-timeout', parent:'root', event:'expired', approval:'a' };
const waiting = { status:'waiting-approval', approval:'a' };

for (const [name, text, expected, patch = {}] of [
  ['stop','终止工作','stop-requested'],
  ['pause','暂停现在进行的工作！','pause-requested'],
  ['status','确保后台没有进程正在进行','status'],
  ['native','/stop','stop-requested'],
  ['native short phrase','暂停','stop-requested'],
  ['negation','不要终止工作','clarify'],
  ['quotation','“终止工作”是什么意思？','clarify'],
  ['multi-target','终止工作','clarify',{ activeIds:['root','another'] }],
  ['wrong target','终止工作','unknown',{ activeIds:['another'] }],
  ['not active','终止工作','idle',{ activeIds:[], status:'done' }],
  ['contradictory snapshot','终止工作','unknown',{ activeIds:[] }],
  ['approval','终止工作','stop-requested',waiting],
  ['unknown children','终止工作','unknown',{ children:null }],
  ['incomplete task flow','终止工作','unknown',{ complete:false }]
]) test('A / overflow bypass / '+name, () => {
  const w = writer(patch);
  const r = route(w, { ...msg, text }, () => assert.fail('history/flush/inference reached'));
  assert.equal(r.state,expected);
  assert.equal(w.snapshot.rev,expected.endsWith('-requested') ? 5 : 4);
});

for (const field of ['actor','turn','session','task','version','ownerVerified'])
  test('A / reject wrong '+field, () => {
    const w = writer();
    assert.equal(w.receive({ ...msg,[field]:'other' }).state,'deny');
    assert.deepEqual(w.snapshot,state);
  });

test('A / ordinary task reaches assembly once', () => {
  let calls = 0;
  route(writer(), { ...msg,text:'查插件列表' }, () => calls++);
  assert.equal(calls,1);
});
test('A / stop requires receipts for root and all scoped children', () => {
  const w = writer({ children:['c1','c2'] });
  assert.deepEqual(w.receive(msg).targets,['root','c1','c2']);
  assert.equal(w.receive(msg).state,'duplicate');
  assert.equal(w.receive({ ...msg,text:'暂停当前工作' }).state,'event-conflict');
  assert.equal(w.receive(receipt).state,'unconfirmed');
  assert.equal(w.snapshot.status,'running');
  assert.equal(w.receive({ ...receipt,event:'wrong',settled:['root','c1','other'] }).state,'unconfirmed');
  assert.equal(w.receive({ ...receipt,event:'right',settled:['c2','root','c1'] }).state,'cancelled');
  assert.equal(w.receive({ ...msg,event:'late' }).state,'stale');
  assert.equal(w.snapshot.rev,6);
});
test('A / pause cannot be confirmed as a kill', () => {
  const w = writer();
  w.receive({ ...msg,text:'暂停当前工作' });
  assert.equal(w.receive(receipt).state,'unconfirmed');
  assert.equal(w.receive({ ...receipt,event:'different',result:'paused' }).state,'paused');
  assert.equal(w.receive({ ...msg,rev:6,event:'status',text:'查看后台任务' }).status,'paused');
});
test('A / concurrent control and approval cannot override an accepted request', () => {
  const w = writer(waiting);
  w.receive(msg);
  assert.equal(w.receive({ ...msg,rev:5,event:'other' }).state,'pending');
  assert.equal(w.receive({ ...timeout,rev:5 }).state,'closed');
  assert.equal(w.receive(receipt).state,'cancelled');
  assert.equal(w.receive({ ...timeout,rev:6,event:'another' }).state,'closed');
});
test('A / timeout is scoped and never dispatched', () => {
  const w = writer(waiting);
  assert.equal(w.receive({ ...timeout,event:'wrong',approval:'b' }).state,'unknown');
  assert.equal(route(w,timeout,()=>assert.fail()).state,'timeout-recorded');
  assert.equal(w.snapshot.status,'failed');
  assert.equal(w.receive(timeout).state,'duplicate');
});
test('A / delayed expiry cannot revive a completed task', () => {
  const w = writer({ status:'done',activeIds:[] });
  assert.equal(route(w,timeout,()=>assert.fail()).state,'closed');
  assert.equal(w.snapshot.status,'done');
});

const params = { query:'inventory',filters:['active','verified'],cursor:'first' };
const sample = (i,patch) => ({ ...scope, event:'e'+i, rev:i, complete:true, branch:'inventory',
  objective:'list', action:'lookup', target:'bundle', result:'unchanged', evidence:'ref'+i,
  newFacts:[], position:0, params, ...patch });
const progress = () => new BranchProgress({ limit:3,budget:12 });
function run(n,change=()=>({})) {
  const b = progress();
  return Array.from({length:n},(_,i)=>b.observe(sample(i,change(i))));
}
for (const [name, change, expected] of [
  ['exact',()=>({}),4],
  ['equivalent',i=>({params:{...params,query:' inventory ',display:String(i),
    filters:i%2 ? [...params.filters].reverse() : params.filters}}),4],
  ['alternating',i=>({action:i%2 ? 'read' : 'lookup',result:'r'+(i%2)}),5],
  ['different cursors with progress',i=>({params:{...params,cursor:'p'+i},position:i}),0],
  ['monotonic polling',i=>({action:'poll',position:i}),0],
  ['new evidence',i=>({newFacts:['fact'+i]}),0],
  ['repeated evidence',()=>({newFacts:['same']}),4]
]) test('B / '+name, () => {
  const rows = run(10,change);
  assert.equal(rows.findIndex(x=>x.state==='branch-stop')+1,expected);
  if (expected) assert.equal(rows.at(-1).last,'ref0');
  else assert.ok(rows.every(x=>x.state==='continue'));
});
test('B / independent branch, target and version survive', () => {
  const b = progress();
  for(let i=0;i<4;i++) b.observe(sample(i));
  assert.equal(b.observe(sample(4)).state,'branch-stop');
  for(const field of ['branch','task','turn','version','objective','target'])
    assert.equal(b.observe(sample(5,{[field]:'other'})).completed,1);
});
test('B / stale, duplicate and incomplete events do not consume budget', () => {
  const b=progress();
  b.observe(sample(2));
  assert.equal(b.observe(sample(2)).state,'duplicate');
  assert.equal(b.observe(sample(1)).state,'stale');
  assert.equal(b.observe(sample(3,{complete:false})).state,'inspect');
  assert.equal(b.observe(sample(3,{params:{...params,unknown:true}})).state,'inspect');
  assert.equal(b.observe(sample(4)).completed,2);
});
test('B / distinct noise cannot bypass hard cap', () => {
  assert.equal(run(12,i=>({result:'noise'+i})).at(-1).state,'budget-stop');
});

const pair = i => ({call:'c'+i,replyTo:'c'+i,tool:'inventory',args:'base',
  result:'verified'.repeat(20),evidence:'ref'+i,unresolved:false});
const req = { profile:'wechat',goal:'inventory',permissions:['read'],unresolved:['origin pending'],
  required:['catalog'],documents:{catalog:'metadata',irrelevant:'omit'},prompt:'question',tools:'schema',
  pairs:[pair(1),pair(2),{...pair(3),unresolved:true}],complete:true };
const meter = (seq,change={}) => {
  let index=0;
  return c => ({profile:c.profile,complete:true,budget:100,meter:'synthetic',
    ...(index ? change : {}),pressure:seq[index++]});
};
test('C / documents on demand, no unrelated context', () => {
  assert.deepEqual(assemble(req).documents,[['catalog','metadata']]);
  assert.deepEqual(assemble({...req,required:[]}).documents,[]);
  assert.equal(assemble({...req,required:['absent']}),null);
});
for(const [name,patch] of [
  ['tail missing',{complete:false}],['orphan',{pairs:[{...pair(1),replyTo:'lost'}]}],
  ['duplicate id',{pairs:[pair(1),pair(1)]}],['lost permissions',{permissions:[]}],
  ['missing goal',{goal:''}],['unknown facts',{unresolved:null}],['unknown agent',{profile:'other'}]
])test('C / '+name,()=>{
  assert.equal(recover({...req,...patch},()=>assert.fail(),()=>assert.fail()).state,'inspect');
});
for(const [name,seq,expected,change] of [
  ['fits',[100],'eligible'],['unchanged',[110,110],'no-progress'],
  ['worse',[110,120],'no-progress'],['partial',[110,101],'still-over-budget'],
  ['meter drift',[110,90],'inspect',{meter:'other'}],
  ['scope drift',[110,90],'inspect',{profile:'default'}],
  ['budget drift',[110,90],'inspect',{budget:101}],
  ['incomplete meter',[110,90],'inspect',{complete:false}]
])test('C / '+name,()=>{
  const r=recover(req,meter(seq,change),()=>assert.fail('unexpected checkpoint'));
  assert.equal(r.state,expected);
  assert.equal(r.controlsAvailable,true);
  assert.ok(r.events.length<=1);
});
test('C / verify persisted pairs, scope, pending facts and provenance',()=>{
  const original=structuredClone(req);
  const r=recover(req,meter([140,95]),structuredClone);
  assert.equal(r.state,'eligible');
  assert.deepEqual(r.events,['summary-start','summary-verified']);
  assert.deepEqual(r.context.pairs,[req.pairs[0],req.pairs[2]]);
  assert.deepEqual(r.context.summaries,[{retained:'c1',references:[['c2','ref2']]}]);
  for(const field of ['goal','permissions','unresolved','prompt','tools'])
    assert.deepEqual(r.context[field],req[field]);
  assert.deepEqual(req,original);
});
test('C / storage failure or mismatched readback blocks retry',()=>{
  assert.equal(recover(req,meter([101,80]),()=>{throw Error('injected')}).state,'inspect');
  assert.equal(recover(req,meter([101,80]),d=>({...d,pairs:[]})).state,'checkpoint-unverified');
});
test('C / no new eligible material refuses re-entry',()=>{
  const r=recover({...req,pairs:[pair(1)]},meter([101]),()=>assert.fail());
  assert.equal(r.state,'no-progress');
  assert.deepEqual(r.events,[]);
});

const idle={ boundary:true,complete:true,load:'model',owner:'worker',generation:1,
  pending:0,jobs:0,idle:true,ownsLoad:true,slotCount:1,userWaiting:false,pressureNormal:true,
  at:10,validUntil:12,batchDue:true };
const decision = (first,second,lock=true,clock=11) => recommendRelease(first,{
  now:()=>clock, withLock:inspect=>inspect(second,lock)
});
for(const [name,patch]of [
  ['new task',{pending:1}],['busy',{jobs:1}],['unknown occupancy',{idle:null}],
  ['missing sample',{complete:false}],['another owner',{owner:'other'}],
  ['stale load',{generation:2}],['pressure',{pressureNormal:false}],
  ['preemption',{userWaiting:true}],
  ['no ownership',{ownsLoad:false}],['not a boundary',{boundary:false}],
  ['shared slot',{slotCount:2}],['no policy evidence',{batchDue:undefined}]
])test('D / withdraw on '+name,()=>{
  assert.equal(decision(idle,{...idle,...patch}),'withdraw');
  assert.notEqual(decision({...idle,...patch},idle),'release-candidate');
});
test('D / candidate only with lock, time and boundary',()=>{
  assert.equal(decision(idle,idle),'release-candidate');
  assert.equal(decision(idle,idle,false),'keep');
  assert.equal(decision(idle,idle,true,13),'keep');
  assert.equal(decision({...idle,pressureNormal:null},idle),'yield');
  assert.equal(recommendRelease(idle,{now:()=>11,withLock(){throw Error('busy')}}),'keep');
});

test('D / a newer valid observation may supersede an older valid one',()=>{
  assert.equal(decision({...idle,at:9},idle),'release-candidate');
});
test('D / older observation under lock invalidates recommendation',()=>{
  assert.equal(decision(idle,{...idle,at:9}),'withdraw');
});

test('A / inconsistent task evidence cannot support an idle claim',()=>{
  const w=writer({status:'done',activeIds:[],children:['running-child']});
  assert.equal(w.receive(msg).state,'unknown');
});
test('A / wait for stop confirmation before ordinary work',()=>{
  const w=writer();
  w.receive(msg);
  const r=route(w,{...msg,rev:5,text:'查插件列表',event:'next'},()=>assert.fail('dispatch'));
  assert.equal(r.state,'pending');
});
test('A / a confirmed stop removes children from the active view',()=>{
  const w=writer({children:['child']});
  w.receive(msg);
  w.receive({...receipt,settled:['root','child']});
  assert.deepEqual(w.receive({...msg,event:'check',rev:6,text:'查看后台任务'}).children,[]);
});
test('A / negated and quoted native commands cannot fall through to ordinary work',()=>{
  for(const text of ['不要 /stop','请解释「/stop」','别执行 stop','不要停下来'])
    assert.equal(writer().receive({...msg,text}).state,'clarify');
});
test('B / missing version never counts as progress',()=>{
  assert.equal(progress().observe(sample(0,{version:''})).state,'inspect');
});
test('C / duplicate observations must not discard state transitions',()=>{
  const r=recover({...req,pairs:[pair(1),{...pair(2),result:'different'},pair(3)]},
    meter([110,50]),()=>assert.fail('lost transition'));
  assert.equal(r.state,'no-progress');
});
test('C / immutable before reading even if meter reuses its output object',()=>{
  const shared={meter:'fixture',budget:100,profile:'wechat',complete:true};
  let n=0;
  const r=recover(req,()=>Object.assign(shared,{pressure:n++===0?110:105}),structuredClone);
  assert.equal(r.state,'still-over-budget');
  assert.equal(r.before.pressure,110);
});
test('D / reject an affirmative lock return that contradicts the actual recheck',()=>{
  assert.notEqual(recommendRelease(idle,{now:()=>11,withLock(cb){
    cb({...idle,jobs:1},true);
    return 'release-candidate';
  }}),'release-candidate');
});
const turn = {...req,...scope,historyRevision:9,evidence:'tail'};
test('C / same revision cannot loop, independent control path remains available',()=>{
  const gate=new TurnRecovery(turn);
  const r=gate.attempt(turn,meter([120,115]),()=>assert.fail());
  assert.equal(r.state,'still-over-budget');
  assert.equal(gate.attempt(turn,()=>assert.fail(),()=>assert.fail()).state,'reentry-blocked');
  assert.equal(route(writer(),msg,()=>assert.fail()).state,'stop-requested');
  assert.equal(gate.attempt({...turn,historyRevision:10},meter([90]),()=>assert.fail()).state,'eligible');
});
test('C / concurrent callback cannot recursively commit or replace history',()=>{
  const gate=new TurnRecovery(turn);
  const r=gate.attempt(turn,meter([140,90]),draft=>{
    assert.equal(gate.attempt({...turn,historyRevision:10},meter([50]),()=>assert.fail()).state,'reentry-blocked');
    return draft;
  });
  assert.equal(r.state,'eligible');
});
test('C / cross-profile and stale inputs cannot renew recovery',()=>{
  const gate=new TurnRecovery(turn);
  for(const patch of [{profile:'default'},{task:'other'},{version:'other'},{complete:false}])
    assert.equal(gate.attempt({...turn,...patch},()=>assert.fail(),()=>assert.fail()).state,'inspect');
  assert.equal(gate.attempt(turn,meter([90]),()=>assert.fail()).state,'eligible');
  assert.equal(gate.attempt({...turn,historyRevision:1},()=>assert.fail(),()=>assert.fail()).state,'reentry-blocked');
});
test('C / observed input can invalidate an estimated fit',()=>{
  assert.equal(outputRoom(13949,16384,2048).state,'fits');
  assert.deepEqual(outputRoom(14549,16384,2048),{state:'insufficient',remaining:1835,deficit:213});
  assert.equal(outputRoom(null,16384,2048).state,'inspect');
});
