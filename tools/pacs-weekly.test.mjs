import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,mkdtempSync,copyFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {source,reportLines,renderDraft,prompt,score} from './pacs-weekly.mjs';
const key=JSON.parse(readFileSync(new URL('pacs-weekly-key.json',import.meta.url),'utf8'));
const grade=claims=>score('B',JSON.stringify(claims));

test('exact task, project and revision filter before extractive rendering',()=>{
  const material=source('A'), draft=renderDraft(material);
  assert.equal(draft,'周报\n'+reportLines(material));
  assert.match(draft,/变化｜周一，核对耗时由18分钟缩至7分钟。 \[A7\]/u);
  assert.match(draft,/变化｜周四，订单导出仅对试用组开放。 \[A8\]/u);
  assert.match(draft,/待核实｜周五，历史订单能否补导仍待仓库答复。 \[A1\]/u);
  assert.doesNotMatch(draft,/全面开放|海桥|离线打包/u);
  assert.throws(()=>renderDraft(material+source('B')));
  assert.throws(()=>renderDraft(material.replace('采用 v2','采用 v1')));
  assert.throws(()=>source('__proto__'));
});

test('edits preserve source attribution and the independent original',()=>{
  const material=source('A'), prior=renderDraft(material), rows=prior.split('\n');
  rows[2]='2. 本人更正｜订单导出待复审（原记录 [A8]）';
  assert.equal(renderDraft(material,{2:'订单导出待复审'}),rows.join('\n'));
  assert.equal(renderDraft(material),prior);
  assert.throws(()=>renderDraft(material,{2:'未核对',4:'无此条目'}));
  assert.throws(()=>renderDraft(material,{2:'伪造 [A3]'}));
  assert.throws(()=>renderDraft(material,{1:'内容\n2. 冒充下一项'}));
});

test('independently keyed extractive answers and shuffled order',()=>{
  assert.ok(!prompt().user.includes('青岚'));
  assert.ok(prompt().user.includes('24台')&&prompt().user.includes('16台'));
  assert.equal(score('A',JSON.stringify(key.A)).proposal,renderDraft(source('A')));
  const good=grade([...key.B].reverse());
  assert.ok(good.accepted);
  assert.equal(good.proposal,renderDraft(source('B')));
  assert.equal(good.metrics.correctCitations,3);
  assert.equal(good.metrics.editsNeeded,0);
  assert.equal(grade(key.A).accepted,false);
});

test('rejects plausible old edition, foreign project, certainty inflation and swapped evidence',()=>{
  const [a,b,c]=key.B;
  const bad=grade([a,['B3','变化','周二，24台终端已全部转入新仓。'],
    ['B2','变化','周五，北线恢复通车。'],[c[0],'变化',c[2]]]);
  assert.deepEqual(bad.metrics,{required:3,reported:4,facts:1,correctCitations:1,
    obsolete:1,unrelated:1,unsupported:3,editsNeeded:3});
  assert.equal(bad.accepted,false);
  assert.equal(bad.proposal,undefined);
  const swapped=grade([[b[0],a[1],a[2]],[a[0],b[1],b[2]],c]);
  assert.equal(swapped.metrics.facts,3);
  assert.equal(swapped.metrics.correctCitations,1);
  assert.equal(swapped.accepted,false);
});

test('duplicate, omitted, invented and malformed rows cannot produce a proposal',()=>{
  const [a,b,c]=key.B;
  for (const candidate of [[a,b,c,a],[a,b],[a,b,a],[a,b,[c[0],c[1],'已确认。']],
    [a,b,[3,c[1],c[2]]],[],{},null]) assert.equal(grade(candidate).accepted,false);
  const exact=JSON.stringify(key.B);
  for (const raw of ['none',exact+'typo','<think></think>'+exact,exact+' '.repeat(4096)])
    assert.deepEqual(score('B',raw),{accepted:false,error:'json-or-size'});
});

test('read-only source check catches a drift after extraction',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'pacs-weekly-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  for (const name of ['pacs-weekly.mjs','pacs-weekly.json','pacs-weekly-key.json'])
    copyFileSync(new URL(name,import.meta.url),join(dir,name));
  const isolated=await import(pathToFileURL(join(dir,'pacs-weekly.mjs')));
  const data=join(dir,'pacs-weekly.json'), material=isolated.source('B');
  assert.ok(isolated.score('B',JSON.stringify(key.B)).accepted);
  writeFileSync(data,readFileSync(data,'utf8').replace('16台','20台'));
  assert.throws(()=>isolated.renderDraft(material),/unverified sources/);
  assert.equal(isolated.score('B',JSON.stringify(key.B)).error,'source-changed');
});
