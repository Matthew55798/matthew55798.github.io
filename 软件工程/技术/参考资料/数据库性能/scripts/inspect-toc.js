const fs = require('fs');
const t = fs.readFileSync('raw/tgdba-toc.html', 'utf8');
// find the toc list area
const m = t.match(/<div[^>]*class="[^"]*toc[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
if (!m) { console.log('no toc div'); process.exit(0); }
const seg = m[1];
console.log('toc div length:', seg.length);
console.log(seg.slice(0, 4000));
