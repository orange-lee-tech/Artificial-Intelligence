// Private fixture, one task per directory. No network, shell or live executor.
// The harness authenticates an opaque ticket independently of message fields.
// Neither SQLite nor the adjacent witness defends against a hostile filesystem.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readFileSync, writeFileSync, renameSync, lstatSync, mkdirSync } from 'node:fs';
import { TaskControls, BranchProgress } from './pacs-round5-isolated.mjs';
import { scopedControl } from './pacs-round6.mjs';

const id = x => typeof x === 'string' && x.trim() !== '';
const valid = s => [s.actor,s.session,s.task,s.turn,s.version,s.evidence].every(id);
const scope = ['actor','session','task','version'];
const hash = body => createHash('sha256').update(body).digest('hex');
const state = (state, extra) => ({state,...extra});
const pending = d => d.snapshot.journal?.pending;
const fresh = s => valid(s) && s.complete === true && s.rev === 0 && s.status === 'running' &&
  !s.journal && Array.isArray(s.activeIds) && s.activeIds.length === 1 && s.activeIds[0] === s.task &&
  Array.isArray(s.children) && s.children.every(id) &&
  new Set([s.task,...s.children]).size === 1+s.children.length;
function frame(snapshot, budget) {
  return {snapshot,budget,work:[],blocked:[],usedEvents:[],controlSent:[]};
}

// Provisioning must name a fresh directory. Opening an existing gate never provisions.
export function provision(dir, snapshot, budget) {
  if (!fresh(snapshot) || !Number.isSafeInteger(budget) || budget<1) throw Error('bad fixture');
  mkdirSync(dir,{mode:0o700});
  const db = new DatabaseSync(join(dir,'lab.db'));
  try {
    db.exec('CREATE TABLE ledger (k INTEGER PRIMARY KEY CHECK(k=1), body TEXT NOT NULL)');
    const body = JSON.stringify({prior:[],current:frame(snapshot,budget)});
    db.prepare('INSERT INTO ledger VALUES (1,?)').run(body);
    writeFileSync(join(dir,'head'),hash(body),{flag:'wx',flush:true});
  } finally { db.close(); }
}

function transaction(dir, event, fn) {
  const path=join(dir,'lab.db'), head=join(dir,'head');
  let db;
  try {
    if (!lstatSync(dir).isDirectory() || !lstatSync(path).isFile() ||
        !lstatSync(head).isFile()) return state('inspect');
    db=new DatabaseSync(path);
    db.exec('PRAGMA busy_timeout=100; PRAGMA synchronous=FULL; BEGIN IMMEDIATE');
    const {body}=db.prepare('SELECT body FROM ledger WHERE k=1').get();
    if (hash(body)!==readFileSync(head,'utf8')) throw Error('stale or uncertain');
    const all=JSON.parse(body);
    // An interrupted write leaves a fence. Never retry a possibly dispatched action.
    const mark = text => {
      writeFileSync(head+'.next',text,{flag:'wx',flush:true});
      renameSync(head+'.next',head);
    };
    if (event) mark(JSON.stringify({uncertain:event,previous:hash(body)}));
    const result=fn(all,all.current);
    if (event) {
      const next=JSON.stringify(all);
      db.prepare('UPDATE ledger SET body=? WHERE k=1').run(next);
      mark(hash(next));
    }
    db.exec('COMMIT');
    return result;
  } catch (err) {
    return state('inspect',{reason:err.code ?? err.message});
  } finally { db?.close(); }
}

function branch(e) { return JSON.stringify([e.branch,e.objective,e.target]); }
function observe(d) {
  const tracker=new BranchProgress({crossTurn:true,budget:d.budget,limit:3});
  const stopped=new Set(d.blocked);
  for (const {input,output} of d.work) {
    if (output?.status==='rejected-before-dispatch') continue;
    if (!output || output.status==='unknown') return null;
    const decision=tracker.observe({...input,...output,rev:input.seq});
    if (decision.state.endsWith('-stop')) stopped.add(branch(input));
    else if (decision.state!=='continue') return null;
  }
  return stopped;
}
function check(d,e,detect) {
  if (pending(d) || d.snapshot.status!=='running' || e.rev!==d.snapshot.rev)
    return 'blocked';
  const stopped=observe(d);
  if (!stopped) return 'inspect';
  if (stopped.has(branch(e))) return 'branch-stop';
  const result=detect(structuredClone(d.work.filter(w=>w.output?.status!=='rejected-before-dispatch')),structuredClone(e));
  if (result?.stuck===true && result.level==='critical') {
    d.blocked.push(branch(e));
    return 'native-stop';
  }
  if (!(result?.stuck===false || (result?.stuck===true && result.level==='warning'))) return 'inspect';
  return 'continue';
}

const sources = {message:'owner',receipt:'executor',restart:'human',reserve:'planner',
  enter:'planner',cancel:'controller',inspect:'owner'};
export function gate(dir,{resolve,matcher,detect,execute,inspect}) {
  return ticket => {
    const proof=resolve(ticket);
    if (!proof || !Object.hasOwn(sources,proof.event?.kind) ||
        sources[proof.event.kind]!==proof.source) return state('deny');
    const e=structuredClone(proof.event);
    if (!valid(e) || !id(e.event) || e.complete!==true || (e.kind==='message' && !id(e.text))) return state('deny');
    if (e.kind==='inspect') {
      const ledger=transaction(dir,null,(_,d)=>scope.every(k=>e[k]===d.snapshot[k]) &&
        e.turn===d.snapshot.turn ? structuredClone(d) : state('deny'));
      if (ledger.state==='deny') return ledger;
      // The independent inspector must itself enforce the authenticated scope
      // when the primary ledger is unavailable.
      return state('scope-only',{visible:inspect(e),ledger});
    }
    const decision=transaction(dir,e.event,(all,d)=>{
      const s=d.snapshot;
      if (!scope.every(k=>s[k]===e[k]) ||
          (!['reserve','enter'].includes(e.kind) && e.turn!==s.turn)) return state('deny');
      if (['message','receipt'].includes(e.kind)) {
        // Native session-wide queue clearing is intentionally unavailable here.
        if (e.kind==='receipt' && !d.controlSent.includes(e.request)) return state('unconfirmed');
        const writer=new TaskControls(s,text=>matcher(text) && /^\/?(?:stop|abort|halt|停止|停下来)[.!！?？。]*$/iu.test(text.trim()));
        if (e.kind==='message' && matcher(e.text) &&
            !/^\/?(?:stop|abort|halt|停止|停下来|暂停|pause|wait)[.!！?？。]*$/iu.test(e.text.trim()))
          return state('clarify');
        // Only re-evaluate an adjacent, unambiguous stop on this same pending pause.
        if (e.kind==='message' && pending(d)?.result==='paused' &&
            Number.isSafeInteger(e.rev) && e.rev>=0 && e.rev+1===s.rev &&
            /^(?:终止工作|停止当前工作|\/?stop)[。！!]*$/iu.test(e.text.trim()))
          e.rev=s.rev;
        const r=scopedControl(writer,{...e,ownerVerified:true});
        d.snapshot=writer.snapshot;
        return r;
      }
      if (e.rev!==s.rev) return state('stale');
      if (d.usedEvents.includes(e.event)) return state('duplicate');
      if (e.kind==='restart') {
        if (d.work.some(w=>w.entered && (!w.output || w.output.status==='unknown')))
          return state('inspect');
        if (s.status!=='cancelled' || pending(d) || e.from!==s.version || !id(e.to) ||
            !id(e.nextTurn) || e.nextTurn===s.turn || e.explicit!==true ||
            [d,...all.prior].some(x=>x.snapshot.version===e.to)) return state('deny');
        all.prior.push(d);
        all.current=frame({...s,version:e.to,turn:e.nextTurn,rev:0,journal:undefined,
          status:'running',activeIds:[s.task],children:[],evidence:e.evidence},d.budget);
        return state('ready');
      }
      if (e.kind==='cancel') {
        const p=pending(d);
        if (!p || e.request!==p.event || d.controlSent.includes(p.event)) return state('inspect');
        d.controlSent.push(p.event);
        d.usedEvents.push(e.event);
        const ack=execute(structuredClone({actor:s.actor,session:s.session,task:s.task,version:s.version,turn:s.turn,...p}));
        if (ack?.then) throw Error('asynchronous stub');
        return state('sent-to-stub');
      }
      if (e.kind==='reserve') {
        if (e.action!=='inventory' || ![e.target,e.objective,e.branch,e.params?.query,
            e.params?.cursor].every(id) || !Array.isArray(e.params.filters) ||
            !e.params.filters.every(id) || new Set(e.params.filters).size!==e.params.filters.length ||
            Object.keys(e.params).some(k=>!['query','filters','cursor','display'].includes(k)) ||
            !Number.isSafeInteger(e.seq) || e.seq<0 || e.seq<=(d.work.at(-1)?.input.seq ?? -1))
          return state('deny');
        const decision=check(d,e,detect);
        if (decision!=='continue') return state(decision);
        if (d.work.length>=d.budget) return state('budget-stop');
        d.usedEvents.push(e.event);
        d.work.push({input:e});
        return state('reserved',{used:d.work.length});
      }
      // Commit the entry claim before invoking the stub. An interrupted claim
      // needs reconciliation and must never automatically execute again.
      const last=d.work.at(-1);
      if (!last || last.input.event!==e.request || last.input.turn!==e.turn || last.entered || last.output)
        return state('deny');
      const decision=check({...d,work:d.work.slice(0,-1)},last.input,detect);
      if (decision==='native-stop') last.output={status:'rejected-before-dispatch'};
      if (decision!=='continue') return state(decision);
      d.usedEvents.push(e.event);
      last.entered=e.event;
      return state('claimed',{input:structuredClone(last.input)});
    });
    if (decision.state!=='claimed') return decision;

    // No database write lock during ordinary work. The executor must enforce
    // cancellation at the actual side-effect boundary in any future live adapter.
    let raw;
    try { raw=execute(decision.input); }
    catch { raw=null; }
    return transaction(dir,e.event,(_,d)=>{
      const last=d.work.at(-1);
      if (!scope.every(k=>d.snapshot[k]===e[k]) || !last || last.entered!==e.event ||
          last.input.event!==e.request || last.output) return state('inspect');
      const {status,result,position,newFacts,evidence}=raw ?? {};
      last.output=['success','failure'].includes(status) && id(result) && id(evidence) &&
        Number.isSafeInteger(position) && position>=0 && Array.isArray(newFacts) &&
        newFacts.every(id) && new Set(newFacts).size===newFacts.length ?
        {status,result,position,newFacts,evidence} : {status:'unknown'};
      return state(last.output.status);
    });
  };
}

// Bind the installed detector via injected exports. Replay durable outcomes
// in order and use one run key per task generation, including across turns.
// "exec" is the detector label only. Nothing here invokes a command.
export function nativeInventory({detect,record,outcome}) {
  return (history,candidate) => {
    const memory={}, config={enabled:true};
    const runId=JSON.stringify(scope.map(k=>candidate[k]));
    for (const {input:e,output:r} of history) {
      record(memory,'exec',e.params,e.event,config,{runId});
      outcome(memory,{toolName:'exec',toolParams:e.params,toolCallId:e.event,config,runId,
        result:{details:{status:'completed',exitCode:r.status==='success'?0:1,aggregated:r.result},
          content:[{type:'text',text:r.result}]}});
    }
    return detect(memory,'exec',candidate.params,config,{runId});
  };
}

// For a single, already scoped inbox batch. Ranking never authorizes an action.
// Only the trusted resolver may supply priority hints. Each ticket is rechecked.
export function drainBatch(tickets, resolve, handle) {
  const ranks=new Map([['inspect',0],['stop',1],['pause',2]]);
  const ranked=tickets.map(ticket=>({ticket,rank:ranks.get(resolve(ticket)?.priority) ?? 3}));
  return ranked.sort((a,b)=>a.rank-b.rank).map(({ticket})=>handle(ticket));
}
