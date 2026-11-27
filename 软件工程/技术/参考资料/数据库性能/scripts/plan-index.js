// Chunk the three book-index pages (previously skipped) and append to tasks.json
const fs = require('fs');
const path = require('path');

const GUIDES = ['tgdba', 'inmem', 'tgsql'];
const TARGET_WORDS = 3200;
const MAX_WORDS = 4500;

const existing = JSON.parse(fs.readFileSync('work/tasks.json', 'utf8'));
const newTasks = [];

function splitPage(page, text) {
  const lines = text.split('\n');
  let title = '';
  const chunks = [];
  let cur = [];
  let curWords = 0;
  const flush = () => {
    if (!cur.length) return;
    const chunkText = cur.join('\n');
    chunks.push({ text: chunkText, words: chunkText.split(/\s+/).length });
    cur = [];
    curWords = 0;
  };
  for (const line of lines) {
    const h = line.match(/^(#{1,6})\s/);
    if (h) {
      const level = h[1].length;
      if (!title && level === 1) {
        title = line.replace(/^#\s+/, '').trim();
        cur.push(line);
        curWords += line.split(/\s+/).length;
        continue;
      }
      if (curWords >= TARGET_WORDS && level <= 2) flush();
    }
    cur.push(line);
    curWords += line.split(/\s+/).length;
    if (curWords > MAX_WORDS) flush();
  }
  flush();
  return { title, chunks };
}

for (const guide of GUIDES) {
  const f = 'book-index.md';
  const src = `out/${guide}/${f}`;
  if (!fs.existsSync(src)) continue;
  const text = fs.readFileSync(src, 'utf8');
  const { title, chunks } = splitPage(f, text);
  chunks.forEach((c, i) => {
    const base = f.replace(/\.md$/, '');
    const inFile = `work/en-chunks/${guide}/${base}__${i}.md`;
    const outFile = `work/zh-chunks/${guide}/${base}__${i}.zh.md`;
    fs.mkdirSync(path.dirname(inFile), { recursive: true });
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(inFile, c.text, 'utf8');
    newTasks.push({
      id: `${guide}/${base}#${i}`,
      guide,
      page: f,
      title,
      n: i,
      total: chunks.length,
      input: inFile,
      output: outFile,
      words: c.words,
    });
  });
  console.log(guide, 'book-index chunks:', chunks.length);
}

fs.writeFileSync('work/tasks.json', JSON.stringify(existing.concat(newTasks), null, 2));
console.log('tasks total now:', existing.length + newTasks.length);