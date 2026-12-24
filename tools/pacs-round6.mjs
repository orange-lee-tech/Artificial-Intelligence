// Isolated synthetic fixtures only. No OpenClaw, channel or executor bindings.
// The trusted harness supplies verified events and a fresh private lab path.
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { TaskControls } from './pacs-round5-isolated.mjs';

const id = x => typeof x === 'string' && x.trim().length > 0;
const valid = e => [e.actor,e.session,e.task,e.version,e.turn].every(id);
const key = e => JSON.stringify([e.actor,e.task]);
const unknown = () => ({state:'unknown'});

// Detect accidental partial edits. This is not authentication.
function pack(data) {
  const body = JSON.stringify(data);
  return JSON.stringify({body, digest:createHash('sha256').update(body).digest('hex')});
}
function unpack(row) {
  const {body,digest} = JSON.parse(row.body);
  if (createHash('sha256').update(body).digest('hex') !== digest)
    throw new Error('Checkpoint mismatch');
  return JSON.parse(body);
}

// One current generation per owner/task. Keep older generations for audit.
// A reservation is consumed before dispatch. It proves neither dispatch nor success.
export class LabLedger {
  #db;
  #native;
  constructor(path, nativeAbort) {
    if (!id(path) || typeof nativeAbort !== 'function') throw new TypeError('Invalid lab');
    this.#native = nativeAbort;
    this.#db = new DatabaseSync(path);
    this.#db.exec(`PRAGMA busy_timeout=3000; PRAGMA synchronous=FULL;
      CREATE TABLE IF NOT EXISTS generations (
        task TEXT, version TEXT, current INTEGER, body TEXT NOT NULL,
        PRIMARY KEY(task,version));
      CREATE UNIQUE INDEX IF NOT EXISTS one_live ON generations(task) WHERE current=1;`);
  }
  close() { this.#db.close(); }

  #transaction(fn) {
    const db = this.#db;
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn(db);
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // Administrative fixture provisioning only. Never create a task on an ordinary message.
  provision(s, budget, restart) {
    if (!valid(s) || s.complete !== true || s.status !== 'running' || s.rev !== 0 ||
        s.journal !== undefined || !id(s.evidence) || !Number.isSafeInteger(budget) ||
        budget < 1 || !Array.isArray(s.activeIds) || s.activeIds.length !== 1 ||
        s.activeIds[0] !== s.task || !Array.isArray(s.children) || !s.children.every(id) ||
        new Set([s.task,...s.children]).size !== s.children.length+1) return unknown();
    return this.#transaction(db => {
      const prior = db.prepare('SELECT body FROM generations WHERE task=? AND current=1').get(key(s));
      if (prior) {
        const old = unpack(prior).snapshot;
        if (old.status !== 'cancelled' || old.journal?.pending !== null ||
            restart?.kind !== 'human-restart' || restart.ownerVerified !== true ||
            !id(restart.evidence) || restart.actor !== s.actor || restart.task !== s.task ||
            restart.from !== old.version || restart.to !== s.version ||
            s.version === old.version || restart.rev !== old.rev) return {state:'deny'};
        db.prepare('UPDATE generations SET current=0 WHERE task=? AND current=1').run(key(s));
      } else if (restart) return unknown();
      const body = {snapshot:s, budget, reservations:[]};
      db.prepare('INSERT INTO generations VALUES(?,?,1,?)').run(key(s),s.version,pack(body));
      return {state:'ready'};
    });
  }

  #update(e, fn) {
    if (e.ownerVerified !== true || !valid(e)) return {state:'deny'};
    return this.#transaction(db => {
      const row = db.prepare('SELECT body FROM generations WHERE task=? AND version=? AND current=1')
        .get(key(e),e.version);
      if (!row) return unknown();
      const data = unpack(row);
      const s = data.snapshot;
      if (key(s) !== key(e) || s.version !== e.version || s.session !== e.session ||
          !Number.isSafeInteger(data.budget) || data.budget < 1 ||
          !Array.isArray(data.reservations) || !data.reservations.every(id) ||
          (s.rev > 0 && !s.journal?.events?.length)) return unknown();
      const writer = new TaskControls(s,this.#native);
      const result = fn(writer,data);
      data.snapshot = writer.snapshot;
      db.prepare('UPDATE generations SET body=? WHERE task=? AND version=? AND current=1')
        .run(pack(data),key(e),e.version);
      return result;
    });
  }

  control(e) {
    // Control events are authenticated against the original task turn.
    return this.#update(e, writer => writer.receive(e));
  }

  reserve(e) {
    return this.#update(e, (writer,data) => {
      const s = writer.snapshot;
      if (!id(e.event) || !id(e.evidence) || e.complete !== true ||
          s.complete !== true || !id(s.evidence) || e.rev !== s.rev) return unknown();
      if (s.journal?.pending || s.status !== 'running') return {state:'blocked'};
      if (data.reservations.includes(e.event)) return {state:'duplicate'};
      if (data.reservations.length >= data.budget) return {state:'budget-stop'};
      data.reservations.push(e.event);
      return {state:'reserved',used:data.reservations.length};
    });
  }
}
