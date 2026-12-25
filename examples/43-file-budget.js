const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-budget-'));
const file = path.join(dir, 'budget.sqlite');

const db = new Qeed(file, { maxFileBytes: 200_000 });
const before = db.fileBudget();
console.log('limit', before.limit, 'maxPages', before.maxPages, 'remaining starts above zero', before.remaining > 0);

let written = 0;
try {
  for (; written < 20_000; written += 1) db.set(`key${written}`, { text: 'x'.repeat(200) });
} catch (error) {
  console.log('stopped', error.code, error.details.reason);
}
console.log('wrote', written, 'rows');
console.log('remaining now', db.fileBudget().remaining);
console.log('file size under limit', fs.statSync(file).size <= 200_000);
console.log('still readable', db.get('key0').text.length);

db.close();
fs.rmSync(dir, { recursive: true, force: true });
