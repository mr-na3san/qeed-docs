'use strict';
// update, merge, inc, dec, push and pull.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

console.log('update missing ->', db.update('k', 1));
db.set('k', { a: 1 });
console.log('update existing ->', db.update('k', { a: 2 }), JSON.stringify(db.get('k')));

console.log('merge ->', JSON.stringify(db.merge('k', { b: 2 })));
console.log('merge into a missing key ->', JSON.stringify(db.merge('new', { ok: true })));

console.log('inc ->', db.inc('n'), db.inc('n', 10));
console.log('dec ->', db.dec('n', 3));
console.log('inc with a ttl on a new key ->', db.inc('window', 1, { ttl: 60000 }));

console.log('push ->', db.push('list', 'a'), db.push('list', ['b', 'c']));
console.log('pull value ->', db.pull('list', 'b'));
console.log('pull predicate ->', db.pull('list', (item) => item === 'c'));
console.log('pull on a missing key ->', db.pull('missing', 1));
console.log('list ->', JSON.stringify(db.get('list')));

for (const [label, fn] of [
  ['inc on text', () => { db.set('text', 'x'); db.inc('text'); }],
  ['push on an object', () => { db.set('obj', {}); db.push('obj', 1); }],
  ['merge an array', () => db.merge('list', [1])]
]) {
  try { fn(); } catch (error) { console.log(label, '->', error.code); }
}

db.close();
