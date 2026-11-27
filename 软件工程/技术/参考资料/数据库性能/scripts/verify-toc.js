// Validate all links in generated toc files: file exists + anchor slug exists.
const fs = require('fs');
const path = require('path');

function githubSlug(text) {
  return text
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/\\/g, '')
    .replace(/[\u2000-\u206F\u2E00-\u2E7F'!"#$%&()*+,./:;<=>?@[\]^`{|}~\uFF01-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65\u3001\u3002\u300A\u300B\u300C\u300D\u300E\u300F\u3010\u3011\u3014\u3015\uFF08\uFF09\uFF0C\u300B\u2018\u2019\u201C\u201D\u00B7\u2026\u2014\u2013]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function anchorsInFile(file) {
  const txt = fs.readFileSync(file, 'utf8');
  const slugs = new Set();
  for (const line of txt.split('\n')) {
    const m = line.match(/^(#{1,6})\s+(.*)$/);
    if (m) slugs.add(githubSlug(m[2]));
  }
  return slugs;
}

let total = 0, bad = 0;
for (const g of ['tgdba', 'inmem', 'tgsql']) {
  for (const lang of ['zh', 'en']) {
    const tocFile = `out/${g}/toc${lang === 'zh' ? '.zh' : ''}.md`;
    const toc = fs.readFileSync(tocFile, 'utf8');
    const linkRe = /\]\(([^)]+)\)/g;
    let m;
    const seen = new Set();
    while ((m = linkRe.exec(toc)) !== null) {
      const raw = m[1];
      total++;
      const [filePart, anchorPart] = raw.split('#');
      const target = path.join('out', g, filePart);
      if (!fs.existsSync(target)) {
        console.log(`[MISSING FILE] ${tocFile}: ${raw}`);
        bad++;
        continue;
      }
      if (anchorPart !== undefined) {
        const key = target + '#' + anchorPart;
        if (seen.has(key)) continue; // duplicate anchor within same toc (GitHub dedups)
        seen.add(key);
        const slugs = anchorsInFile(target);
        if (!slugs.has(anchorPart)) {
          console.log(`[MISSING ANCHOR] ${tocFile}: ${raw}  (file has no heading with slug "${anchorPart}")`);
          bad++;
        }
      }
    }
  }
}
console.log(`\nchecked ${total} links, ${bad} problems`);