const fs = require('fs');
for (const k of ['tgdba', 'inmem', 'tgsql']) {
  const t = fs.readFileSync(`raw/${k}-toc.html`, 'utf8');
  const links = [...t.matchAll(/href="([^"]+\.html)/g)].map((m) => m[1]);
  const uniq = [...new Set(links)].filter((h) => !h.includes('/'));
  console.log(`=== ${k} (${uniq.length} pages) ===`);
  console.log(uniq.join('\n'));
  console.log();
}
