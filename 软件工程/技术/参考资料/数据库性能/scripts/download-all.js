// Download all pages for the three guides.
const fs = require('fs');
const path = require('path');

const GUIDES = {
  tgdba: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/tgdba',
  inmem: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/inmem',
  tgsql: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/tgsql',
};

const H = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const manifest = JSON.parse(fs.readFileSync('raw/manifest.json', 'utf8'));
  for (const entry of manifest) {
    const { guide, page } = entry;
    const dir = `raw/${guide}`;
    fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, page);
    if (fs.existsSync(out) && fs.statSync(out).size > 1000) continue;
    const url = `${GUIDES[guide]}/${page}`;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const r = await fetch(url, { headers: H });
        if (r.status !== 200) throw new Error(`status ${r.status}`);
        const buf = Buffer.from(await r.arrayBuffer());
        fs.writeFileSync(out, buf);
        console.log(`OK ${guide}/${page} ${buf.length}`);
        break;
      } catch (e) {
        console.log(`RETRY ${guide}/${page} (${attempt}): ${e.message}`);
        await sleep(1500 * attempt);
      }
    }
  }
  console.log('DONE');
}

main();
