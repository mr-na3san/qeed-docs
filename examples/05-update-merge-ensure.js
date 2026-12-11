'use strict';
// update, merge and ensure: the three ways to change or seed a key.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

console.log('update on a missing key:', db.update('missing', 1));

db.set('profile', { name: 'Ada', tags: ['math'] }, { ttl: 600000 });
const before = db.query().where('key', 'profile').select('expiresAt').get()[0].expiresAt;
console.log('update returns:', db.update('profile', { name: 'Ada Lovelace' }));
const after = db.query().where('key', 'profile').select('expiresAt').get()[0].expiresAt;
console.log('update keeps the expiry:', before === after);
console.log('profile:', JSON.stringify(db.get('profile')));

db.set('settings', { ui: { theme: 'dark', density: 'cozy' }, flags: ['a'], count: 1 });
console.log('merge returns the new value:', JSON.stringify(db.merge('settings', { ui: { density: 'compact' } })));
console.log('merge creates a missing key:', JSON.stringify(db.merge('fresh', { created: true })));
console.log('arrays are replaced, not concatenated:', JSON.stringify(db.get('settings').flags));

const input = { ui: { density: 'roomy' } };
db.merge('settings', input);
console.log('the object you pass in is not mutated:', JSON.stringify(input));

console.log('ensure writes when missing:', JSON.stringify(db.ensure('counter', { hits: 0 }, { ttl: 60000 })));
console.log('ensure keeps the existing value:', JSON.stringify(db.ensure('counter', { hits: 99 })));
console.log('ensure ttl only applies to the write:', db.query().where('key', 'counter').select('expiresAt').get()[0].expiresAt !== null);

try {
  db.merge('settings', [1, 2]);
} catch (error) {
  console.log('merge with an array:', error.code, '-', error.message);
}
db.set('list', [1, 2]);
try {
  db.merge('list', { a: 1 });
} catch (error) {
  console.log('merge into an array value:', error.code, '-', error.message);
}

db.close();
