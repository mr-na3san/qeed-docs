'use strict';
// set, get, has, delete, clear and ensure, with the exact shape of each return value.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'app', sweeperInterval: 0 });

const written = db.set('user:1', { name: 'Ada' });
console.log('set ->', JSON.stringify(written));
console.log('set on an existing key ->', JSON.stringify(db.set('user:1', { name: 'Ada L' })));

console.log('get ->', JSON.stringify(db.get('user:1')));
console.log('get missing ->', db.get('nobody'));
console.log('has ->', db.has('user:1'), db.has('nobody'));

console.log('delete ->', db.delete('user:1'), 'then', db.delete('user:1'));

db.set('a', 1);
db.set('b', 2);
db.set('c', 3, { namespace: 'other' });
console.log('clear ->', db.clear());
console.log('clear another namespace ->', db.clear({ namespace: 'other' }));
db.set('a', 1);
db.set('b', 2);
console.log('clear all ->', db.clear({ all: true }));

console.log('ensure writes ->', JSON.stringify(db.ensure('cfg', { a: 1 }, { ttl: 60000 })));
console.log('ensure keeps ->', JSON.stringify(db.ensure('cfg', { a: 9 })));
console.log('ensure with a bad key ->', (() => {
  try { db.ensure('', 1); } catch (error) { return error.code; }
})());

db.close();
