// Split each EN markdown page into translation chunks at heading boundaries.
// Writes chunk files to work/en-chunks/<guide>/<page>__<n>.md and a manifest
// work/tasks.json used to fan out translation work.
const fs = require('fs');
const path = require('path');

const GUIDES = ['tgdba', 'inmem', 'tgsql'];
const TARGET_WORDS = 3200; // words per chunk
const MAX_WORDS = 4500;

const tasks = [];

function splitPage(guide, page, text) {
  const lines = text.split('\n');
  // find page title (first '# ' heading)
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
      // heading boundary: split before heading if accumulated words >= target
      if (curWords >= TARGET_WORDS && level <= 3) {
        flush();
      }
    }
    cur.push(line);
    curWords += line.split(/\s+/).length;
    if (curWords > MAX_WORDS) {
      // hard split even mid-paragraph at line boundary
      flush();
    }
  }
  flush();
  return { title, chunks };
}

for (const guide of GUIDES) {
  const dir = `out/${guide}`;
  for (const f of fs.readdirSync(dir).sort()) {
    if (!f.endsWith('.md')) continue;
    if (f === 'book-index.md') continue; // keep English only
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const { title, chunks } = splitPage(guide, f, text);
    chunks.forEach((c, i) => {
      const base = f.replace(/\.md$/, '');
      const inFile = `work/en-chunks/${guide}/${base}__${i}.md`;
      const outFile = `work/zh-chunks/${guide}/${base}__${i}.zh.md`;
      tasks.push({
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
  }
}

// write chunk files
for (const t of tasks) {
  const src = `out/${t.guide}/${t.page}`;
  const text = fs.readFileSync(src, 'utf8');
  const { chunks } = splitPage(t.guide, t.page, text);
  const c = chunks[t.n];
  fs.mkdirSync(path.dirname(t.input), { recursive: true });
  fs.mkdirSync(path.dirname(t.output), { recursive: true });
  fs.writeFileSync(t.input, c.text, 'utf8');
}

fs.mkdirSync('work', { recursive: true });
fs.writeFileSync('work/tasks.json', JSON.stringify(tasks, null, 2));
const byGuide = {};
for (const t of tasks) byGuide[t.guide] = (byGuide[t.guide] || 0) + 1;
console.log('total tasks:', tasks.length);
console.log('by guide:', JSON.stringify(byGuide));
const totalWords = tasks.reduce((a, t) => a + t.words, 0);
console.log('total chunk words:', totalWords);
console.log('max words:', Math.max(...tasks.map((t) => t.words)));
console.log('chunks > 4000 words:', tasks.filter((t) => t.words > 4000).length);
