const fs = require('fs');
const tasks = JSON.parse(fs.readFileSync('work/tasks.json', 'utf8')).filter((t) => t.guide === 'tgsql');
const flags = [
  'gathering-optimizer-statistics#2',
  'gathering-optimizer-statistics#3',
  'generating-and-displaying-execution-plans#4',
  'improving-rwp-cursor-sharing#0',
  'influencing-the-optimizer#1',
  'influencing-the-optimizer#2',
  'joins#0',
  'joins#1',
];
for (const f of flags) {
  const t = tasks.find((x) => x.id.endsWith(f));
  if (!t) continue;
  const en = fs.readFileSync(t.input, 'utf8');
  const zh = fs.existsSync(t.output) ? fs.readFileSync(t.output, 'utf8') : '';
  const enF = (en.match(/```/g) || []).length;
  const zhF = (zh.match(/```/g) || []).length;
  console.log(`${t.id}: EN fences=${enF} ZH fences=${zhF}`);
}