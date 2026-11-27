const fs = require('fs');
const md = fs.readFileSync('out/tgsql/gathering-optimizer-statistics.md', 'utf8');
const lines = md.split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === '```') {
    // count run
    let j = i;
    let run = '';
    while (j < lines.length && lines[j].trim() === '```') {
      run += (j > i ? ' | ' : '') + 'line' + (j + 1);
      j++;
    }
    if (j - i >= 3) {
      console.log('EMPTY FENCE RUN:', run);
      console.log('context before:', lines.slice(Math.max(0, i - 4), i).join('\n'));
      console.log('context after:', lines.slice(j, j + 4).join('\n'));
      console.log('-----');
      i = j;
    }
  }
}
