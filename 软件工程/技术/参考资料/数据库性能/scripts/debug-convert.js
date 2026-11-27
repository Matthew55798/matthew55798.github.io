const fs = require('fs');

// 1. headings in article
const t = fs.readFileSync('raw/tgsql/introduction-to-sql-tuning.html', 'utf8');
const am = t.match(/<article[\s\S]*<\/article>/i)[0];
const hs = [...am.matchAll(/<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi)]
  .slice(0, 8)
  .map((m) => m[1] + ': ' + m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
console.log('HEADINGS:', hs.join(' | '));

// 2. empty pre elements
const t2 = fs.readFileSync('raw/tgsql/gathering-optimizer-statistics.html', 'utf8');
const am2 = t2.match(/<article[\s\S]*<\/article>/i)[0];
const pres = [...am2.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/gi)].map((m) => ({
  cls: (m[0].match(/class="([^"]*)"/) || [])[1] || '',
  len: m[1].replace(/<[^>]+>/g, '').trim().length,
  snippet: m[0].slice(0, 160).replace(/\s+/g, ' '),
}));
const empty = pres.filter((p) => p.len === 0);
console.log('total pre:', pres.length, 'empty:', empty.length);
console.log('empty classes:', [...new Set(empty.map((e) => e.cls))].slice(0, 10));
console.log('empty snippets:', empty.slice(0, 6).map((e) => e.snippet).join('\n---\n'));
