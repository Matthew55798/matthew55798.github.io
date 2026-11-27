const fs = require('fs');
function fences(p) {
  const lines = fs.readFileSync(p, 'utf8').split('\n');
  const out = [];
  lines.forEach((l, i) => {
    if (l.includes('```')) out.push({ i, prev: (lines[i - 1] || '').slice(0, 60), cur: l.slice(0, 50), next: (lines[i + 1] || '').slice(0, 60) });
  });
  return out;
}
const en = fences('work/en-chunks/tgsql/improving-rwp-cursor-sharing__1.md');
const zh = fences('work/zh-chunks/tgsql/improving-rwp-cursor-sharing__1.zh.md');
console.log('EN fences:', en.length, 'ZH:', zh.length);
const n = Math.max(en.length, zh.length);
for (let k = 0; k < n; k++) {
  const e = en[k];
  const z = zh[k];
  console.log(`#${k}`);
  if (e) console.log(`  EN: prev=[${e.prev}] cur=[${e.cur}] next=[${e.next}]`);
  else console.log('  EN: --');
  if (z) console.log(`  ZH: prev=[${z.prev}] cur=[${z.cur}] next=[${z.next}]`);
  else console.log('  ZH: --');
}