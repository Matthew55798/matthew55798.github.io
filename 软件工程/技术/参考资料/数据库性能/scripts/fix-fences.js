const fs = require('fs');

// Fix 1: remove stray trailing fence (line 818) + trailing empty line in generating#3
let p1 = 'work/zh-chunks/tgsql/generating-and-displaying-execution-plans__3.zh.md';
let lines = fs.readFileSync(p1, 'utf8').split('\n');
let removed = 0;
while (lines.length) {
  const last = lines[lines.length - 1].trim();
  if (last === '```' || last === '') {
    lines.pop();
    removed++;
  } else break;
}
fs.writeFileSync(p1, lines.join('\n') + '\n', 'utf8');
console.log('generating#3 removed', removed, 'trailing lines; now fences =', (fs.readFileSync(p1, 'utf8').match(/```/g) || []).length);

// Fix 2: remove spurious opening fence at line 1 of improving#1
let p2 = 'work/zh-chunks/tgsql/improving-rwp-cursor-sharing__1.zh.md';
lines = fs.readFileSync(p2, 'utf8').split('\n');
if (lines[0] && lines[0].trim() === '```') {
  lines.shift();
  fs.writeFileSync(p2, lines.join('\n') + '\n', 'utf8');
  console.log('improving#1 removed leading fence; now fences =', (fs.readFileSync(p2, 'utf8').match(/```/g) || []).length);
} else {
  console.log('improving#1: no leading fence found, skip');
}