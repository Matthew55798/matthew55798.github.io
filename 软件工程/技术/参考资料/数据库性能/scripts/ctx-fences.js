const fs = require('fs');
const md = fs.readFileSync('out/tgsql/gathering-optimizer-statistics.md', 'utf8');
const idx = md.indexOf('uses sampling when a user specifies');
console.log(md.slice(idx, idx + 1200));
