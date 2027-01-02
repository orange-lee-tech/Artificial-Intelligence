// Single-host synthetic lab. Only the adapter holds route tokens and only the
// observer supplies execution evidence. Tools receive no authority to confirm.
import {DatabaseSync} from 'node:sqlite';
import {randomUUID as uuid,createHash} from 'node:crypto';
import {openSync,closeSync,writeFileSync,readFileSync,fsyncSync,linkSync,
        unlinkSync,lstatSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual as same} from 'node:util';
import {interpret,describe,nextStep} from './pacs-dialogue.mjs';

export const digest=x=>createHash('sha256').update(x).digest('hex');
function transaction(db,f) {
  db.exec('BEGIN IMMEDIATE');
  try { const result=f(); db.exec('COMMIT'); return result; }
  catch(error) { db.exec('ROLLBACK'); throw error; }
}
function create(file,data) {
  const fd=openSync(file,'wx',0o600);
  try { writeFileSync(fd,data); fsyncSync(fd); } finally { closeSync(fd); }
}
function fence(t) {
  t.rev++; t.grant=null; t.hold=true;
  if (t.execution) {
    // A checkpoint can be resumed, an old execution or proposal cannot.
    t.phase=t.execution.from;
    delete t.execution;
  }
}
function state(t) {
  if (t.conflict || t.uncertain || t.intent) return 'review';
  if (t.stop) return !t.done?'stopping':t.saved.length?'stopped-with-effects':'stopped-no-effect';
  return t.pending?'classifying':t.lost?'disconnected':t.phase;
}
function receipt(t) {
  const status=state(t);
  return {id:t.id,number:t.number,generation:t.generation,rev:t.rev,state:status,
    saved:t.saved,previewed:t.previewed,change:t.change,noSend:t.noSend,noWrite:t.noWrite,answer:describe(t,status),
    unresolved:!!(status==='review'||t.lost&&!t.done||t.pending||(t.stop&&!t.done))};
}
function owned(t,r) { return !!(r&&t&&t.owner===r.owner&&t.thread===r.thread); }
function open(file) {
  const db=new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=50');
  return db;
}

// No attachment, inference or task writer on this path. A different process
// can use this handle while the host is occupied. Never acknowledge a failed insert.
function deposit(inbox,routes,check,token,mid,text,opts) {
  const route=routes.get(token);
  const {newTopic=false,number,generation,reply,kind='direct'}=opts;
  if (!route||kind!=='direct'||typeof mid!=='string'||!mid||mid.length>256||
      typeof text!=='string'||!text.trim()||text.length>4096) return {state:'denied'};
  const {owner,thread,peer}=route;
  if (![owner,thread,peer].every(x=>typeof x==='string'&&x.length>0)) return {state:'denied'};
  const channel=JSON.stringify([owner,thread,peer]);
  if ((reply!=null&&typeof reply!=='string')||(number!=null&&typeof number!=='string')||
      (generation!=null&&!Number.isSafeInteger(generation))) return {state:'denied'};
  const message={owner,thread,peer,text,newTopic:newTopic===true,number,generation,reply,key:peer+'/'+mid};
  return transaction(inbox,()=>{
    check();
    const rows=inbox.prepare('SELECT data FROM events WHERE peer=? AND mid=?').all(channel,mid);
    const data=JSON.stringify(message);
    // The topic hint is not part of the platform message's identity.
    const canonical=raw=>({...JSON.parse(raw),newTopic:false});
    if (rows.some(x=>same(canonical(x.data),canonical(data))))
      return {state:'duplicate'};
    const conflict=rows.length>0;
    const seq=inbox.prepare('INSERT INTO events(peer,mid,data,received,collision,deferred) VALUES(?,?,?,?,?,?)')
      .run(channel,mid,data,Date.now(),Number(conflict),Number(opts.defer===true)).lastInsertRowid;
    inbox.prepare('INSERT OR REPLACE INTO cursor VALUES(?,?)').run(channel,seq);
    return {state:conflict?'conflict':'deposited',seq};
  });
}
export function intake(dir,routes) {
  const file=join(dir,'inbox'), pin=lstatSync(file);
  if (!pin.isFile()) throw Error('volume');
  const db=open(file), epoch=db.prepare('SELECT epoch FROM anchor').get().epoch;
  const check=()=>{
    const s=lstatSync(file);
    if (s.dev!==pin.dev||s.ino!==pin.ino||db.prepare('SELECT epoch FROM anchor').get().epoch!==epoch)
      throw Error('old host');
  };
  return {receive:(token,mid,text,opts={})=>deposit(db,routes,check,token,mid,text,opts),
    close:()=>db.close()};
}

export function controller(dir,routes,{fresh=false,draft=null,clock=Date.now}={}) {
  const path=name=>join(dir,name);
  // A deployment with more than one principal needs an explicit policy owner.
  // A single-principal fixture can infer it from the authenticated routes.
  const principals=[...routes.values()];
  const policyOwner=draft?.owner&&draft.thread?{owner:draft.owner,thread:draft.thread}:
    principals.every(r=>owned(r,principals[0]))?principals[0]:null;
  if (draft) draft=Object.freeze({...draft});
  if (!fresh && !lstatSync(dir).isDirectory()) throw Error('volume');
  const files=['inbox','tasks','versions'];
  if (fresh) { mkdirSync(dir,{mode:0o700}); mkdirSync(path('versions'),{mode:0o700}); }
  else for (const f of files) if (lstatSync(path(f)).isSymbolicLink()) throw Error('volume');
  const inbox=open(path('inbox')), db=open(path('tasks')), instance=uuid(), tickets=new Map();
  // A busy task DB must release the intake gate immediately.
  db.exec('PRAGMA busy_timeout=0');
  if (fresh) {
    inbox.exec('CREATE TABLE events(seq INTEGER PRIMARY KEY,peer,mid,data,received,collision,deferred,UNIQUE(peer,mid,data));'+
      'CREATE TABLE cursor(peer PRIMARY KEY,seq); CREATE TABLE anchor(epoch,seq,serial);'+
      "INSERT INTO anchor VALUES('',0,0)");
    db.exec('CREATE TABLE jobs(id PRIMARY KEY,data); CREATE TABLE log(seq PRIMARY KEY,response);'+
      "CREATE TABLE runtime(epoch,serial); INSERT INTO runtime VALUES('',0);"+
      'CREATE TABLE notices(nid PRIMARY KEY,task,version INTEGER,payload,delivery,attempt,ackAt,UNIQUE(task,version))');
  }
  const stamp=()=>files.map(f=>{const s=lstatSync(path(f)); return [s.dev,s.ino];});
  const identity=stamp();
  const current=()=>inbox.prepare('SELECT * FROM anchor').get();
  const check=()=>{
    if (!same(identity,stamp())||current().epoch!==instance) throw Error('old host');
  };
  const count=()=>db.prepare('SELECT count(*) n FROM log').get().n;
  const guard=()=>{
    if (!same(identity,stamp())) throw Error('volume');
    const a=current(), r=db.prepare('SELECT * FROM runtime').get();
    if (a.epoch!==r.epoch||a.serial>r.serial||a.seq>count()||
        count()>inbox.prepare('SELECT count(*) n FROM events').get().n) throw Error('snapshot mismatch');
  };
  const all=()=>db.prepare('SELECT data FROM jobs').all().map(x=>JSON.parse(x.data));
  const get=id=>JSON.parse(db.prepare('SELECT data FROM jobs WHERE id=?').get(id)?.data??'null');
  const save=t=>db.prepare('INSERT OR REPLACE INTO jobs VALUES(?,?)').run(t.id,JSON.stringify(t));
  const artifact=(t,n)=>path('versions/'+t.id+'-v'+n);
  const verify=t=>{
    try {
      const names=readdirSync(path('versions')).filter(x=>x.startsWith(t.id+'-'));
      return names.length===t.saved.length && t.saved.every(({version,sha})=>{
        const f=artifact(t,version);
        return lstatSync(f).isFile() && digest(readFileSync(f))===sha;
      });
    } catch { return false; }
  };

  // A projection of user-visible facts is versioned independently of grants,
  // revisions, proofs and transport attempts. Older receipts remain addressable.
  const unpack=row=>row&&({...JSON.parse(row.payload),notificationId:row.nid,
    version:row.version,delivery:row.delivery,attempt:row.attempt,ackAt:row.ackAt});
  const latest=id=>unpack(db.prepare('SELECT * FROM notices WHERE task=? ORDER BY version DESC LIMIT 1').get(id));
  function announce(t,remind=false) {
    const {rev,...facts}=receipt(t);
    const payload=JSON.stringify({...facts,owner:t.owner,thread:t.thread,peer:t.peer,kind:'control'});
    const old=db.prepare('SELECT * FROM notices WHERE task=? ORDER BY version DESC LIMIT 1').get(t.id);
    const changed=old?.payload!==payload;
    const now=clock();
    if (changed) {
      t.updated=now;
      t.remindAt=now+30000;
    } else if (remind) t.remindAt=now+120000;
    save(t);
    // Never retry a lost acknowledgement as a reminder.
    if (!changed&&(!remind||old.delivery!=='confirmed')) return;
    if (old) db.prepare("UPDATE notices SET delivery=CASE delivery WHEN 'queued' THEN 'superseded' "+
      "WHEN 'sending' THEN 'check' ELSE delivery END WHERE nid=?").run(old.nid);
    db.prepare("INSERT INTO notices VALUES(?,?,?,?,'queued',NULL,NULL)").run(uuid(),t.id,(old?.version??0)+1,payload);
  }
  function expire(t,now) {
    if (!t||t.stop||t.uncertain||t.conflict||t.pending||t.selection) return;
    const run=t.execution;
    if (run&&t.phase!=='proposed'&&(now<run.beat||now-run.beat>=1000)) {
      fence(t); t.phase='disconnected'; t.lost=true; announce(t);
    } else if (t.phase==='waiting-model'&&now>=t.due) {
      fence(t); t.phase='timeout'; announce(t);
    }
  }
  function checked(t) {
    expire(t,clock());
    if (t?.intent) announce(t); // An orphaned commit has no verified result yet.
    if (t&&!t.uncertain&&!t.intent&&!verify(t)) {
      fence(t); t.uncertain=true; announce(t);
    }
    return t;
  }
  function claim(id) {
    const t=checked(get(id)), item=latest(id);
    if (!t||!item||item.delivery!=='queued'||(t.phase==='reconcile'&&!t.stop&&!t.uncertain)) return null;
    const attempt=uuid();
    const won=db.prepare("UPDATE notices SET delivery='sending',attempt=? WHERE nid=? AND delivery='queued'")
      .run(attempt,item.notificationId).changes;
    return won?{...item,attempt,delivery:'sending'}:null;
  }

  // Consume every durable envelope before testing the final effect. A serial
  // witnesses state-only changes (e.g. claims) even without new input.
  const gate=(f,restart=false)=>transaction(inbox,()=>{
    guard();
    if (!restart) check();
    const result=transaction(db,()=>{
      const before=db.prepare('SELECT total_changes() n').get().n;
      if (restart) {
        db.prepare('UPDATE runtime SET epoch=?').run(instance);
        db.exec("UPDATE notices SET delivery='check' WHERE delivery='sending'");
        for (const t of all()) {
          fence(t);
          if (!verify(t)||t.intent) t.uncertain=true;
          if (!t.stop) t.phase='reconcile';
          if (t.uncertain) announce(t);
          else save(t); // Host lifecycle alone is not a new delivery.
        }
      }
      for (const e of inbox.prepare('SELECT * FROM events WHERE seq>? ORDER BY seq').all(count())) {
        const response=admit(JSON.parse(e.data),e.seq,e.collision,e.deferred);
        db.prepare('INSERT INTO log VALUES(?,?)').run(e.seq,JSON.stringify(response));
      }
      const value=f();
      if (before!==db.prepare('SELECT total_changes() n').get().n) db.exec('UPDATE runtime SET serial=serial+1');
      return value;
    });
    const serial=db.prepare('SELECT serial FROM runtime').get().serial;
    if (current().serial!==serial)
      inbox.prepare('UPDATE anchor SET epoch=?,seq=?,serial=?').run(instance,count(),serial);
    return result;
  });

  function focus(jobs) {
    return jobs.filter(t=>t.focusSeq).sort((a,b)=>b.focusSeq-a.focusSeq)[0];
  }
  function start(m,seq,op) {
    const t={owner:m.owner,thread:m.thread,peer:m.peer,id:uuid(),number:'T'+seq,
      generation:seq,reply:m.key,references:[],rev:0,request:m.text,subject:op.subject||'任务',
      phase:'waiting-model',due:clock()+60000,hold:true,instance,saved:[],proofs:[],pending:null,
      noSend:!!op.noSend,noWrite:false,edits:{},notes:[],previewed:[],change:0,focusSeq:seq};
    announce(t); return receipt(t);
  }
  function apply(t,op,seq,text) {
    // Selection is an execution hold. Later targeted instructions must
    // update the checkpoint that will survive clarification.
    if (t.selection) t.phase=t.selection.phase;
    const suspended=['paused','interrupted'].includes(t.phase)?t.phase:null;
    t.pending=null;
    // Parking a background task leaves the foreground context intact.
    if (!['stop','pause'].includes(op.kind)) t.focusSeq=seq;
    if (op.noSend) t.noSend=true;
    if (op.noWrite) t.noWrite=true;
    if (op.kind==='stop') {
      t.stop=true;
    } else if (op.kind==='revoke') {
      t.noWrite=true; t.noSend=true; t.phase='revoked';
    } else if (op.kind==='pause'||op.kind==='calculate') {
      if (!['paused','interrupted'].includes(t.phase)) t.returnTo=t.phase;
      t.phase=op.kind==='pause'?'paused':'interrupted';
    } else if (op.kind==='resume') {
      if (['paused','interrupted'].includes(t.phase)) t.phase=t.returnTo||'read-only';
      // Never restore a claimed permit. Only the scoped draft policy can
      // authorize a new proposal against the verified checkpoint.
      if (t.phase==='approved') t.phase=t.saved.length?'saved':'waiting-model';
    } else if (op.kind==='correct'&&op.edit) {
      if (!same(t.edits,{...t.edits,...op.edit})) t.change++;
      Object.assign(t.edits,op.edit);
      t.phase=t.noWrite?'read-only':'revising';
    } else if (op.kind==='add') {
      t.notes.push(text); t.change++; t.phase='supplemented';
    } else if (op.kind==='restrict') {
      if (op.noWrite) t.phase='read-only';
      else if (t.phase==='approved') t.phase=t.saved.length?'saved':'waiting-model';
    } else {
      t.phase=['correct','unknown','create','clarify'].includes(op.kind)&&!op.noWrite?'clarify':'read-only';
      if (t.phase==='read-only') t.noWrite=true;
    }
    if (suspended&&!t.stop&&op.kind!=='resume'&&t.phase!==suspended) {
      if (!['paused','interrupted'].includes(t.phase)) t.returnTo=t.phase;
      t.phase=suspended;
    }
    if (t.selection) {
      t.selection.phase=t.phase;
      t.phase='select';
    }
    announce(t);
    return receipt(t);
  }
  function admit(m,seq,collision,deferred) {
    const {number,generation,reply,text}=m;
    const related=all().filter(t=>owned(t,m));
    if (collision) {
      // Neither payload is trusted to choose the victim of a collision.
      for (const t of related) if (!t.stop) { fence(t); t.conflict=true; announce(t); }
      return {state:'conflict',answer:'同一条消息出现不同内容，请核对。'};
    }
    const op=interpret(text);
    const bound=number!=null||reply!=null||generation!=null;
    // A reply can refer to the original request, a later bound input or a
    // versioned receipt. Never resolve a stale explicit reply by recency.
    const replyTask=reply==null?null:db.prepare('SELECT task FROM notices WHERE nid=?').get(reply)?.task;
    const matches=related.filter(t=>(number==null||number===t.number)&&
      (reply==null||reply===t.reply||replyTask===t.id||t.references.includes(reply))&&
      (generation==null||generation===t.generation));
    const unbound={state:'unbound',answer:'没有找到对应的任务，请说一下要处理的内容。'};
    if (bound&&!matches.length) return unbound;
    if (op.kind==='chat') return {state:'chat',answer:'我在。'};
    const active=matches.filter(t=>!t.stop);
    const recent=focus(matches);
    if (op.kind==='limits') {
      const items=[];
      for (const part of op.parts) {
        const jobs=active.filter(t=>t.subject===part.subject);
        for (const t of jobs) {
          checked(t);
          if (t.pending) apply(t,t.pending.op,t.pending.seq,t.pending.text);
          fence(t);
          if (jobs.length>1) {
            t.selection??={phase:t.phase,op:part,seq,text,group:part.subject};
            t.phase='select'; announce(t); items.push(receipt(t));
          } else items.push(apply(t,part,seq,text));
        }
      }
      if (!items.length) return unbound;
      const complete=items.length===op.parts.length&&items.every(x=>x.state!=='select');
      return {state:complete?'restricted':'select',items,
        answer:items.map(x=>get(x.id).subject+'，'+x.answer).join('\n')+
          (complete?'':'请确认未能唯一匹配的委托。')};
    }
    // Explicit references take precedence. A bare control never uses a
    // transport's "new topic" guess as permission to ignore existing work.
    const named=op.subject&&op.subject!=='草稿';
    const candidates=op.subjects?matches.filter(t=>op.subjects.includes(t.subject)):
      named?matches.filter(t=>t.subject===op.subject):matches;
    const live=candidates.filter(t=>!t.stop);
    if (!bound&&((op.kind==='create'&&(op.again||!live.length))||
        (m.newTopic&&op.kind==='unknown'&&(!active.length||/^[a-z -]+$/iu.test(text))))) {
      return start(m,seq,op);
    }
    let targets=bound?matches:live.length?live:candidates;
    if (!bound&&!named&&op.kind==='resume') {
      const interrupted=active.filter(t=>t.phase==='interrupted');
      if (recent?.stop) targets=[recent];
      else if (interrupted.length===1&&recent?.id===interrupted[0].id) targets=interrupted;
    }
    if (!bound&&op.kind==='calculate') targets=recent&&!recent.stop?[recent]:[];
    if (op.kind==='query') {
      const items=targets.map(t=>{
        const item=receipt(checked(t));
        const at=t.execution?.beat??t.updated;
        return {...item,updated:at,answer:item.answer+'最近证据时间为 '+new Date(at).toLocaleString('zh-CN',{hour12:false})+'。'};
      });
      return {state:'query',id:items.length===1?items[0].id:undefined,items,
        answer:items.map((x,i)=>targets.length===1?x.answer:targets[i].subject+'，'+x.answer).join('\n')||'当前没有对应的任务。'};
    }
    if (op.kind==='calculate') {
      const t=checked(targets[0]);
      if (t&&!t.stop) { fence(t); apply(t,op,seq,text); }
      return {state:'answer',id:t?.id,value:op.value,answer:String(op.value)+'。'+
        (t&&!t.stop?t.subject+receipt(t).answer:'')};
    }
    if (!targets.length) return unbound;
    if (named&&bound&&targets.some(t=>t.subject!==op.subject)&&!targets.every(t=>t.stop)) {
      return {...unbound,answer:'回复的委托和正文说的任务不同，请确认是哪一份。'};
    }
    if (targets.length>1) {
      const names=[...new Set(targets.map(t=>t.subject))];
      for (const t of targets) if (!t.stop) {
        if (t.pending) apply(t,t.pending.op,t.pending.seq,t.pending.text);
        fence(t);
        if (!t.selection) t.selection={phase:t.phase,op,seq,text};
        t.phase='select'; announce(t);
      }
      return {state:'select',numbers:targets.map(t=>t.number),answer:names.length>1?
        '你指的是'+names.join('还是')+'？':'你指的是哪一份？可以回复那条委托。'};
    }
    const t=checked(targets[0]);
    if (t.stop) return op.kind==='resume'?{...receipt(t),state:'closed',
      answer:'这项工作已收到终止指令。要重新委托一份'+t.subject+'吗？'}:receipt(t);
    t.references.push(m.key);
    if (t.selection&&(op.kind==='choose'||(!bound&&named&&
        same({...op,subject:null},{...t.selection.op,subject:null})))) {
      const choice=t.selection;
      for (const other of related) if (other.id!==t.id&&other.selection?.seq===choice.seq&&
          other.selection.group===choice.group&&!other.stop) {
        other.phase=other.selection.phase; delete other.selection; announce(other);
      }
      t.phase=choice.phase; delete t.selection;
      return apply(t,op.kind==='choose'?choice.op:op,seq,choice.text);
    }
    if (op.kind==='choose') return receipt(t);
    if (op.kind==='stop') delete t.selection;
    if (t.pending) apply(t,t.pending.op,t.pending.seq,t.pending.text);
    // No rights are expanded by classification. Revisions invalidate stale
    // writes before a deferred adapter has a chance to respond.
    fence(t);
    if (deferred&&!t.selection&&op.kind!=='stop') {
      t.pending={seq,text,op}; announce(t); return receipt(t);
    }
    return apply(t,op,seq,text);
  }
  function classify(id,seq) {
    return gate(()=>{
      const t=get(id);
      if (!t) return {state:'unbound'};
      if (t.pending&&t.pending.seq===seq&&!t.stop) return apply(t,t.pending.op,seq,t.pending.text);
      return receipt(t);
    });
  }
  function receive(token,mid,text,opts={}) {
    const depositResult=deposit(inbox,routes,check,token,mid,text,opts);
    if (!depositResult.seq) return depositResult;
    const {seq}=depositResult, depositedAt=Date.now();
    try {
      const response=gate(()=>JSON.parse(db.prepare('SELECT response FROM log WHERE seq=?').get(seq).response));
      return {...response,seq,depositedAt,answeredAt:Date.now()};
    } catch(e) { if(e.errcode===5) return depositResult; throw e; }
  }
  const valid=(t,g)=>g&&!t.lost&&!t.stop&&!t.uncertain&&!t.pending&&!t.conflict&&g.rev===t.rev&&
    g.generation===t.generation&&g.version===t.saved.length+1&&g.expires>clock()&&
    g.instance===instance&&t.instance===instance&&!t.hold&&(!g.draft||!t.noWrite);
  function reserve(t,body) {
    const g=t?.grant;
    if (!t||!valid(t,g)||g.body!==body||g.claimed||t.intent) return null;
    const ticket=uuid(); g.claimed=true; save(t); tickets.set(ticket,{id:t.id,g}); return ticket;
  }
  function reserveDraft(id,rev,body,source) {
    const t=checked(get(id));
    if (!draft||!owned(t,policyOwner)||t.lost||t.subject!=='周报'||t.noWrite||t.rev!==rev||t.instance!==instance||
        t.grant||t.intent||t.pending||t.stop||t.conflict||t.uncertain||t.notes.length||t.selection||
        !['waiting-model','revising'].includes(t.phase)||typeof source!=='string'||
        digest(source)!==draft.sha||typeof body!=='string'||body.length>4096||
        !Number.isSafeInteger(draft.expires)||draft.expires<=clock()) return null;
    const lines=source.split('\n');
    for (const [key,value] of Object.entries(t.edits)) {
      const i=Number(key)-1;
      if (!lines[i]?.startsWith(key+'. ')) return null;
      lines[i]=key+'. '+value;
    }
    if (body!=='周报\n'+lines.join('\n')||t.saved.at(-1)?.sha===digest(body)) return null;
    t.grant={generation:t.generation,version:t.saved.length+1,instance,body,rev,expires:draft.expires,draft:true};
    t.hold=false;
    return reserve(t,body);
  }
  try { gate(()=>{},true); }
  catch (error) { db.close(); inbox.close(); throw error; }
  return {receive,classify,
    inspect:id=>gate(()=>{
      const t=checked(get(id));
      return t&&{...t,state:state(t),focus:focus(all().filter(x=>owned(x,t)))?.id===id,
        next:nextStep(t,state(t)),outbox:latest(id)};
    }),
    reconcile:(token,id,rev)=>gate(()=>{
      const r=routes.get(token), t=checked(get(id));
      if (!owned(t,r)||t.rev!==rev||t.stop||t.uncertain||t.intent||t.pending||t.conflict||t.lost) return false;
      fence(t); t.instance=instance; t.phase='read-only'; announce(t); return true;
    }),
    recover:()=>{
      const pending=gate(()=>all().filter(t=>t.pending).map(t=>[t.id,t.pending.seq]));
      return pending.map(([id,seq])=>classify(id,seq));
    },
    // Only the trusted host observes execution. A user query or notification
    // cannot renew this liveness signal or create a write grant.
    progress:(id,scope,step,sha)=>gate(()=>{
      const t=checked(get(id)), now=clock();
      if (!t||t.lost||t.instance!==instance||scope.instance!==instance||scope.rev!==t.rev||
          scope.generation!==t.generation||t.stop||t.conflict||t.pending||t.uncertain||
          t.selection||t.grant||t.intent) return false;
      if (step==='connected'&&['waiting-model','revising'].includes(t.phase))
        t.execution={from:t.phase,beat:now};
      else if (!t.execution) return false;
      else if (step==='heartbeat'&&['connected','working'].includes(t.phase)) {
        t.execution.beat=now; save(t); return true;
      } else if (step==='proposed'&&t.phase==='working'&&typeof sha==='string'&&/^[a-f0-9]{64}$/u.test(sha))
        t.execution.sha=sha;
      else if (step!=='working'||t.phase!=='connected') return false;
      t.execution.beat=now; t.phase=step; announce(t); return true;
    }),
    tick:(now=clock())=>gate(()=>{
      for (const t of all()) {
        expire(t,now);
        if (['waiting-model','connected','working'].includes(state(t))&&now>=t.remindAt)
          announce(checked(t),true);
      }
    }),
    confirm:(token,id,scope)=>gate(()=>{
      const t=checked(get(id)), r=routes.get(token);
      if (!owned(t,r)||t.stop||t.pending||t.uncertain||t.intent||t.conflict||t.selection||
          t.lost||['connected','working','disconnected','timeout','clarify'].includes(t.phase)||
          ((t.noWrite||['paused','interrupted'].includes(t.phase))&&scope.override!==t.phase)||
          (t.phase==='proposed'&&(t.noWrite||typeof scope.body!=='string'||digest(scope.body)!==t.execution.sha))||
          t.instance!==instance||scope.rev!==t.rev||scope.generation!==t.generation||
          scope.version!==t.saved.length+1||!Number.isSafeInteger(scope.expires)||
          scope.expires<=clock()||scope.expires>clock()+60000||
          typeof scope.body!=='string'||!scope.body||scope.body.length>4096) return false;
      fence(t); t.hold=false; t.phase='approved';
      t.grant={body:scope.body,version:scope.version,generation:t.generation,
        expires:scope.expires,instance,rev:t.rev}; save(t); return true;
    }),
    reserve:(id,body)=>gate(()=>reserve(checked(get(id)),body)),
    reserveDraft:(...args)=>gate(()=>reserveDraft(...args)),
    // Synthetic owner preview only. There is no transport, network callback
    // or automatic approval. The version journal is the entire simulated sink.
    simulatePreview:(token,id,scope)=>gate(()=>{
      const t=checked(get(id)), r=routes.get(token), latest=t?.saved.at(-1);
      if (!owned(t,r)||t.lost||!latest||state(t)!=='saved'||t.selection||t.noSend||t.instance!==instance||
          scope.peer!==r.peer||scope.generation!==t.generation||scope.rev!==t.rev||
          scope.version!==latest.version||scope.sha!==latest.sha||t.previewed.includes(scope.version)||
          !Number.isSafeInteger(scope.expires)||scope.expires<=clock()||scope.expires>clock()+60000)
        return false;
      t.previewed.push(scope.version); announce(t); return true;
    }),
    publish(ticket,body,beforeCommit=()=>{},afterLink=()=>{}) {
      const claim=tickets.get(ticket); tickets.delete(ticket);
      if (!claim||claim.g.body!==body) return false;
      const {id,g}=claim, temp=path(uuid());
      const allowed=t=>valid(t,g)&&same(t.grant,g);
      create(temp,body);
      try {
        beforeCommit();
        if (!gate(()=>{
          const t=checked(get(id));
          if (!allowed(t)||t.intent) return false;
          t.intent={version:g.version,sha:digest(body)}; save(t); return true;
        })) return false;
        return gate(()=>{
          const t=get(id);
          if (!allowed(t)||!verify(t)) {
            t.intent=null; checked(t); announce(t); return false;
          }
          const dest=artifact(t,g.version);
          linkSync(temp,dest);
          afterLink();
          if (readFileSync(dest,'utf8')!==body) throw Error('readback');
          t.saved.push(t.intent); t.intent=null; fence(t); t.phase='saved'; announce(t); return true;
        });
      } finally { unlinkSync(temp); }
    },
    evidence(id,proof) {
      return gate(()=>{
        const t=checked(get(id));
        if (!t?.stop||proof?.source!=='observer'||proof.instance!==t.instance||
            proof.generation!==t.generation||(proof.id!=null&&proof.id!==id)) return 'foreign';
        const prior=t.proofs.find(p=>p.seq===proof.seq);
        if (t.proofs.some(p=>same(p,proof))) return state(t);
        t.proofs.push(proof);
        if (prior||!Number.isSafeInteger(proof.seq)||proof.seq<1) t.conflict=true;
        else if (!t.last||proof.seq>t.last.seq) {
          const ok=proof.terminal===true&&proof.empty===true&&same(proof.files,t.saved)&&verify(t);
          if ((t.done&&!ok)||!same(proof.files,t.saved)) t.conflict=true;
          t.done=ok; t.last=proof;
        }
        if (t.intent) t.uncertain=true;
        announce(t); return state(t);
      });
    },
    notifications:id=>gate(()=>db.prepare('SELECT * FROM notices WHERE task=? ORDER BY version').all(id).map(unpack)),
    claim:id=>gate(()=>claim(id)),
    sending:id=>gate(()=>!!claim(id)),
    ack:(nid,attempt,peer)=>gate(()=>{
      const n=unpack(db.prepare('SELECT * FROM notices WHERE nid=?').get(nid));
      if (!n||!attempt||n.attempt!==attempt||n.peer!==peer||!['sending','check','confirmed'].includes(n.delivery))
        return false;
      db.prepare("UPDATE notices SET delivery='confirmed',ackAt=coalesce(ackAt,?) WHERE nid=?").run(clock(),nid); return true;
    }),
    close(){ tickets.clear(); db.close(); inbox.close(); }};
}
