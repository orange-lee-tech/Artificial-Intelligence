// Synthetic inputs only. Production messages, task state and effect permissions
// do not enter this module. No draft here authorizes a write or a delivery.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as same} from 'node:util';

const load=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const cases=load('pacs-weekly.json');
const current=(brief,[,project,version])=>project===brief.project&&version===brief.version;
const validKind=x=>x==='变化'||x==='待核实';
const rowString=([id,project,version,text])=>'['+id+'] '+project+' v'+version+' '+text;

function get(key) {
  if (typeof key!=='string'||!Object.hasOwn(cases,key)) throw Error('unknown brief');
  return cases[key];
}

// Only the fixed source and the owner-supplied edit are inputs to the temporary
// laboratory renderer. The reference answers are never used for composition.
export function source(key) {
  const b=get(key);
  return [b.project+'周报｜'+b.week+'｜采用 v'+b.version,...b.rows.map(rowString)].join('\n');
}

export function prompt(key='B') {
  return {
    system:'只读简报，不外发。只输出合法 JSON 数组，不要解释。',
    user:'按标题指定的项目和版本摘录本周变化、待核实事项，排除其他项目和旧版。'+
      '每项用三个字符串组成的数组，依次为来源编号（不含方括号）、类别（变化或待核实）、原句（从星期开始，保留标点）。'+
      '每条仅一次。\n'+source(key)
  };
}

// Lexical substitute for this small extraction test. No answer table, model or
// index is used. The raw control alone includes the deliberately conflicting row.
function extract(rows) {
  return rows.map(([id,,,text])=>[id,/仍待|没有定论|尚未|有待|未确认/u.test(text)?'待核实':'变化',text]);
}
// Re-read the authorized fixture before issuing a proposal. A changed source
// invalidates even a plausible citation to the old, in-memory snapshot.
function validate(key,claims) {
  const brief=load('pacs-weekly.json')[key];
  if (!same(brief,get(key))) return false;
  const allowed=brief.rows.filter(row=>current(brief,row));
  return claims.length===allowed.length&&new Set(claims.map(row=>row[0])).size===claims.length&&
    claims.every(([id,kind,text])=>validKind(kind)&&
      allowed.some(([ref,,,quote])=>ref===id&&text===quote));
}

function lines(claims,edits) {
  if (!edits || Object.getPrototypeOf(edits)!==Object.prototype ||
      Object.entries(edits).some(([key,text])=>!claims[Number(key)-1] || String(Number(key))!==key ||
        typeof text!=='string'||!text.trim()||/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\[\]]/u.test(text)))
    throw Error('invalid edit');
  // The renderer orders verified quotes, without rewriting the model response.
  const rank=([,kind,text])=>(kind==='变化'?0:10)+'一二三四五六日'.indexOf(text[1]);
  return [...claims].sort((a,b)=>rank(a)-rank(b)).map(([id,kind,text],i)=>{
    const edit=edits[i+1];
    const body=edit?'本人更正｜'+edit+'（原记录 ['+id+']）':kind+'｜'+text+' ['+id+']';
    return (i+1)+'. '+body;
  }).join('\n');
}

export function reportLines(material,edits={}) {
  const key=Object.keys(cases).find(k=>source(k)===material);
  const b=get(key), claims=extract(b.rows.filter(row=>current(b,row)));
  if (!validate(key,claims)) throw Error('unverified sources');
  return lines(claims,edits);
}

export function renderDraft(material,edits={}) {
  return '周报\n'+reportLines(material,edits);
}

// Strict extractive evaluation, intentionally not a paraphrase judge. Nothing
// repairs, strips or completes the answer. An invalid response earns no draft.
function evaluate(brief,key,raw) {
  let parsed;
  try {
    if (typeof raw!=='string'||raw.length>4096) throw Error();
    parsed=JSON.parse(raw);
  } catch {
    return {accepted:false,error:'json-or-size'};
  }
  if (!Array.isArray(parsed)||!parsed.every(row=>Array.isArray(row)&&row.length===3&&
    row.every(x=>typeof x==='string'&&x.length>0)&&validKind(row[1])))
    return {accepted:false,error:'shape',parsed};
  const byText=([,kind,text])=>key.some(([,k,t])=>kind===k&&text===t);
  const exact=claim=>key.some(answer=>same(answer,claim));
  const count=test=>parsed.filter(test).length;
  const evidence=key.filter(row=>parsed.some(claim=>same(claim,row))).length;
  const coverage=key.filter(([,k,t])=>parsed.some(([,kind,text])=>kind===k&&text===t)).length;
  const refers=test=>count(([id,,text])=>brief.rows.some(row=>
    (row[0]===id||row[3]===text)&&test(row)));
  const accepted=evidence===parsed.length&&evidence===key.length;
  return {accepted,parsed,metrics:{
    required:key.length,reported:parsed.length,facts:coverage,correctCitations:count(exact),
    obsolete:refers(([,project,v])=>project===brief.project&&v!==brief.version),
    unrelated:refers(([,project])=>project!==brief.project),
    unsupported:count(row=>!byText(row)),editsNeeded:Math.max(parsed.length,key.length)-evidence
  },...(accepted?{proposal:'周报\n'+lines(parsed,{})}:{})};
}

export function score(key,raw) {
  const result=evaluate(get(key),load('pacs-weekly-key.json')[key],raw);
  if (result.accepted&&!validate(key,result.parsed))
    return {accepted:false,error:'source-changed',parsed:result.parsed};
  return result;
}

// Three paired, model-free comparisons. Only the middle arm changes retrieval
// relative to raw. The last arm adds a deterministic evidence check. The
// independent reference is used by the evaluator, never by extraction.
function compare() {
  const result=[], keys=load('pacs-weekly-key.json');
  for (const key of Object.keys(cases)) {
    const brief=get(key);
    for (const arm of ['raw','scoped','checked']) {
      const times=[];
      let evaluation, inputRows;
      for (let sample=0;sample<31;sample++) {
        const start=performance.now();
        const rows=arm==='raw'?brief.rows:brief.rows.filter(row=>current(brief,row));
        inputRows=rows.length;
        const claims=extract(rows);
        if (arm==='checked'&&!validate(key,claims)) throw Error('evidence mismatch');
        evaluation=evaluate(brief,keys[key],JSON.stringify(claims));
        times.push(performance.now()-start);
      }
      times.sort((a,b)=>a-b);
      const {metrics,accepted}=evaluation;
      result.push({key,arm,inputRows,metrics,accepted,humanCorrections:0,
        ms:{n:times.length,p50:times[15],p95:times[29],max:times.at(-1),total:times.reduce((a,b)=>a+b,0)}});
    }
  }
  return result;
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [op,key]=process.argv.slice(2);
  if (op==='score') console.log(JSON.stringify(score(key,readFileSync(0,'utf8'))));
  else if (op==='prompt') console.log(JSON.stringify(prompt(key)));
  else if (op==='compare') console.log(JSON.stringify(compare()));
  else throw Error('expected prompt B | score B < raw.txt | compare');
}
