const fs = require('fs');
for (const guide of ['tgdba', 'inmem', 'tgsql']) {
  const dir = `out/${guide}`;
  const zhFiles = fs.readdirSync(dir).filter((f) => f.endsWith('.zh.md'));
  for (const f of zhFiles) {
    const t = fs.readFileSync(`${dir}/${f}`, 'utf8');
    for (const m of t.matchAll(/\]\(([^)]*\.md)\)/g)) {
      const target = m[1];
      if (!target.endsWith('.zh.md')) {
        console.log(`${guide}/${f}: link to "${target}"`);
      }
    }
  }
}