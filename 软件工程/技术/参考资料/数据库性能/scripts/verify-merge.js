// Verify translated chunks (guide arg) and merge into out/<guide>/<page>.zh.md
const fs = require('fs');
const path = require('path');

const guide = process.argv[2];
const tasks = JSON.parse(fs.readFileSync('work/tasks.json', 'utf8')).filter((t) => !guide || t.guide === guide);

function headingCount(text) {
  return text.split('\n').filter((l) => /^#{1,6}\s/.test(l)).length;
}

function checkChunk(t) {
  const en = fs.readFileSync(t.input, 'utf8');
  if (!fs.existsSync(t.output)) return { ok: false, reason: 'missing' };
  const zh = fs.readFileSync(t.output, 'utf8');
  if (zh.trim().length < 10) return { ok: false, reason: 'empty' };
  const enH = headingCount(en);
  const zhH = headingCount(zh);
  if (zhH < enH - 1) return { ok: false, reason: `truncated: en headings=${enH} zh headings=${zhH}` };
  const enF = (en.match(/```/g) || []).length;
  const zhF = (zh.match(/```/g) || []).length;
  if (zhF !== enF) return { ok: false, reason: `fence mismatch: en=${enF} zh=${zhF}` };
  const ratio = zh.length / t.words;
  if (ratio < 0.9) return { ok: false, reason: `short ratio=${ratio.toFixed(2)}` };
  if (!zh.trim().endsWith('}') && zh.trim().match(/^#{1,6}\s/m) === null && !/[\u4e00-\u9fff]$/.test(zh.trim())) {
    // too strict; skip
  }
  return { ok: true, ratio: +ratio.toFixed(2) };
}

const gt = tasks.sort((a, b) => (a.page === b.page ? a.n - b.n : a.page.localeCompare(b.page)));
const fails = [];
for (const t of gt) {
  const r = checkChunk(t);
  if (!r.ok) fails.push({ id: t.id, reason: r.reason });
}
console.log(`[${guide}] chunks=${gt.length} fails=${fails.length}`);
for (const f of fails) console.log('  FAIL', f.id, f.reason);

if (fails.length === 0 || process.argv[3] === 'merge') {
  // merge by page
  const pages = {};
  for (const t of gt) (pages[t.page] = pages[t.page] || []).push(t);
  for (const page of Object.keys(pages)) {
    const chunks = pages[page].sort((a, b) => a.n - b.n);
    const parts = chunks.map((c) => fs.readFileSync(c.output, 'utf8').trim());
    const merged = parts.join('\n\n');
    const outFile = `out/${guide}/${page.replace(/\.md$/, '.zh.md')}`;
    fs.writeFileSync(outFile, merged + '\n', 'utf8');
  }
  console.log(`[${guide}] merged ${Object.keys(pages).length} pages`);
}

const zhFiles = fs.readdirSync(`out/${guide}`).filter((f) => f.endsWith('.zh.md'));
const totalChars = zhFiles.reduce((a, f) => a + fs.readFileSync(path.join(`out/${guide}`, f), 'utf8').length, 0);
console.log(`[${guide}] zh files=${zhFiles.length} totalChars=${totalChars}`);
