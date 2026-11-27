// Quick single-page conversion test
const fs = require('fs');
const convert = require('./convert-lib.js');

(async () => {
  const md = await convert.convertPage('tgsql', 'introduction-to-sql-tuning.html');
  fs.writeFileSync('raw/test-output.md', md);
  console.log('written', md.length);
})();
