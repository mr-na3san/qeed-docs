'use strict';
// One file, several logical partitions, and how the default namespace applies.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'prod', sweeperInterval: 0 });

db.set('flag', true);
db.set('flag', false, { namespace: 'staging' });
db.set('flag', 'dev', { namespace: 'dev' });

console.log('default namespace:', db.namespace);
console.log('prod flag:', db.get('flag'));
console.log('staging flag:', db.get('flag', { namespace: 'staging' }));
console.log('dev flag:', db.get('flag', { namespace: 'dev' }));

console.log('prod keys:', db.keys());
console.log('staging keys:', db.keys({ namespace: 'staging' }));

console.log('stats per namespace:', JSON.stringify(db.stats().namespaces));

const removed = db.clear({ namespace: 'staging' });
console.log('cleared staging rows:', removed);
console.log('staging now empty:', db.keys({ namespace: 'staging' }).length === 0);
console.log('prod untouched:', db.get('flag'));

for (const bad of ['', 'has space', '-leading', 'x'.repeat(65)]) {
  try {
    db.set('k', 1, { namespace: bad });
    console.log(JSON.stringify(bad), '-> accepted');
  } catch (error) {
    console.log(JSON.stringify(bad), '->', error.code);
  }
}

db.close();
