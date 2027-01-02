// Issue #7. Observe the final, simulated effect on a real saved version.
// The transport supplies only a route token, message key and plain text.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {controller,digest} from './pacs-round10.mjs';

const source='1. 初稿\n2. 待审', draft='周报\n'+source;
function setup(t,request='请整理一份周报。') {
  const dir=mkdtempSync(join(tmpdir(),'pacs-language-')), base=join(dir,'store');
  const owner={}, lab=controller(base,new Map([[owner,{owner:'owner',thread:'work',peer:'local'}]]),
    {fresh:true,draft:{sha:digest(source),expires:Date.now()+60000}});
  t.after(()=>{lab.close(); rmSync(dir,{recursive:true});});
  let mid=0;
  const send=(text,options)=>lab.receive(owner,String(++mid),text,options);
  const {id,generation}=send(request);
  const get=()=>lab.inspect(id);
  const files=()=>readdirSync(join(base,'versions')).sort().map(f=>readFileSync(join(base,'versions',f),'utf8'));
  const reserve=body=>lab.reserveDraft(id,get().rev,body,source);
  const preview=(expires=Date.now()+30000)=>lab.simulatePreview(owner,id,
    {peer:'local',generation,rev:get().rev,...get().saved.at(-1),expires});
  assert.ok(lab.confirm(owner,id,{generation,rev:get().rev,body:draft,version:1,expires:Date.now()+30000}));
  assert.ok(lab.publish(lab.reserve(id,draft),draft));
  assert.deepEqual(files(),[draft]);
  return {lab,send,get,files,reserve,preview};
}

for (const text of ['先别发，内容可以接着整理。','先别把周报发给我，继续写。','继续写周报，等我点头再发。']) {
  test('withhold delivery independently of editing: '+text,t=>{
    const {send,get,preview,files}=setup(t);
    send(text);
    assert.equal(preview(),false);
    assert.equal(get().noSend,true);
    assert.equal(get().noWrite,false);
    assert.equal(get().phase,'saved');
    assert.deepEqual(files(),[draft]);
  });
}

test('reversing a pause does not terminate the job or restore sending',t=>{
  const {send,get,preview}=setup(t);
  send('先别发。');
  assert.equal(send('暂停。').state,'paused');
  assert.equal(send('取消暂停，继续写。').state,'saved');
  assert.ok(!get().stop&&get().noSend);
  assert.equal(preview(),false);
});

test('both changes are required in the same version',t=>{
  const {lab,send,get,reserve,files}=setup(t);
  send('第二项改成待核对，第一项改成已完成。');
  assert.deepEqual(get().edits,{1:'已完成',2:'待核对'});
  const partial=draft.replace('待审','待核对'), whole=partial.replace('初稿','已完成');
  assert.equal(reserve(partial),null);
  assert.ok(lab.publish(reserve(whole),whole));
  assert.deepEqual(files(),[draft,whole]);
});

test('a drafting request can include a delivery restriction without a topic hint',t=>{
  for (const text of ['整理周报，先别发。','请从项目简报找出本周变化、待核实事项和来源行，起草周报，先别发。']) {
    const {get,preview}=setup(t,text);
    assert.equal(get().subject,'周报');
    assert.equal(get().noSend,true);
    assert.equal(preview(),false);
  }
});

test('a split delivery condition does not reactivate another paused task',t=>{
  const {send,get,lab,preview}=setup(t);
  send('暂停周报。');
  const m=send('另起草一份月报。');
  send('周报等我签字，你再发送。月报继续写。');
  assert.ok(get().noSend&&get().phase==='paused');
  assert.equal(lab.inspect(m.id).rev,m.rev);
  send('恢复周报');
  assert.equal(preview(),false);
});

test('two named drafts can share a hold without freezing a third',t=>{
  const {send,get,lab,preview}=setup(t);
  const m=send('另做一份月报。'), d=send('再写一份日报。');
  send('周报和月报都先不要发。');
  assert.ok(get().noSend&&lab.inspect(m.id).noSend);
  assert.equal(preview(),false);
  assert.equal(lab.inspect(d.id).rev,d.rev);
});

test('edits to different tasks never merge into one proposal',t=>{
  const {send,get,lab,preview}=setup(t);
  const m=send('另做一份月报。'), d=send('再写一份日报。');
  assert.equal(send('周报第一项改成已完成，月报第二项改成待审。').state,'select');
  for (const task of [get(),lab.inspect(m.id)]) {
    assert.deepEqual(task.edits,{});
    assert.equal(task.phase,'select');
  }
  assert.equal(preview(),false);
  assert.equal(lab.inspect(d.id).rev,d.rev);
});

test('negated or conflicting edits leave no partial proposal',t=>{
  const {send,get,preview}=setup(t);
  for (const text of ['第一项不改成已完成。','不要把第二条改成已通过。','第一项改成完成，第一项改成未完成。','第二项改为通过，第一项改成什么？']) {
    assert.equal(send(text).state,'clarify');
    assert.deepEqual(get().edits,{});
    assert.equal(preview(),false);
  }
});

test('quoted conditions and progress requests leave preview checks intact',t=>{
  const {send,get,preview}=setup(t);
  const before=get().rev;
  send('“先别把文件发给我”是例句。');
  send('进度如何？');
  assert.equal(get().rev,before);
  assert.equal(preview(Date.now()-1),false);
  assert.equal(preview(),true);
});

test('a preposed object must not hide a write prohibition behind a continuation',t=>{
  const {send,get,reserve}=setup(t);
  send('第二项改成待核对。');
  send('先别把周报写进文件，继续查。');
  assert.equal(get().noWrite,true);
  assert.equal(reserve(draft.replace('待审','待核对')),null);
});
