const fs = require('fs');

for (const guide of ['tgdba', 'inmem', 'tgsql']) {
  const dir = `out/${guide}`;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => `${dir}/${f}`);
  for (const f of files) {
    let t = fs.readFileSync(f, 'utf8');
    const orig = t;
    // 1. image refs: (.img/ -> (../.img/   (relative to out/<guide>/page.md)
    t = t.replace(/\]\(\.img\//g, '](../.img/');
    t = t.replace(/!\[([^\]]*)\]\(\.img\//g, '![$1](../.img/');
    // 2. external absolute URLs that were mangled .html -> .md: revert to .html
    t = t.replace(/(https?:\/\/[^)\s]+)\.md/g, '$1.html');
    if (t !== orig) {
      fs.writeFileSync(f, t, 'utf8');
      console.log('fixed', f);
    }
  }
}
// 3. fix the one unconverted glossary link in zh
const g = 'out/tgsql/gathering-optimizer-statistics.zh.md';
let t = fs.readFileSync(g, 'utf8');
t = t.replace(/\]\(glossary\.md\)/g, '](glossary.zh.md)');
fs.writeFileSync(g, t, 'utf8');
console.log('fixed glossary link in tgsql gathering-optimizer-statistics.zh.md');