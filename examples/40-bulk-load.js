const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');

const rows = [];
for (let index = 0; index < 5000; index += 1) rows.push([`user:${index}`, { index, name: `user-${index}` }]);

const report = db.bulkLoad(rows);
console.log('count', report.count, 'skipped', report.skipped, 'mode', report.mode);
console.log('keys', db.stats().keys);
console.log('one value', JSON.stringify(db.get('user:4999')));

const kept = db.bulkLoad([['user:0', { index: 0, name: 'replaced' }]], { overwrite: false });
console.log('overwrite false', kept.count, kept.skipped, JSON.stringify(db.get('user:0')));

const replaced = db.bulkLoad([['user:0', { index: 0, name: 'replaced' }]]);
console.log('overwrite true', replaced.count, JSON.stringify(db.get('user:0')));

db.close();
