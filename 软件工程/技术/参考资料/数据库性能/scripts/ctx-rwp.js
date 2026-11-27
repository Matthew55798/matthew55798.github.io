const fs = require('fs');
const en = fs.readFileSync('work/en-chunks/tgsql/improving-rwp-cursor-sharing__1.md', 'utf8').split('\n');
const zh = fs.readFileSync('work/zh-chunks/tgsql/improving-rwp-cursor-sharing__1.zh.md', 'utf8').split('\n');
console.log('--- EN 300..340 ---');
for (let i = 299; i < Math.min(340, en.length); i++) console.log(`${i + 1}: ${en[i]}`);
console.log('--- ZH 300..345 ---');
for (let i = 299; i < Math.min(345, zh.length); i++) console.log(`${i + 1}: ${zh[i]}`);