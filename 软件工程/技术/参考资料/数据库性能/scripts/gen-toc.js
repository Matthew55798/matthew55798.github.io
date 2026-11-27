// Generate per-guide Table of Contents (toc.md / toc.zh.md) for the translated
// Oracle Database 19c docs.
//
// Skeleton (Part -> chapter -> section ordering + official numbering) comes from
// raw/<guide>-toc.html (official Oracle TOC). Display titles come from the
// translated markdown files (out/<guide>/*.zh.md) so anchors (GitHub-style
// slugs) always resolve; inmem's missing chapter/part titles are filled from a
// look-up table (work/titles-zh.json) produced by an LLM pass.
//
// Usage: node scripts/gen-toc.js

const fs = require('fs');
const path = require('path');
const { parseTocHtml } = require('./_toc-parser.js');

const GUIDES = ['tgdba', 'inmem', 'tgsql'];

// Book names (zh + en) for the TOC file headers. Keep in sync with out/README.md.
const BOOK_NAME = {
  tgdba: { zh: '数据库性能调优指南（Database Performance Tuning Guide）', en: 'Database Performance Tuning Guide' },
  inmem: { zh: '数据库内存指南（Database In-Memory Guide）', en: 'Database In-Memory Guide' },
  tgsql: { zh: 'SQL 调优指南（SQL Tuning Guide）', en: 'SQL Tuning Guide' },
};

// Pages treated as appendix (only listed, H2 expanded for preface/release-changes).
const APPENDIX_BASES = {
  tgdba: ['preface', 'changes-in-this-release', 'glossary', 'book-index'],
  inmem: ['preface', 'release-changes', 'glossary', 'book-index'],
  tgsql: ['preface', 'release-changes', 'glossary', 'book-index'],
};
const EXPAND_APPENDIX = new Set(['preface', 'release-changes', 'changes-in-this-release']);

// Fixed display names for appendix pages: their page-title H1 was lost in the
// tgdba/inmem conversion (e.g. preface.zh.md starts with "# 目标读者" instead of
// "# 前言"), so we must not trust file H1 here.
const APPENDIX_LABEL = {
  preface: { zh: '前言', en: 'Preface' },
  'release-changes': { zh: '本版本中的变更', en: 'Changes in This Release' },
  'changes-in-this-release': { zh: '本版本中的变更', en: 'Changes in This Release' },
  glossary: { zh: '术语表', en: 'Glossary' },
  'book-index': { zh: '索引', en: 'Index' },
};

// Official part titles for guides whose part stub files have no H1 (tgdba, inmem).
// Filled from work/titles-zh.json (LLM translation). Keyed by guide/base.
let TITLES_ZH = {};
try {
  TITLES_ZH = JSON.parse(fs.readFileSync('work/titles-zh.json', 'utf8'));
} catch (e) {
  console.warn('[warn] work/titles-zh.json not found; inmem/tgdba part & inmem chapter titles will fall back to English.');
}

// GitHub-flavored slug (github-slugger compatible for CJK):
// lowercase, strip punctuation (incl. full-width), spaces -> hyphen, keep _ - and letters/digits/CJK.
function githubSlug(text) {
  return text
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/\\/g, '') // markdown escape
    .replace(/[\u2000-\u206F\u2E00-\u2E7F'!"#$%&()*+,./:;<=>?@[\]^`{|}~\uFF01-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65\u3001\u3002\u300A\u300B\u300C\u300D\u300E\u300F\u3010\u3011\u3014\u3015\uFF08\uFF09\uFF0C\u300B\u2018\u2019\u201C\u201D\u00B7\u2026\u2014\u2013]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

// Read heading skeleton from a markdown file: array of {level, title} in document order.
function readHeadings(file) {
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const out = [];
  for (const line of lines) {
    const m = line.match(/^(#{1,6})\s+(.*)$/);
    if (m) out.push({ level: m[1].length, title: m[2].trim() });
  }
  return out;
}

// Plain text of a heading (strip markdown link/code syntax for display & slug).
function plainTitle(t) {
  return t
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

// Official chapter number ("1 Performance Tuning Overview" -> "1", "A Using..." -> "A").
function officialNumber(title) {
  const m = title.match(/^([0-9]+|[A-Z])\s+(.*)$/);
  if (!m) return null;
  return { num: m[1], rest: m[2] };
}

// Build a per-file index: base -> {zhH1, enH1, zhH2:[...], enH2:[...]}
function buildFileIndex(guide) {
  const dir = `out/${guide}`;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.endsWith('.zh.md') && f !== 'README.md');
  const idx = {};
  for (const f of files) {
    const base = f.replace(/\.md$/, '');
    const en = readHeadings(path.join(dir, f));
    const zh = readHeadings(path.join(dir, `${base}.zh.md`));
    idx[base] = {
      enH1: en.filter((h) => h.level === 1).map((h) => plainTitle(h.title)),
      zhH1: zh.filter((h) => h.level === 1).map((h) => plainTitle(h.title)),
      enH2: en.filter((h) => h.level === 2).map((h) => ({ text: plainTitle(h.title), slug: githubSlug(h.title) })),
      zhH2: zh.filter((h) => h.level === 2).map((h) => ({ text: plainTitle(h.title), slug: githubSlug(h.title) })),
    };
  }
  return idx;
}

function renderLines(tree, guide, lang, idx) {
  const L = lang === 'zh';
  const suffix = L ? '.zh.md' : '.md';
  const lines = [];

  // ---- main body: parts (or standalone chapters like inmem appendix A) ----
  const body = tree.filter((t) => {
    const base = t.href.split('#')[0].replace(/\.html$/, '');
    return base !== 'index' && !APPENDIX_BASES[guide].includes(base);
  });

  for (const t of body) {
    const base = t.href.split('#')[0].replace(/\.html$/, '');
    const isPart = /^Part\s/i.test(t.title);
    const isAppendixNode = !isPart; // standalone top-level entry (e.g. inmem "A Using IM Column Store...")
    const fileIdx = idx[base];

    // part / standalone node title
    let partTitle;
    if (L) {
      const zhT = (TITLES_ZH[`${guide}/${base}`] || {}).zh;
      if (zhT) partTitle = zhT;
      else if (fileIdx && fileIdx.zhH1[0]) partTitle = fileIdx.zhH1[0];
      else partTitle = t.title;
    } else {
      partTitle = t.title;
    }

    if (isPart) {
      lines.push(`## ${partTitle}`);
    } else {
      // standalone top-level node (e.g. inmem appendix A): give it its own heading
      lines.push(`## ${partTitle}`);
    }

    // chapters under a part
    const renderChapter = (ch) => {
      const cbase = ch.href.split('#')[0].replace(/\.html$/, '');
      const ci = idx[cbase];
      const official = officialNumber(ch.title);

      // chapter display title: zh -> translated H1 (or title table fallback, removing duplicate number)
      let label;
      let link;
      if (L) {
        const zhT = (TITLES_ZH[`${guide}/${cbase}`] || {}).zh;
        if (zhT) {
          // translation table entries already include the official number ("1 数据库内存简介")
          label = zhT;
        } else {
          let h1 = (ci && ci.zhH1[0]) || null;
          // inmem files lost their chapter H1; first heading is a section ("1.1 ...").
          const sectionLike = h1 && /^[0-9]+[.][0-9]/.test(h1);
          if (sectionLike) h1 = null;
          // remove leading number from H1 so official number rules
          const numMatch = h1 ? h1.match(/^([0-9]+|[A-Z])[.\s]+(.*)$/) : null;
          if (numMatch) h1 = numMatch[2];
          label = official ? `${official.num} ${h1 || official.rest}` : (h1 || ch.title);
        }
        link = `${cbase}${suffix}`;
      } else {
        label = ch.title;
        link = `${cbase}${suffix}`;
      }
      lines.push(`- [${label}](${link})`);

      // sections: for inmem the chapter H1 was lost in translation, so its
      // sections live at H1 level (e.g. "# 1.1 ...", "# A.1 ..."); for the other
      // guides sections are the file's H2. Use the heading list of the
      // toc's own language so anchors match that file.
      const sections =
        guide === 'inmem'
          ? (ci ? (L ? ci.zhH1 : ci.enH1).map((t) => ({ text: t, slug: githubSlug(t) })) : null)
          : L
            ? (ci && ci.zhH2.length ? ci.zhH2 : null)
            : (ci && ci.enH2.length ? ci.enH2 : null);

      if (sections && sections.length) {
        for (const s of sections) {
          lines.push(`  - [${s.text}](${cbase}${suffix}#${s.slug})`);
        }
      }
    };

    if (isPart) {
      for (const ch of t.children) renderChapter(ch);
    } else {
      // standalone node: its children are sections (e.g. A.1 ... A.9)
      const cbase = base;
      const ci = fileIdx;
      let sections;
      if (guide === 'inmem') sections = ci ? (L ? ci.zhH1 : ci.enH1).map((t) => ({ text: t, slug: githubSlug(t) })) : [];
      else if (L) sections = ci && ci.zhH2.length ? ci.zhH2 : [];
      else sections = ci && ci.enH2.length ? ci.enH2 : [];
      for (const s of sections) {
        lines.push(`  - [${s.text}](${cbase}${suffix}#${s.slug})`);
      }
    }
  }

  // ---- appendix group ----
  const appendix = tree.filter((t) => {
    const base = t.href.split('#')[0].replace(/\.html$/, '');
    return APPENDIX_BASES[guide].includes(base);
  });
  if (appendix.length) {
    lines.push('');
    lines.push(L ? '## 附录' : '## Appendix');
    for (const a of appendix) {
      const abase = a.href.split('#')[0].replace(/\.html$/, '');
      const ai = idx[abase];
      const label = (L ? APPENDIX_LABEL[abase].zh : APPENDIX_LABEL[abase].en) || a.title;
      let sections = null;
      if (EXPAND_APPENDIX.has(abase) && ai) {
        // Select the first sub-heading layer: if the file kept its page-title H1
        // (tgsql), subsections live at H2; if the page H1 was lost (tgdba/inmem),
        // the subsections were promoted to H1.
        if (L) {
          const useH2 = ai.zhH1.length === 1 && ai.zhH2.length > 0;
          sections = useH2 ? ai.zhH2 : ai.zhH1.map((t) => ({ text: t, slug: githubSlug(t) }));
        } else {
          const useH2 = ai.enH1.length === 1 && ai.enH2.length > 0;
          sections = useH2 ? ai.enH2 : ai.enH1.map((t) => ({ text: t, slug: githubSlug(t) }));
        }
      }
      lines.push(`- [${label}](${abase}${suffix})`);
      if (sections) {
        for (const s of sections) lines.push(`  - [${s.text}](${abase}${suffix}#${s.slug})`);
      }
    }
  }

  return lines.join('\n');
}

function main() {
  const report = [];
  for (const guide of GUIDES) {
    const html = fs.readFileSync(`raw/${guide}-toc.html`, 'utf8');
    const tree = parseTocHtml(html);
    const idx = buildFileIndex(guide);

    const name = BOOK_NAME[guide];
    const header = `# ${name.zh} — 目录\n\n> 本文档由 \`scripts/gen-toc.js\` 自动生成。\n\n`;
    const enHeader = `# ${name.en} — Table of Contents\n\n> Auto-generated by \`scripts/gen-toc.js\`.\n\n`;
    const zh = `${header}${renderLines(tree, guide, 'zh', idx)}\n`;
    const en = `${enHeader}${renderLines(tree, guide, 'en', idx)}\n`;

    fs.writeFileSync(`out/${guide}/toc.zh.md`, zh, 'utf8');
    fs.writeFileSync(`out/${guide}/toc.md`, en, 'utf8');
    const zhAnchors = (zh.match(/#[^)\s]+\)/g) || []).length;
    const enAnchors = (en.match(/#[^)\s]+\)/g) || []).length;
    report.push({ guide, zhChars: zh.length, enChars: en.length, zhAnchorLinks: zhAnchors, enAnchorLinks: enAnchors });
    console.log(`[ok] ${guide}: toc.zh.md (${zh.length}B, ${zhAnchors} anchor links), toc.md (${en.length}B, ${enAnchors} anchor links)`);
  }
  fs.writeFileSync('work/toc-report.json', JSON.stringify(report, null, 2));
}

main();