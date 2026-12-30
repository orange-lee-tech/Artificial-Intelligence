// Offline fixture only. No DSH client, credentials, network, shell or file tools.
// Owner provisions once. Only authenticated transports get receiver(), only the
// original host gets an executor. No automatic recovery of execution authority.
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { lstatSync, mkdirSync, readFileSync, writeFileSync, linkSync, unlinkSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { control, lookup } from './pacs-round5.mjs';

const key = JSON.stringify;
const id = x => typeof x === 'string' && x.trim().length > 0 && x.length <= 256;
const requireValid = ok => { if (!ok) throw Error('invalid fixture or scope'); };
const one = (db, sql, ...args) => db.prepare(sql).get(...args);
const run = (db, sql, ...args) => db.prepare(sql).run(...args);
const all = (db, sql, ...args) => db.prepare(sql).all(...args);
const scope = r => key([r.project, r.session, r.task, r.generation, r.turn]);
const peer = r => key([r.channel, r.account, r.sender, r.conversation]);
const getTask = (db, k) => one(db, 'SELECT * FROM tasks WHERE k=?', k);

function open(dir, name, fresh = false) {
  const file = join(dir, name);
  if (!fresh) requireValid(lstatSync(dir).isDirectory() && lstatSync(file).isFile());
  const db = new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout=150; PRAGMA synchronous=FULL');
  if (fresh) db.exec('PRAGMA journal_mode=WAL');
  return db;
}
function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = fn();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
}

function intent(text) {
  const cmd = text.trim();
  if (['/stop','停止','终止'].includes(cmd)) return 'stop';
  if (['/pause','暂停'].includes(cmd)) return 'pause';
  if (cmd === '/status') return 'inspect';
  if (/^\/(approve|reject) [a-z0-9_-]+$/i.test(cmd)) return 'answer';
  if (/^\/|\b(stop|cancel|pause|abort)\b|停下来|批准|同意|拒绝/iu.test(cmd)) return 'clarify';
  const result = control({ownerVerified:true, text, activeIds:['bound'], snapshotComplete:true});
  return result === 'pass' ? 'note' : result.replace('-requested','');
}

// Each route is minted by the trusted resolver. Message text never selects a target.
function apply(db, k, text, receivedAt) {
  const task = getTask(db,k);
  const action = intent(text);
  if (action === 'inspect' || action === 'clarify') return action;
  if (task.state === 'finished') return 'already-ended';
  if (task.state === 'sealed') return 'sealed';
  if (action === 'stop' || action === 'pause') {
    run(db, 'UPDATE tasks SET state=?,rev=rev+1,answer=NULL WHERE k=?',
      action === 'stop' ? 'sealed' : 'paused', k);
    return action + '-accepted';
  }
  if (task.state !== 'running') return 'held';
  if (action === 'answer') {
    const [choice,q] = text.trim().split(' ');
    if (q !== task.question || task.answer || receivedAt >= task.expires || Date.now() >= task.expires) return 'expired-or-unbound';
    run(db,'UPDATE tasks SET answer=?,rev=rev+1 WHERE k=?',choice.toLowerCase(),k);
    return 'answer-recorded';
  }
  run(db,'UPDATE tasks SET rev=rev+1 WHERE k=?',k);
  return 'note';
}

function record(db, channel, account, msg, now, revisions) {
  msg ??= {};
  const {sender,conversation,message,text,target} = msg;
  const route = peer({channel,account,sender,conversation});
  const k = target && scope(target);
  if (![sender,conversation,message].every(id) || typeof text !== 'string' || !text.trim() || text.length > 16384 ||
      !k || !one(db,'SELECT 1 FROM routes WHERE peer=? AND k=?',route,k)) {
    run(db,'INSERT INTO quarantine VALUES(?,?,?)',route,id(message)?message:null,'unbound-or-malformed');
    return {decision:'denied'};
  }
  const old = one(db,'SELECT * FROM inbox WHERE peer=? AND message=?',route,message);
  if (old) {
    if (old.body === text && old.k === k) return {...old};
    run(db,'INSERT INTO quarantine VALUES(?,?,?)',route,message,'conflict');
    return {decision:'conflict'};
  }
  const observed = revisions[k];
  const decision = apply(db,k,text,now);
  const applied = getTask(db,k).rev;
  const seq = run(db,`INSERT INTO inbox(peer,message,k,body,observed,applied,decision,received)
    VALUES(?,?,?,?,?,?,?,?)`,route,message,k,text,observed,applied,decision,now).lastInsertRowid;
  return {...one(db,'SELECT * FROM inbox WHERE seq=?',seq)};
}

// A transport can deposit an authenticated batch even if the admission mutex
// is busy. Only the intake transaction advances the cursor. No user callback,
// attachment download or tool call runs on either writer. One poller per stream.
function spool(dir,fn) {
  const q = open(dir,'mail');
  try { return fn(q); } finally { q.close(); }
}
function pending(dir,k) {
  return spool(dir,q=>!!one(q,'SELECT 1 FROM waiting WHERE k=?',k));
}
export function receiver(dir,resolve) {
  function deliver(channel,account,previous,next,batch) {
    requireValid([channel,account].every(id) && typeof previous === 'string' && id(next)
      && Array.isArray(batch) && batch.length<=256);
    const stream = key([channel,account]);
    const payload = key(batch);
    requireValid(payload.length<=1048576);
    const handle = createHash('sha256').update(key([stream,previous,next,payload])).digest('hex');
    const db = open(dir,'intake');
    try {
      const cursor = one(db,'SELECT cursor FROM streams WHERE stream=?',stream)?.cursor;
      requireValid(cursor !== undefined);
      const prior = one(db,'SELECT * FROM batches WHERE stream=? AND cursor=?',stream,next);
      if (prior && (prior.prev !== previous || prior.payload !== payload)) throw Error('cursor conflict');
      if (!prior && (cursor !== previous || next === previous)) throw Error('stale cursor');
      const forget = () => spool(dir,q=>transaction(q,()=>{
        run(q,'DELETE FROM waiting WHERE handle=?',handle);
        run(q,'DELETE FROM mail WHERE handle=?',handle);
      }));
      if (prior) {
        forget();
        return {cursor,receipts:JSON.parse(prior.receipts)};
      }
      const revisions = {};
      for (const m of batch) {
        if (!m?.target) continue;
        const k = scope(m.target);
        const route = peer({channel,account,sender:m.sender,conversation:m.conversation});
        if (one(db,'SELECT 1 FROM routes WHERE peer=? AND k=?',route,k)) revisions[k] = getTask(db,k).rev;
      }
      const staged = spool(dir,q=>transaction(q,()=>{
        const previousBatch = one(q,'SELECT * FROM mail WHERE stream=?',stream);
        if (previousBatch) {
          if (previousBatch.handle!==handle) throw Error('recover pending batch first');
          return previousBatch;
        }
        const received = Date.now();
        run(q,'INSERT INTO mail VALUES(?,?,?,?,?,?,?)',handle,stream,previous,next,payload,received,key(revisions));
        for (const k of Object.keys(revisions)) run(q,'INSERT INTO waiting VALUES(?,?)',handle,k);
        return {received,revisions:key(revisions)};
      }));
      let result;
      try {
        result = transaction(db,()=>{
          if (one(db,'SELECT cursor FROM streams WHERE stream=?',stream).cursor!==previous)
            throw Error('stale cursor');
          const observed = JSON.parse(staged.revisions);
          const receipts=batch.map(m=>record(db,channel,account,m,staged.received,observed));
          run(db,'INSERT INTO batches VALUES(?,?,?,?,?)',stream,next,previous,payload,key(receipts));
          run(db,'UPDATE streams SET cursor=? WHERE stream=?',next,stream);
          return {cursor:next,receipts};
        });
      } catch (error) {
        if (error.errcode===5) return {state:'received',handle};
        throw error;
      }
      forget();
      return result;
    } finally { db.close(); }
  }
  function send(ticket,previous,next,batch) {
    const {channel,account}=resolve(ticket) ?? {};
    return deliver(channel,account,previous,next,batch);
  }
  // Explicit intake recovery only. Never re-run ordinary work.
  send.recover = ticket => {
    const {channel,account}=resolve(ticket) ?? {};
    requireValid([channel,account].every(id));
    const rows=spool(dir,q=>all(q,'SELECT * FROM mail WHERE stream=? ORDER BY rowid',key([channel,account])));
    return rows.map(row=>deliver(channel,account,row.prev,row.cursor,JSON.parse(row.payload)));
  };
  send.cursor = ticket => {
    const {channel,account}=resolve(ticket) ?? {};
    requireValid([channel,account].every(id));
    const d=open(dir,'intake');
    try {
      const row=one(d,'SELECT cursor FROM streams WHERE stream=?',key([channel,account]));
      requireValid(row);
      return row.cursor;
    } finally { d.close(); }
  };
  return send;
}

// Fetch raw envelopes only. A processing worker consumes committed notes separately.
export async function pollOnce(send,ticket,getUpdates) {
  const prior = send.recover(ticket);
  if (prior.length) return prior[0];
  const cursor = send.cursor(ticket);
  const {next,batch} = await getUpdates(cursor);
  if (!batch.length && next===cursor) return {cursor,receipts:[]};
  return send(ticket,cursor,next,batch);
}

function consoleRoute(ref) {
  const account = createHash('sha256').update(scope(ref)).digest('hex');
  return {channel:'local',account,sender:'owner',conversation:'console'};
}

export function provision(dir, definitions, resourceOK) {
  requireValid(typeof resourceOK === 'function' && definitions.length);
  mkdirSync(dir,{mode:0o700});
  const inbox = open(dir,'intake',true);
  const work = open(dir,'business',true);
  const mail = open(dir,'mail',true);
  const plans = new Map();
  try {
    mail.exec(`
      CREATE TABLE mail(handle TEXT PRIMARY KEY,stream TEXT UNIQUE,prev TEXT,cursor TEXT,payload TEXT,received INTEGER,revisions TEXT);
      CREATE TABLE waiting(handle TEXT,k TEXT,PRIMARY KEY(handle,k));`);
    inbox.exec(`
      CREATE TABLE tasks(k TEXT PRIMARY KEY,state TEXT,rev INTEGER,targets TEXT,
        question TEXT,expires INTEGER,answer TEXT,model TEXT);
      CREATE TABLE routes(peer TEXT,k TEXT,PRIMARY KEY(peer,k));
      CREATE TABLE streams(stream TEXT PRIMARY KEY,cursor TEXT);
      CREATE TABLE batches(stream TEXT,cursor TEXT,prev TEXT,payload TEXT,receipts TEXT,
        PRIMARY KEY(stream,cursor));
      CREATE TABLE inbox(seq INTEGER PRIMARY KEY,peer TEXT,message TEXT,k TEXT,body TEXT,
        observed INTEGER,applied INTEGER,decision TEXT,received INTEGER,UNIQUE(peer,message));
      CREATE TABLE quarantine(peer TEXT,message TEXT,reason TEXT);`);
    work.exec(`
      CREATE TABLE claims(k TEXT,action TEXT,target TEXT,op TEXT,revision INTEGER,result TEXT,checked INTEGER,
        PRIMARY KEY(k,action));
      CREATE TABLE effects(k TEXT,action TEXT,value TEXT,PRIMARY KEY(k,action));
      CREATE TABLE settled(k TEXT PRIMARY KEY,proof TEXT);`);
    transaction(inbox,() => {
      for (const plan of structuredClone(definitions)) {
        const {project,session,task,generation,turn,children,model,routes,budget,allowed,approval} = plan;
        const targets = [task,...children];
        requireValid([project,session,turn,model,...targets].every(id) &&
          new Set(targets).size === targets.length && Number.isSafeInteger(generation) && generation>0 &&
          Number.isSafeInteger(budget) && budget>0 && routes.length && Array.isArray(allowed) &&
          allowed.every(x => ['read','write','external','publish'].includes(x)) &&
          (!approval || (id(approval.id) && Number.isSafeInteger(approval.expires) &&
            id(approval.action) && targets.includes(approval.target) && allowed.includes(approval.op) &&
            typeof approval.value==='string')));
        const k = scope(plan);
        plans.set(k,plan);
        run(inbox,"INSERT INTO tasks VALUES(?,'running',0,?,?,?,NULL,?)",
          k,key(targets),approval?.id ?? null,approval?.expires ?? null,model);
        const local = consoleRoute(plan);
        run(inbox,'INSERT INTO routes VALUES(?,?)',peer(local),k);
        run(inbox,"INSERT INTO streams VALUES(?,'')",key([local.channel,local.account]));
        for (const r of routes) {
          requireValid([r.channel,r.account,r.sender,r.conversation].every(id) && r.channel !== 'local');
          run(inbox,'INSERT INTO routes VALUES(?,?)',peer(r),k);
          run(inbox,"INSERT OR IGNORE INTO streams VALUES(?,'')",key([r.channel,r.account]));
        }
      }
    });
  } finally { mail.close(); work.close(); inbox.close(); }
  return executor(dir,plans,resourceOK);
}

// No model-visible callbacks. Work lock FIRST. The intake mutex covers only the
// final local check, bounded fixture publication/readback and SQL commit. No external callbacks.
function business(dir, fn) {
  const work = open(dir,'business');
  let db;
  try {
    work.exec('BEGIN IMMEDIATE');
    db = open(dir,'intake');
    return transaction(db,() => {
      const result = fn(work,db);
      work.exec('COMMIT');
      return result;
    });
  } finally { db?.close(); work.close(); }
}
const claim = (w,k,a) => one(w,'SELECT * FROM claims WHERE k=? AND action=?',k,a);
// No caller-selected filenames. Hard link publishes an already flushed private
// staging file without overwriting another artifact, on the same filesystem.
export function artifact(dir,ref,action) {
  const name = createHash('sha256').update(key([scope(ref),action])).digest('hex');
  return join(dir,name+'.txt');
}
function readback(file,value) {
  try { return lstatSync(file).isFile() && readFileSync(file).equals(Buffer.from(value)); }
  catch { return false; }
}
function executor(dir,plans,resourceOK) {
  // These process-local one-shot permits cannot be reconstructed from rolled-back stores.
  const spent = new Set(), tickets = new Map(), dispatched = new Map();
  function intact(w,k) {
    return (dispatched.get(k) ?? []).every(a=>['success','failure','unknown'].includes(claim(w,k,a)?.result));
  }
  function permitted(t,p,{op,action,target,value}) {
    return t?.state === 'running' && p.allowed.includes(op) &&
      (op === 'read' || !t.question || (t.answer === '/approve' && Date.now()<t.expires &&
        action===p.approval.action && target===p.approval.target &&
        op===p.approval.op && value===p.approval.value));
  }
  return {
    reserve(ref, {action,target,op,value}) {
      const k = scope(ref), p = plans.get(k);
      if (!p || ![action,target].every(id) || ![p.task,...p.children].includes(target) ||
          typeof value !== 'string' || value.length>16384 || resourceOK() !== true) return null;
      const a = key([k,action]);
      if (spent.has(a)) return null;
      return business(dir,(w,d) => {
        const t = getTask(d,k);
        if (!intact(w,k) || pending(dir,k) || !permitted(t,p,{op,action,target,value})) return null;
        const rows = all(w,'SELECT * FROM claims WHERE k=?',k);
        if (rows.some(x => x.action===action || x.result==='unknown')) return null;
        const failures = rows.filter(x=>x.target===target && x.result==='failure').length;
        if (lookup({completed:rows.length,budget:p.budget,repeats:failures,limit:2,
          evidenceAdvanced:false}) !== 'continue') return null;
        const token = randomUUID();
        spent.add(a);
        tickets.set(token,{k,action,target,op,value,rev:t.rev});
        run(w,"INSERT INTO claims VALUES(?,?,?,?,?,'reserved',0)",k,action,target,op,t.rev);
        return token;
      });
    },
    execute(token) {
      const permit = tickets.get(token);
      if (!permit) return 'denied';
      const {k,action,op,value,rev} = permit;
      if (op==='publish') {
        // Persist uncertainty BEFORE crossing the SQL/filesystem boundary.
        // A crash leaves this claim frozen, even if publication never ran.
        const ready = business(dir,(w,d)=>{
          if (claim(w,k,action)?.result!=='reserved') return false;
          const failures = one(w,"SELECT COUNT(*) AS n FROM claims WHERE k=? AND target=? AND result='failure'",k,permit.target).n;
          if (failures>=2 || getTask(d,k)?.state!=='running' || pending(dir,k) ||
              one(w,"SELECT 1 FROM claims WHERE k=? AND result='unknown'",k)) {
            run(w,"UPDATE claims SET result='blocked' WHERE k=? AND action=?",k,action);
            return false;
          }
          run(w,"UPDATE claims SET result='unknown' WHERE k=? AND action=?",k,action);
          return true;
        });
        if (!ready) return 'blocked';
        const stage = join(dir,token+'.part');
        const file = artifact(dir,plans.get(k),action);
        tickets.delete(token);
        writeFileSync(stage,value,{flag:'wx',mode:0o600,flush:true});
        try {
          const safe = resourceOK() === true;
          return business(dir,(w,d)=>{
            if (claim(w,k,action)?.result!=='unknown') return 'denied';
            const t = getTask(d,k);
            if (!safe || !intact(w,k) || pending(dir,k) || t.rev!==rev ||
                !permitted(t,plans.get(k),permit)) {
              run(w,"UPDATE claims SET result='blocked' WHERE k=? AND action=?",k,action);
              return 'blocked';
            }
            if (!dispatched.has(k)) dispatched.set(k,[]);
            dispatched.get(k).push(action);
            try { linkSync(stage,file); } catch { return 'unknown'; }
            run(w,'INSERT INTO effects VALUES(?,?,?)',k,action,value);
            run(w,"UPDATE claims SET result='success' WHERE k=? AND action=?",k,action);
            return 'success';
          });
        } finally { unlinkSync(stage); }
      }
      const safe = resourceOK() === true;
      return business(dir,(w,d) => {
        const t = getTask(d,k);
        if (claim(w,k,action)?.result !== 'reserved') return 'denied';
        tickets.delete(token);
        let result = 'blocked';
        const failures = one(w,"SELECT COUNT(*) AS n FROM claims WHERE k=? AND target=? AND result='failure'",k,permit.target).n;
        if (intact(w,k) && failures<2 && safe && !pending(dir,k) && t.rev === rev && permitted(t,plans.get(k),permit) &&
            !one(w,"SELECT 1 FROM claims WHERE k=? AND result='unknown'",k)) {
          if (!dispatched.has(k)) dispatched.set(k,[]);
          dispatched.get(k).push(action);
          // Synthetic read of one fixed object, atomic SQL publication or lost remote ACK.
          if (op === 'write') run(w,'INSERT INTO effects VALUES(?,?,?)',k,action,value);
          result = op === 'external' ? 'unknown' : op === 'read' && value !== 'brief' ? 'failure' : 'success';
        }
        run(w,'UPDATE claims SET result=? WHERE k=? AND action=?',result,k,action);
        return result;
      });
    },
    // Independent fixture verifier. No completion flag from an agent.
    verify(ref, expected) {
      const k = scope(ref);
      return business(dir,(w,d) => {
        const rows = all(w,'SELECT * FROM claims WHERE k=?',k);
        const effect = one(w,'SELECT value FROM effects WHERE k=? AND action=?',k,expected.action);
        const task = getTask(d,k);
        if (!intact(w,k) || pending(dir,k) || task?.state !== 'running' || rows.length !== 1 ||
            rows[0].revision!==task.rev ||
            rows[0].result !== 'success' || !['write','publish'].includes(rows[0].op) ||
            (rows[0].op==='publish' && !readback(artifact(dir,ref,expected.action),expected.value)) ||
            !effect || effect.value !== expected.value) return 'unverified';
        run(w,'UPDATE claims SET checked=1 WHERE k=?',k);
        run(d,"UPDATE tasks SET state='finished',rev=rev+1 WHERE k=?",k);
        return 'VERIFIED';
      });
    }
  };
}

export function localStop(dir, ref, message) {
  requireValid(id(message));
  const r = consoleRoute(ref);
  const local = receiver(dir,()=>r);
  const recovery = local.recover();
  if (recovery[0]?.state==='received') return recovery[0];
  const previous = local.cursor();
  const next = randomUUID();
  const result = local(null,previous,next,[{...r,target:ref,message,text:'/stop'}]);
  return result.receipts?.[0] ?? result;
}

// Host must compare its live immutable binding and invoke synchronously in one turn.
// Only a confirmed, empty, generation-specific terminal inventory can settle.
export function boundHost(current, cancel) {
  return {
    cancelIfCurrent(k) {
      const live = current();
      if (!live || !live.exclusive || scope(live.ref)!==k || live.inFlightCancel) return false;
      // Synchronous compare and request on the host thread. Never re-resolve by session alone.
      live.inFlightCancel = true;
      return cancel(live.agent)?.accepted === true;
    }
  };
}

export function requestCancel(dir,ref,host) {
  const d = open(dir,'intake');
  try {
    const k = scope(ref);
    if (getTask(d,k)?.state !== 'sealed') return 'denied';
    try { return host.cancelIfCurrent(k) === true ? 'stopping' : 'unconfirmed'; }
    catch { return 'unconfirmed'; }
  } finally { d.close(); }
}

export function reconcile(dir,ref,action,receipt) {
  const k = scope(ref);
  return business(dir,(w) => {
    if (receipt?.scope !== k || receipt.action !== action || !['success','failure'].includes(receipt.result)
      || claim(w,k,action)?.op!=='external' || claim(w,k,action)?.result !== 'unknown') return 'unconfirmed';
    if (receipt.result==='success') run(w,'INSERT INTO effects VALUES(?,?,?)',k,action,'external-confirmed');
    run(w,'UPDATE claims SET result=? WHERE k=? AND action=?',receipt.result,k,action);
    return receipt.result;
  });
}
export function settle(dir,ref,inventory) {
  const k = scope(ref);
  return business(dir,(w,d) => {
    const t = getTask(d,k);
    if (t?.state !== 'sealed') return 'denied';
    run(w,"UPDATE claims SET result='blocked' WHERE k=? AND result='reserved'",k);
    if (one(w,"SELECT 1 FROM claims WHERE k=? AND result='unknown'",k)) return 'unknown';
    const actual = all(w,"SELECT action,result FROM claims WHERE k=? AND result IN ('success','failure') ORDER BY rowid",k)
      .map(row=>[row.action,row.result]);
    if (inventory?.scope !== k || inventory.terminal !== true || inventory.inboxEmpty !== true ||
        key(inventory.targets)!==t.targets) return 'stopping';
    // The independent executor journal, not a copy of our two local databases.
    if (key(inventory.dispatched)!==key(actual)) {
      run(w,"INSERT OR REPLACE INTO settled VALUES(?,'unknown')",k);
      return 'unknown';
    }
    run(w,'INSERT OR REPLACE INTO settled VALUES(?,?)',k,key(inventory));
    return one(w,'SELECT 1 FROM effects WHERE k=?',k) ? 'stopped-with-effects' : 'stopped-no-effect';
  });
}

export function inspect(dir,ref) {
  const k = scope(ref), d = open(dir,'intake');
  let w;
  try {
    w = open(dir,'business');
    return transaction(d,() => {
      const task = getTask(d,k);
      requireValid(task);
      const actions = all(w,'SELECT * FROM claims WHERE k=?',k);
      const count = result => actions.filter(x=>x.result===result).length;
      // A pre-publication uncertainty marker is not evidence that link() ran.
      const uncertainDispatch = actions.filter(x=>x.op==='publish' && x.result==='unknown').length;
      const effects = all(w,'SELECT action FROM effects WHERE k=?',k).map(x=>x.action);
      const events = all(d,'SELECT * FROM inbox WHERE k=? ORDER BY seq',k);
      let state = task.state;
      const closed = one(w,'SELECT proof FROM settled WHERE k=?',k);
      if (count('unknown') || closed?.proof==='unknown') state = 'unknown';
      else if (state === 'sealed' && closed)
        state = effects.length ? 'stopped-with-effects' : 'stopped-no-effect';
      return {state,awaitingIntake:pending(dir,k),sealed:task.state==='sealed',model:task.model,events,actions,effects,
        dispatched:count('success')+count('failure')+count('unknown')-uncertainDispatch,
        uncertainDispatch,
        success:count('success'),failure:count('failure'),unknown:count('unknown')};
    });
  } finally { w?.close(); d.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd,dir,json,message] = process.argv.slice(2);
  const ref = JSON.parse(json);
  requireValid(cmd === 'stop' || cmd === 'status');
  console.log(key(cmd === 'stop' ? localStop(dir,ref,message) : inspect(dir,ref)));
}
