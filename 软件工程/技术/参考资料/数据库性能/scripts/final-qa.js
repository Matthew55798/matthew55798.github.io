const fs = require('fs');
// Final QA scan across all zh files
for (const guide of ['tgdba', 'inmem', 'tgsql']) {
  const dir = `out/${guide}`;
  const zhFiles = fs.readdirSync(dir).filter((f) => f.endsWith('.zh.md'));
  let orphanLinks = new Set();
  let enLinks = 0;
  let imgRefs = 0;
  let missingImg = new Set();
  for (const f of zhFiles) {
    const t = fs.readFileSync(`${dir}/${f}`, 'utf8');
    // links to .md (should be none)
    for (const m of t.matchAll(/\]\(([^)]*\.md)\)/g)) {
      const target = m[1];
      if (!target.endsWith('.zh.md')) enLinks++;
    }
    // links to local pages that don't exist as zh files
    for (const m of t.matchAll(/\]\(([a-z0-9\-]+\.zh\.md)\)/g)) {
      const target = m[1];
      if (!zhFiles.includes(target) && !fs.existsSync(`${dir}/${target}`)) orphanLinks.add(target);
    }
    // images
    for (const m of t.matchAll(/!\[[^\]]*\]\(\.\.\/\.img\/([^)]+)\)/g)) {
      imgRefs++;
      const img = m[1];
      if (!fs.existsSync(`${dir}/../.img/${img}`)) missingImg.add(img);
    }
  }
  console.log(`[${guide}] zh files=${zhFiles.length} en-links=${enLinks} imgRefs=${imgRefs}`);
  if (orphanLinks.size) console.log('  orphan zh links:', [...orphanLinks].join(', '));
  if (missingImg.size) console.log('  missing images:', [...missingImg].join(', '));
}
// check images exist in out/.img
const imgs = fs.readdirSync('out/.img');
const bad = imgs.filter((f) => fs.statSync(`out/.img/${f}`).size < 100);
console.log('out/.img total:', imgs.length, 'suspicious(<100B):', bad.length, bad.join(','));