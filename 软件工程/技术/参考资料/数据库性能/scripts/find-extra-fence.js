const fs = require('fs');
function showFences(id, path) {
  const lines = fs.readFileSync(path, 'utf8').split('\n');
  console.log(`=== ${id} (${lines.length} lines) ===`);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('```')) {
      const ctx = lines.slice(Math.max(0, i - 1), Math.min(lines.length, i + 2)).map((l, j) => (j === 1 ? `>> ${l}` : `   ${l}`)).join('\n');
      console.log(`line ${i + 1}: ${ctx}`);
      console.log('---');
    }
  }
}
showFences('generating-and-displaying-execution-plans#3', 'work/zh-chunks/tgsql/generating-and-displaying-execution-plans__3.zh.md');
showFences('improving-rwp-cursor-sharing#1', 'work/zh-chunks/tgsql/improving-rwp-cursor-sharing__1.zh.md');