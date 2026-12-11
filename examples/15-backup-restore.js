'use strict';
// Backup is a verified copy; restore swaps the file back in.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-backup-'));
const file = path.join(dir, 'app.sqlite');
const db = new Qeed(file, { sweeperInterval: 0 });

for (let i = 0; i < 500; i += 1) db.set(`row:${i}`, { i });
console.log('rows before backup:', db.stats().keys);

const report = db.backup(path.join(dir, 'backups', 'app-01.sqlite'));
console.log('backup report:', JSON.stringify({
  verified: report.verified, schemaVersion: report.schemaVersion, bytes: report.size
}));

try {
  db.backup(report.path);
} catch (error) {
  console.log('backup over an existing file:', error.code + ':', error.message);
}
console.log('overwrite works:', db.backup(report.path, { overwrite: true }).verified);

db.clear();
console.log('rows after clear:', db.stats().keys);

const restored = db.restore(report.path);
console.log('restore report:', JSON.stringify({ verified: restored.verified, bytes: restored.size }));
console.log('rows after restore:', db.stats().keys);
console.log('sample row after restore:', JSON.stringify(db.get('row:250')));
console.log('handle is still open and writable:', db.set('after', 'restore').created);

const memory = new Qeed(':memory:');
for (const [label, fn] of [
  ['backup of :memory:', () => memory.backup(path.join(dir, 'x.sqlite'))],
  ['restore of :memory:', () => memory.restore(report.path)]
]) {
  try {
    fn();
  } catch (error) {
    console.log(label, '->', error.code + ':', error.message);
  }
}
memory.close();

fs.writeFileSync(path.join(dir, 'garbage.sqlite'), 'this is not sqlite');
try {
  db.restore(path.join(dir, 'garbage.sqlite'));
} catch (error) {
  console.log('restore from a non-database:', error.code + ':', error.message);
}
console.log('database still readable after a failed restore:', db.stats().keys);

db.close();
fs.rmSync(dir, { recursive: true, force: true });
