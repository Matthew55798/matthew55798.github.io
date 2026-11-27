const fs = require('fs');
for (const [id, p, expected] of [
  ['generating-and-displaying-execution-plans#3', 'work/zh-chunks/tgsql/generating-and-displaying-execution-plans__3.zh.md', 34],
  ['improving-rwp-cursor-sharing#1', 'work/zh-chunks/tgsql/improving-rwp-cursor-sharing__1.zh.md', 18],
]) {
  const lines = fs.readFileSync(p, 'utf8').split('\n');
  console.log(`=== ${id} ===`);
  lines.forEach((l, i) => {
    const n = (l.match(/```/g) || []).length;
    if (n > 1) console.log(`line ${i + 1} has ${n}: [${l.slice(0, 120)}]`);
  });
  const total = lines.join('\n').match(/```/g).length;
  console.log('total occurrences:', total, 'expected:', expected);
}