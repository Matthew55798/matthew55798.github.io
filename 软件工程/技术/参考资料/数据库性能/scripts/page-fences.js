const fs = require('fs');
const tasks = JSON.parse(fs.readFileSync('work/tasks.json', 'utf8'));
const counts = {};
for (const t of tasks) {
  const en = fs.readFileSync(t.input, 'utf8');
  const enF = (en.match(/```/g) || []).length;
  if (enF % 2 !== 0) counts[t.id] = enF;
}
console.log('chunks with ODD en fence count:', Object.keys(counts).length);
for (const [id, c] of Object.entries(counts)) console.log(' ', id, c);

// check merged pages vs EN pages
for (const guide of ['tgdba', 'inmem', 'tgsql']) {
  const dir = `out/${guide}`;
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.zh.md'))) {
    const enPage = f.replace(/\.zh\.md$/, '.md');
    const enT = fs.readFileSync(`${dir}/${enPage}`, 'utf8');
    const zhT = fs.readFileSync(`${dir}/${f}`, 'utf8');
    const ef = (enT.match(/```/g) || []).length;
    const zf = (zhT.match(/```/g) || []).length;
    if (ef !== zf) console.log(`MISMATCH ${guide}/${f}: en=${ef} zh=${zf}`);
  }
}
console.log('page-level fence check done');