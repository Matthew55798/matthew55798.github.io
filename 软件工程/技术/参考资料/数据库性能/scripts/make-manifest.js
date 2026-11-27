const fs = require('fs');
const manifest = [];
for (const k of ['tgdba', 'inmem', 'tgsql']) {
  const pages = JSON.parse(fs.readFileSync(`raw/${k}-links.json`, 'utf8'));
  for (const p of pages) manifest.push({ guide: k, page: p });
}
fs.writeFileSync('raw/manifest.json', JSON.stringify(manifest, null, 2));
console.log('manifest pages:', manifest.length);
