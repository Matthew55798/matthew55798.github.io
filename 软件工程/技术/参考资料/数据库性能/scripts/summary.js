const fs = require('fs');
for (const guide of ['tgdba', 'inmem', 'tgsql']) {
  const dir = `out/${guide}`;
  const en = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.endsWith('.zh.md'));
  const zh = fs.readdirSync(dir).filter((f) => f.endsWith('.zh.md'));
  const enChars = en.reduce((a, f) => a + fs.readFileSync(`${dir}/${f}`, 'utf8').length, 0);
  const zhChars = zh.reduce((a, f) => a + fs.readFileSync(`${dir}/${f}`, 'utf8').length, 0);
  console.log(`${guide}: EN ${en.length} files (${enChars.toLocaleString()} chars), ZH ${zh.length} files (${zhChars.toLocaleString()} chars)`);
}
const imgs = fs.readdirSync('out/.img');
console.log(`out/.img: ${imgs.length} images`);
console.log(`out/README.md: ${fs.readFileSync('out/README.md', 'utf8').length} chars`);