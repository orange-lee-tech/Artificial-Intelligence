#!/usr/bin/env node
// Offline public report index checker. No network, writes, private logs or runtime certification.
// Supports the R15 bilingual eight-column run-index format; report format changes fail explicitly.
import { readFileSync } from 'node:fs';

function checkRunIndex(markdown, round) {
  if (!/^(?:R\d+|WP-\d{8})$/.test(round)) throw new Error("Expected section ID, e.g. R15 or WP-20261215");
  const lines = markdown.split(/\r?\n/);
  const sections = lines.map((line,i)=>({line,i})).filter(x=>/^##\s+/.test(x.line));
  const matching = sections.filter(x=>new RegExp(`(?:^|\\s)${round}(?:\\s|$)`).test(x.line));
  if (matching.length !== 1) throw new Error(`Expected exactly one ${round} section; found ${matching.length}`);
  const start=matching[0].i, end=sections.find(x=>x.i>start)?.i ?? lines.length;
  const rows = [], seen = new Set();
  let inTable = false, tables = 0, tableRows = 0;
  const finish = () => {
    if (inTable && tableRows === 0) throw new Error("Empty run-index table");
    inTable = false;
  };
  for (const line of lines.slice(start+1,end)) {
    if (!line.trim().startsWith("|")) { finish(); continue; }
    const c=line.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim());
    if (c.length===8 && c[2]==="HTTP" && c[7]==="SHA-256") { finish(); inTable=true; tables++; tableRows=0; continue; }
    if (!inTable) continue;
    if (c.every(x=>/^:?-{3,}:?$/.test(x))) continue;
    if (c.length!==8) throw new Error("Malformed run-index row");
    const [id,mode,http,seconds,tokens,calls,exitTurn,digest]=c;
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id) || !/^[OH]$/.test(mode) ||
        !/^\d+$/.test(http) || !/^\d+(?:\.\d+)?$/.test(seconds) ||
        !(/^\d+\s*\/\s*\d+\s*\/\s*\d+$/.test(tokens)||tokens==="—") ||
        !/^\d+(?:\s+\S.*)?$/.test(calls) || !/^-?\d+\s+[A-Za-z_]+$/.test(exitTurn) ||
        !/^`[a-f0-9]{12,64}`$/i.test(digest)) throw new Error(`Malformed index fields: ${id}`);
    if (seen.has(id)) throw new Error(`Duplicate run ID: ${id}`);
    seen.add(id); tableRows++;
    const [exit,turn]=exitTurn.split(/\s+/);
    rows.push({id,mode,http:Number(http),seconds:Number(seconds),usageReported:tokens!=="—",exit:Number(exit),turn});
  }
  finish();
  if (!tables || !rows.length) throw new Error(`No ${round} run-index rows found`);
  return {scope:"public_index_only",round,tables,runs:rows.length,httpRequests:rows.reduce((n,x)=>n+x.http,0),
    usageMissing:rows.filter(x=>!x.usageReported).map(x=>x.id),
    terminalCounts:rows.reduce((a,x)=>(a[x.turn]=(a[x.turn]??0)+1,a),{}),
    abortedWithZeroExit:rows.filter(x=>x.turn==="aborted"&&x.exit===0).map(x=>x.id)};
}

try {
  const [path, round, ...extra] = process.argv.slice(2);
  if (!path || !round || extra.length) throw new Error("Usage: node tools/check-run-index.mjs <report.md> <Rnn|WP-YYYYMMDD>");
  console.log(JSON.stringify(checkRunIndex(readFileSync(path, "utf8"), round), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
