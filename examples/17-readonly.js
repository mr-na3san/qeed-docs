'use strict';
// A read-only handle: reads work, every write is refused before it reaches SQLite.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-ro-'));
const file = path.join(dir, 'app.sqlite');

const writer = new Qeed(file, { sweeperInterval: 0 });
writer.set('config', { theme: 'dark' });
writer.set('session', 1, { ttl: 30 });
writer.export(path.join(dir, 'dump.ndjson'));
writer.close();

const ro = new Qeed(file, { readonly: true, sweeperInterval: 0 });
console.log('read works:', JSON.stringify(ro.get('config')));
console.log('keys work:', ro.keys());
console.log('query works:', ro.query().where('key', 'config').count());
console.log('stats work:', ro.stats().keys);

for (const [label, fn] of [
  ['set', () => ro.set('config', { theme: 'light' })],
  ['delete', () => ro.delete('config')],
  ['clear', () => ro.clear()],
  ['ensure on a missing key', () => ro.ensure('new', 1)],
  ['update', () => ro.update('config', 1)],
  ['inc', () => ro.inc('session')],
  ['push', () => ro.push('queue', 1)],
  ['import', () => ro.import(path.join(dir, 'dump.ndjson'))],
  ['push onto a non-array value', () => ro.push('config', 1)],
  ['optimize', () => ro.optimize()],
  ['vacuum', () => ro.vacuum()]
]) {
  try {
    fn();
    console.log(label, '-> allowed');
  } catch (error) {
    console.log(label, '->', error.code);
  }
}

console.log('backup from a read-only handle:', ro.backup(path.join(dir, 'copy.sqlite')).verified);

const deadline = Date.now() + 60;
while (Date.now() < deadline) { /* wait for the ttl */ }
console.log('an expired row reads as missing:', ro.get('session'));
console.log('and is left in the file for the writer to sweep:', ro.stats().expired);
ro.close();

try {
  new Qeed(path.join(dir, 'missing.sqlite'), { readonly: true });
} catch (error) {
  console.log('readonly on a missing file:', error.code + ':', error.message);
}
try {
  new Qeed(path.join(dir, 'missing.sqlite'), { fileMustExist: true });
} catch (error) {
  console.log('fileMustExist:', error.code + ':', JSON.stringify(error.details));
}

fs.rmSync(dir, { recursive: true, force: true });
