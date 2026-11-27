const fs = require('fs');

for (const k of ['tgdba', 'inmem', 'tgsql']) {
  const t = fs.readFileSync(`raw/${k}-toc.html`, 'utf8');
  const links = [...t.matchAll(/href="([^"]+\.html)/g)].map((m) => m[1]);
  const uniq = [...new Set(links)].filter((h) => !h.includes('/'));
  console.log(k, 'total links:', links.length, 'unique local:', uniq.length);
  console.log('  sample:', uniq.slice(0, 20).join(', '));
  fs.writeFileSync(`raw/${k}-links.json`, JSON.stringify(uniq, null, 2));
}
