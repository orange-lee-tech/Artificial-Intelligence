// Synthetic, single-owner lab. The trusted adapter and verifier retain these
// methods. Only read + publish (with a private reservation) reach DSH tools.
import {DatabaseSync} from 'node:sqlite';
import {randomUUID as uuid,createHash} from 'node:crypto';
import {openSync,closeSync,writeFileSync,readFileSync,fsyncSync,linkSync,
        unlinkSync,lstatSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual as same} from 'node:util';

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
function fence(t) { t.rev++; t.grant=null; t.hold=true; }
function state(t) {
  if (t.conflict || t.uncertain || t.intent) return 'review';
  if (t.stop) return !t.done?'stopping':t.saved.length?'stopped-with-effects':'stopped-no-effect';
  return t.pending?'classifying':t.phase;
}
function receipt(t) {
  return {id:t.id,number:t.number,generation:t.generation,rev:t.rev,state:state(t),
    saved:t.saved,unresolved:!!(t.conflict||t.uncertain||t.intent||t.pending||(t.stop&&!t.done))};
}

export function controller(dir,routes,{fresh=false}={}) {
  const path=name=>join(dir,name);
  if (!fresh && !lstatSync(dir).isDirectory()) throw Error('volume');
  const files=['inbox','tasks','versions'];
  if (fresh) { mkdirSync(dir,{mode:0o700}); mkdirSync(path('versions')); }
  else for (const f of files) if (lstatSync(path(f)).isSymbolicLink()) throw Error('volume');
  const open=name=>{
    const db=new DatabaseSync(path(name));
    db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=50');
    return db;
  };
  const inbox=open('inbox'), db=open('tasks'), instance=uuid(), tickets=new Map();
  if (fresh) {
    inbox.exec(`CREATE TABLE events(seq INTEGER PRIMARY KEY,peer,mid,data,received,UNIQUE(peer,mid));
      CREATE TABLE cursor(peer PRIMARY KEY,seq); CREATE TABLE anchor(epoch,seq);
      INSERT INTO anchor VALUES('',0)`);
    db.exec(`CREATE TABLE jobs(id PRIMARY KEY,data); CREATE TABLE log(seq PRIMARY KEY,response);
      CREATE TABLE runtime(epoch); INSERT INTO runtime VALUES('')`);
  }
  const stamp=()=>files.map(f=>{const s=lstatSync(path(f)); return [s.dev,s.ino];});
  const identity=stamp();
  const guard=()=>{
    if (!same(identity,stamp())) throw Error('volume');
    const a=inbox.prepare('SELECT * FROM anchor').get();
    if (a.epoch!==db.prepare('SELECT epoch FROM runtime').get().epoch ||
        a.seq>db.prepare('SELECT count(*) n FROM log').get().n ||
        db.prepare('SELECT count(*) n FROM log').get().n>inbox.prepare('SELECT count(*) n FROM events').get().n)
      throw Error('snapshot mismatch');
  };
  const all=()=>db.prepare('SELECT data FROM jobs').all().map(x=>JSON.parse(x.data));
  const get=id=>JSON.parse(db.prepare('SELECT data FROM jobs WHERE id=?').get(id)?.data??'null');
  const save=t=>{
    t.outbox={...receipt(t),delivery:t.outbox?.delivery==='check'?'check':'queued'};
    db.prepare('INSERT OR REPLACE INTO jobs VALUES(?,?)').run(t.id,JSON.stringify(t));
  };
  const artifact=(t,n)=>path('versions/'+t.id+'-v'+n);
  const verify=t=>{
    const names=readdirSync(path('versions')).filter(x=>x.startsWith(t.id+'-'));
    return names.length===t.saved.length && t.saved.every(({version,sha})=>{
      const f=artifact(t,version);
      return lstatSync(f).isFile() && digest(readFileSync(f))===sha;
    });
  };
  // All effects and inbox deposits serialize here. An undrained deposit
  // interlocks publication even if the task writer has been unavailable.
  const gate=(f,restart=false)=>transaction(inbox,()=>{
    guard();
    if (!restart && inbox.prepare('SELECT epoch FROM anchor').get().epoch!==instance) throw Error('old host');
    const result=transaction(db,()=>{
      if (restart) {
        db.prepare('UPDATE runtime SET epoch=?').run(instance);
        for (const t of all()) {
          fence(t);
          if (!verify(t)||t.intent) t.uncertain=true;
          if (!t.stop) t.phase='reconcile';
          if (t.outbox.delivery==='sending') t.outbox.delivery='check';
          save(t);
        }
      }
      const seq=db.prepare('SELECT count(*) n FROM log').get().n;
      for (const e of inbox.prepare('SELECT * FROM events WHERE seq>? ORDER BY seq').all(seq)) {
        const response=admit(JSON.parse(e.data),e.seq);
        db.prepare('INSERT INTO log VALUES(?,?)').run(e.seq,JSON.stringify(response));
      }
      return f();
    });
    inbox.prepare('UPDATE anchor SET epoch=?,seq=?').run(instance,db.prepare('SELECT count(*) n FROM log').get().n);
    return result;
  });
  function admit(m,seq) {
    const {owner,thread,text,number,generation,reply}=m;
    const related=all().filter(t=>t.owner===owner&&t.thread===thread);
    if (m.newTopic) {
      const t={owner,thread,id:uuid(),number:'T'+seq,generation:seq,reply:m.key,rev:0,request:text,
        phase:'waiting-model',due:Date.now()+60000,hold:true,instance,saved:[],proofs:[],pending:null};
      save(t); return receipt(t);
    }
    const matches=related.filter(t=>(number==null||number===t.number) &&
      (reply==null||reply===t.reply)&&(generation==null||generation===t.generation));
    const active=matches.filter(t=>!t.stop);
    // Never infer an active sibling from an explicit stale binding.
    const targets=number!=null||reply!=null||generation!=null?matches:active.length?active:matches;
    if (!targets.length) return {state:'unbound'};
    if (text==='/status') return {state:'query',items:targets.map(receipt)};
    for (const t of targets) {
      if (t.stop) continue;
      fence(t);
      t.pending=targets.length===1?{seq,text}:null;
      if (targets.length>1) t.phase='select';
      if (targets.length===1 && ['/stop','停止','终止'].includes(text)) {
        t.stop=true; t.pending=null;
      }
      save(t);
    }
    return targets.length===1?receipt(targets[0]):{state:'select',numbers:targets.map(t=>t.number)};
  }
  function classify(id,seq) {
    return gate(()=>{
      const t=get(id);
      if (t.pending?.seq===seq) {
        const {text}=t.pending;
        t.phase=['先停一下','暂停','/pause'].includes(text)?'paused':
          ['/reject','/revoke'].includes(text)?'revoked':'read-only';
        t.pending=null; save(t);
      }
      return receipt(t);
    });
  }
  function receive(token,mid,text,{newTopic=false,number,generation,reply,kind='direct',defer=false}={}) {
    const route=routes.get(token);
    if (!route || kind!=='direct' || !mid || typeof text!=='string'|| !text.trim()||text.length>4096)
      return {state:'denied'};
    const {owner,thread,peer}=route;
    const data=JSON.stringify({owner,thread,text,newTopic,number,generation,reply,key:peer+'/'+mid});
    const received=Date.now();
    const seq=transaction(inbox,()=>{
      if (!same(identity,stamp()) ||
          inbox.prepare('SELECT epoch FROM anchor').get().epoch!==instance) throw Error('old host');
      const old=inbox.prepare('SELECT * FROM events WHERE peer=? AND mid=?').get(peer,mid);
      if (old) return old.data===data?0:-1;
      const n=inbox.prepare('INSERT INTO events(peer,mid,data,received) VALUES(?,?,?,?)')
        .run(peer,mid,data,received).lastInsertRowid;
      inbox.prepare('INSERT OR REPLACE INTO cursor VALUES(?,?)').run(peer,n);
      return n;
    });
    if (seq<=0) return {state:seq?'conflict':'duplicate'};
    try {
      const r=gate(()=>JSON.parse(db.prepare('SELECT response FROM log WHERE seq=?').get(seq).response));
      return {...(r.state==='classifying'&&!defer?classify(r.id,seq):r),seq};
    } catch(e) { if(e.errcode===5) return {state:'deposited',seq}; throw e; }
  }
  const valid=(t,g)=>g&& !t.stop&&!t.uncertain&&!t.pending&&!t.conflict&&g.rev===t.rev&&
    g.generation===t.generation && g.version===t.saved.length+1 && g.expires>Date.now() &&
    g.instance===instance && t.instance===instance && !t.hold;
  try { gate(()=>{},true); }
  catch (error) { db.close(); inbox.close(); throw error; }
  return {receive,classify,inspect:id=>gate(()=>get(id)),
    reconcile:(token,id,rev)=>gate(()=>{
      const r=routes.get(token), t=get(id);
      if (!r||!t||r.owner!==t.owner||r.thread!==t.thread||t.rev!==rev||t.stop||t.uncertain||
          t.intent||t.pending||t.conflict||!verify(t)) return false;
      fence(t); t.instance=instance; t.phase='read-only'; save(t); return true;
    }),
    recover:()=>{
      const pending=gate(()=>all().filter(t=>t.pending).map(t=>[t.id,t.pending.seq]));
      return pending.map(([id,seq])=>classify(id,seq));
    },
    tick:(now=Date.now())=>gate(()=>{
      for (const t of all()) if (!t.stop&&t.phase==='waiting-model'&&t.due<=now) {
        fence(t); t.phase='timeout'; save(t);
      }
    }),
    // An authenticated confirmation references the exact displayed revision.
    confirm:(token,id,scope)=>gate(()=>{
      const t=get(id), r=routes.get(token);
      if (!r||!t||t.owner!==r.owner||t.thread!==r.thread||t.stop||t.pending||t.uncertain||t.intent||
          t.instance!==instance||scope.rev!==t.rev||scope.generation!==t.generation||
          scope.version!==t.saved.length+1||!Number.isSafeInteger(scope.expires)||
          scope.expires<=Date.now()||scope.expires>Date.now()+60000||
          typeof scope.body!=='string'||!scope.body||scope.body.length>4096) return false;
      fence(t); t.hold=false; t.phase='approved';
      t.grant={...scope,instance,rev:t.rev}; save(t); return true;
    }),
    reserve:(id,body)=>gate(()=>{
      const t=get(id), g=t?.grant;
      if (!valid(t,g)||g.body!==body||g.claimed) return null;
      const ticket=uuid(); g.claimed=true; save(t); tickets.set(ticket,{id,g}); return ticket;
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
          const t=get(id);
          if (!allowed(t)||t.intent||!verify(t)) return false;
          t.intent={version:g.version,sha:digest(body)}; save(t); return true;
        })) return false;
        return gate(()=>{
          const t=get(id);
          if (!allowed(t)) { t.intent=null; save(t); return false; }
          const dest=artifact(t,g.version);
          linkSync(temp,dest);
          afterLink();
          if (readFileSync(dest,'utf8')!==body) throw Error('readback');
          t.saved.push(t.intent); t.intent=null; fence(t); t.phase='saved'; save(t); return true;
        });
      } finally { unlinkSync(temp); }
    },
    evidence(id,proof) {
      return gate(()=>{
        const t=get(id);
        if (!t.stop||proof.source!=='observer'||proof.instance!==t.instance||
            proof.generation!==t.generation) return 'foreign';
        const last=t.last;
        t.proofs.push(proof);
        if (!Number.isSafeInteger(proof.seq)||proof.seq<1) t.conflict=true;
        else if (!last||proof.seq>=last.seq) {
          if (last?.seq===proof.seq&&!same(last,proof)) t.conflict=true;
          const ok=proof.terminal===true&&proof.empty===true&&same(proof.files,t.saved)&&verify(t);
          if ((t.done&&!ok)||!same(proof.files,t.saved)) t.conflict=true;
          t.done=ok; t.last=proof;
        }
        if (t.intent) t.uncertain=true;
        save(t); return state(t);
      });
    },
    sending:id=>gate(()=>{const t=get(id);
      if (t.outbox.delivery!=='queued') return false;
      t.outbox.delivery='sending';
      db.prepare('UPDATE jobs SET data=? WHERE id=?').run(JSON.stringify(t),id); return true;}),
    close(){ tickets.clear(); db.close(); inbox.close(); }};
}
