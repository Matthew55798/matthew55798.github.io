const fs = require('fs');
function fences(path) {
  const lines = fs.readFileSync(path, 'utf8').split('\n');
  const out = [];
  lines.forEach((l, i) => {
    if (l.includes('```')) out.push({ line: i + 1, text: l.slice(0, 60) });
  });
  return out;
}
for (const [id, enP, zhP] of [
  ['generating-and-displaying-execution-plans#3', 'work/en-chunks/tgsql/generating-and-displaying-execution-plans__3.md', 'work/zh-chunks/tgsql/generating-and-displaying-execution-plans__3.zh.md'],
  ['improving-rwp-cursor-sharing#1', 'work/en-chunks/tgsql/improving-rwp-cursor-sharing__1.md', 'work/zh-chunks/tgsql/improving-rwp-cursor-sharing__1.zh.md'],
]) {
  const en = fences(enP);
  const zh = fences(zhP);
  console.log(`=== ${id} ===`);
  console.log('EN fences:', en.length, 'ZH fences:', zh.length);
  // find zh fence whose nearest en match is ambiguous: compare text of fence line
  const enTexts = en.map((e) => e.text.trim());
  const zhExtra = zh.filter((z) => !enTexts.includes(z.text.trim()));
  console.log('ZH fences with text not in EN:', zhExtra.map((z) => `line${z.line}: ${z.text}`));
  const zhTexts = zh.map((z) => z.text.trim());
  const enExtra = en.filter((e) => !zhTexts.includes(e.text.trim()));
  console.log('EN fences with text not in ZH:', enExtra.map((e) => `line${e.line}: ${e.text}`));
}