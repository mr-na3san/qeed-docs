'use strict';
// NDJSON export and import, with namespaces, prefixes and a rollback on bad input.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-dump-'));
const dump = path.join(dir, 'dump.ndjson');
const db = new Qeed(':memory:', { sweeperInterval: 0 });

db.set('user:1', { name: 'Ada' });
db.set('user:2', { name: 'Grace' });
db.set('blob', Buffer.from('binary payload'));
db.set('other', 1, { namespace: 'reports' });

const exported = db.export(dump);
console.log('export:', JSON.stringify({ count: exported.count, bytes: exported.bytes > 0 }));
console.log('lines in the file:', fs.readFileSync(dump, 'utf8').trim().split('\n').length);
console.log('first line:', fs.readFileSync(dump, 'utf8').split('\n')[0]);

const target = new Qeed(':memory:', { sweeperInterval: 0 });
console.log('import:', JSON.stringify(target.import(dump)));
console.log('imported binary survives:', Buffer.isBuffer(target.get('blob')), target.get('blob').toString());
console.log('imported other namespace:', target.get('other', { namespace: 'reports' }));

console.log('import again with overwrite false:', JSON.stringify(target.import(dump, { overwrite: false })));
console.log('import into a forced namespace:', JSON.stringify(target.import(dump, { namespace: 'archive' })));
console.log('archive keys:', target.keys({ namespace: 'archive' }).length);

const filtered = path.join(dir, 'users.ndjson');
const onlyUsers = db.export(filtered, { namespace: 'default', prefix: 'user:' });
console.log('prefix export count:', onlyUsers.count);

const broken = path.join(dir, 'broken.ndjson');
fs.writeFileSync(broken, '{"namespace":"default","key":"ok","type":"json","value":1}\n{"namespace":"default","key":\n');
const before = target.stats().keys;
try {
  target.import(broken);
} catch (error) {
  console.log('bad line:', error.code + ':', error.message);
}
console.log('whole import rolled back:', target.stats().keys === before);
console.log('the good line did not land:', target.has('ok') === false);

db.close();
target.close();
fs.rmSync(dir, { recursive: true, force: true });
