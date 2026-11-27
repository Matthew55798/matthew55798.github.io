// Convert Oracle DITA HTML pages to Markdown, download images into out/.img
// Uses turndown with custom rules tailored to Oracle doc HTML.
const fs = require('fs');
const path = require('path');

const NM = 'C:/Users/Administrator/AppData/Local/npm-cache/_npx/1e7f6d9597241db0/node_modules';
const TurndownService = require(NM + '/turndown');
const { markdownTable } = require(NM + '/markdown-table');

const GUIDES = ['tgdba', 'inmem', 'tgsql'];
const BASE = 'https://docs.oracle.com/en/database/oracle/oracle-database/19';
const H = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function preprocess(html) {
  let s = html;
  const am = s.match(/<article[\s\S]*<\/article>/i);
  if (am) s = am[0];
  // strip header (docinfo) and notices
  s = s.replace(/<header[\s\S]*?<\/header>/gi, '');
  s = s.replace(/<div\s+class="notices"[\s\S]*?<\/div>/gi, '');
  // drop anchors
  s = s.replace(/<a\s+id="[^"]*"\s+name="[^"]*"\s*><\/a>/gi, '');
  s = s.replace(/<a\s+name="[^"]*"\s*><\/a>/gi, '');
  return s;
}

function makeTurndown(guide) {
  const td = new TurndownService({
    codeBlockStyle: 'fenced',
    fence: '```',
    bulletListMarker: '-',
    headingStyle: 'atx',
    hr: '---',
  });

  td.addRule('infobox', {
    filter: (node) => node.nodeName === 'DIV' && /infobox/.test(node.className || ''),
    replacement: (content) => {
      const inner = content.trim().replace(/\n{3,}/g, '\n\n');
      return '\n\n> ' + inner.replace(/\n/g, '\n> ') + '\n\n';
    },
  });

  td.addRule('notep1', {
    filter: 'p.notep1',
    replacement: (content) => '**' + content.trim() + '**',
  });
  td.addRule('examplename', {
    filter: 'p.examplename',
    replacement: (content) => '**' + content.trim() + '**',
  });
  td.addRule('tbltitle', {
    filter: 'p.tbltitle',
    replacement: (content) => '**' + content.trim() + '**',
  });
  td.addRule('tblcap', {
    filter: 'p.tblcap',
    replacement: (content) => '*' + content.trim() + '*',
  });
  td.addRule('figurecap', {
    filter: 'p.figurecap',
    replacement: (content) => '*' + content.trim() + '*',
  });

  // spans
  td.addRule('spanbold', { filter: 'span.bold', replacement: (c) => '**' + c + '**' });
  td.addRule('spanitalic', { filter: 'span.italic', replacement: (c) => '*' + c + '*' });
  td.addRule('spanbolditalic', { filter: 'span.bolditalic', replacement: (c) => '***' + c + '***' });
  td.addRule('spanq', { filter: 'span.q', replacement: (c) => '*' + c + '*' });
  td.addRule('spanxrefglossterm', { filter: 'span.xrefglossterm', replacement: (c) => '*' + c + '*' });
  td.addRule('spanuicontrol', { filter: 'span.uicontrol', replacement: (c) => '**' + c + '**' });
  td.addRule('spansynph', { filter: 'span.synph', replacement: (c) => '`' + c + '`' });

  // code-ish
  td.addRule('ttkbd', { filter: ['tt', 'kbd'], replacement: (c) => '`' + c + '`' });
  td.addRule('sup', { filter: 'sup', replacement: (c) => '^' + c + '^' });
  td.addRule('sub', { filter: 'sub', replacement: (c) => '~' + c + '~' });

  // pre with language
  td.addRule('preLang', {
    filter: (node) => node.nodeName === 'PRE' && node.getAttribute('lang'),
    replacement: (content, node) => {
      const lang = node.getAttribute('lang') || '';
      return '\n\n```' + lang + '\n' + node.textContent.trim() + '\n```\n\n';
    },
  });
  // pre without language -> plain fence
  td.addRule('prePlain', {
    filter: (node) => node.nodeName === 'PRE',
    replacement: (content, node) => {
      return '\n\n```\n' + node.textContent.trim() + '\n```\n\n';
    },
  });

  // tables
  td.addRule('table', {
    filter: 'table',
    replacement: (content, node) => {
      const trs = node.rows ? Array.from(node.rows) : [];
      if (!trs.length) return '';
      const rows = trs.map((tr) => {
        const cells = tr.cells ? Array.from(tr.cells) : [];
        return cells.map((cell) => {
          const inner = td.turndown(cell.innerHTML).trim().replace(/\s*\n\s*/g, ' ');
          return inner || ' ';
        });
      });
      const firstHasTh = trs[0] && Array.from(trs[0].cells || []).some((c) => /^TH$/i.test(c.nodeName));
      const headerRow = rows[0];
      const bodyRows = rows.slice(1);
      const width = Math.max(...rows.map((r) => r.length));
      const pad = (r) => [...r, ...Array(width - r.length).fill(' ')];
      const md = firstHasTh
        ? markdownTable([pad(headerRow), ...bodyRows.map(pad)])
        : markdownTable(rows.map(pad));
      return '\n\n' + md + '\n\n';
    },
  });

  // definition lists
  td.addRule('dl', {
    filter: 'dl',
    replacement: (content, node) => {
      const out = [];
      const kids = node.children ? Array.from(node.children) : [];
      for (let i = 0; i < kids.length; i++) {
        if (!/^DT$/i.test(kids[i].nodeName)) continue;
        const term = td.turndown(kids[i].innerHTML).trim();
        let def = '';
        if (i + 1 < kids.length && /^DD$/i.test(kids[i + 1].nodeName)) {
          def = td.turndown(kids[i + 1].innerHTML).trim();
        }
        out.push('**' + term + '**' + (def ? ' — ' + def : ''));
      }
      return '\n\n' + out.join('\n\n') + '\n\n';
    },
  });

  // links
  td.addRule('links', {
    filter: 'a',
    replacement: (content, node) => {
      const href = node.getAttribute('href');
      if (!href || href.startsWith('#')) return content;
      if (/\.html(?:#|$)/i.test(href)) {
        const target = href.replace(/\.html(?:#.*)?$/i, '.md');
        return '[' + content + '](' + target + ')';
      }
      return '[' + content + '](' + href + ')';
    },
  });

  // images
  td.addRule('images', {
    filter: 'img',
    replacement: (content, node) => {
      const src = node.getAttribute('src') || '';
      const base = src.replace(/^.*[\/\\]/, '');
      const alt = (node.getAttribute('alt') || node.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
      return '![alt=' + alt + '](.img/' + guide + '_' + base + ')';
    },
  });

  return td;
}

function postprocess(md) {
  let s = md;
  s = s.replace(/\n{3,}/g, '\n\n');
  // shift heading levels: first heading becomes '#'
  const lines = s.split('\n');
  let minLevel = 99;
  for (const l of lines) {
    const m = l.match(/^(#{1,6})\s/);
    if (m) minLevel = Math.min(minLevel, m[1].length);
  }
  if (minLevel >= 2 && minLevel <= 6) {
    const shift = 1 - minLevel; // make the smallest heading '#'
    s = lines.map((l) => l.replace(/^(#{1,6})(\s)/, (mm, h, sp) => '#'.repeat(h.length + shift) + sp)).join('\n');
  }
  s = s.replace(/\n{3,}/g, '\n\n');
  return s.trim() + '\n';
}

async function downloadImages(guide, names) {
  const imgDir = 'out/.img';
  fs.mkdirSync(imgDir, { recursive: true });
  let ok = 0, fail = 0;
  for (const name of names) {
    const out = path.join(imgDir, `${guide}_${name}`);
    if (fs.existsSync(out) && fs.statSync(out).size > 100) { ok++; continue; }
    const url = `${BASE}/${guide}/img/${name}`;
    for (let a = 1; a <= 3; a++) {
      try {
        const r = await fetch(url, { headers: H });
        if (r.status !== 200) throw new Error(`status ${r.status}`);
        const buf = Buffer.from(await r.arrayBuffer());
        fs.writeFileSync(out, buf);
        ok++;
        break;
      } catch (e) {
        if (a === 3) { console.log('IMG FAIL', url, e.message); fail++; }
        else await sleep(1200 * a);
      }
    }
  }
  console.log(`[${guide}] images ok=${ok} fail=${fail}`);
}

async function convertGuide(guide) {
  const dir = `raw/${guide}`;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.html'));
  const outDir = `out/${guide}`;
  fs.mkdirSync(outDir, { recursive: true });

  const imgNames = new Set();
  for (const f of files) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    const am = html.match(/<article[\s\S]*<\/article>/i);
    const seg = am ? am[0] : html;
    for (const mm of seg.matchAll(/<img[^>]*\bsrc="([^"]+)"/gi)) {
      imgNames.add(mm[1].replace(/^.*[\/\\]/, ''));
    }
  }
  await downloadImages(guide, [...imgNames]);

  const td = makeTurndown(guide);
  for (const f of files) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    const titleM = html.match(/<title>([\s\S]*?)<\/title>/i);
    const title = titleM ? titleM[1].trim().replace(/\s+/g, ' ') : f;
    const md = postprocess(td.turndown(preprocess(html)));
    const outFile = f.replace(/\.html$/i, '.md');
    fs.writeFileSync(path.join(outDir, outFile), md, 'utf8');
    console.log(`[${guide}] ${f} -> ${outFile} (${md.length} chars) title=${title}`);
  }
}

(async () => {
  const only = process.argv[2];
  for (const g of GUIDES) {
    if (only && g !== only) continue;
    await convertGuide(g);
  }
  console.log('ALL DONE');
})();
