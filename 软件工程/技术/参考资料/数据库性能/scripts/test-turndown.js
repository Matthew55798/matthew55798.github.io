const fs = require('fs');
const path = require('path');
const T = require('C:/Users/Administrator/AppData/Local/npm-cache/_npx/1e7f6d9597241db0/node_modules/turndown');
const t = new T({ codeBlockStyle: 'fenced', fence: '```' });
console.log('turndown OK');
console.log('---');
console.log(t.turndown('<h2>Hi</h2><p>Hello <b>world</b></p><pre>code</pre>').slice(0, 200));
console.log('--- imgs ---');
for (const g of ['tgdba', 'inmem', 'tgsql']) {
  const dir = 'raw/' + g;
  const files = fs.readdirSync(dir);
  let n = 0;
  const seen = {};
  for (const f of files) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const imgs = [...t.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    if (imgs.length) {
      console.log(g + '/' + f + ': ' + imgs.join(' | '));
      n += imgs.length;
      imgs.forEach((i) => (seen[i] = (seen[i] || 0) + 1));
    }
  }
  console.log(g, 'total img refs:', n, 'unique:', Object.keys(seen).length);
}
