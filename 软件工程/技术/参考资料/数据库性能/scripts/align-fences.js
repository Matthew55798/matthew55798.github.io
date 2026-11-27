const fs = require('fs');
function fenceLines(p) {
  return fs.readFileSync(p, 'utf8').split('\n').map((l, i) => ({ i: i + 1, t: l })).filter((x) => x.t.includes('```'));
}
for (const [id, enP, zhP] of [
  ['generating#3', 'work/en-chunks/tgsql/generating-and-displaying-execution-plans__3.md', 'work/zh-chunks/tgsql/generating-and-displaying-execution-plans__3.zh.md'],
  ['rwp-cursor-sharing#1', 'work/en-chunks/tgsql/improving-rwp-cursor-sharing__1.md', 'work/zh-chunks/tgsql/improving-rwp-cursor-sharing__1.zh.md'],
]) {
  const en = fenceLines(enP);
  const zh = fenceLines(zhP);
  console.log(`=== ${id}: EN ${en.length} / ZH ${zh.length} ===`);
  // print adjacent pairs from the tail where counts may diverge
  const n = Math.max(en.length, zh.length);
  for (let k = 0; k < n; k++) {
    const e = en[k] ? `EN#${k} L${en[k].i}: ${en[k].t.slice(0, 50)}` : 'EN--';
    const z = zh[k] ? `ZH#${k} L${zh[k].i}: ${zh[k].t.slice(0, 50)}` : 'ZH--';
    console.log(k, '|', e, '|', z);
  }
}