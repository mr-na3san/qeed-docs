'use strict';
// What Qeed stores, what it refuses, and how values come back.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

db.set('object', { nested: { list: [1, 2, 3] }, flag: true, none: null });
db.set('array', [1, 'two', true, null]);
db.set('number', 42);
db.set('string', 'plain text');
db.set('binary', Buffer.from([0xde, 0xad, 0xbe, 0xef]));
db.set('when', new Date('2026-01-01T00:00:00.000Z'));

console.log('object:', JSON.stringify(db.get('object')));
console.log('array:', JSON.stringify(db.get('array')));
console.log('number:', db.get('number'), typeof db.get('number'));
console.log('binary is a Buffer:', Buffer.isBuffer(db.get('binary')));
console.log('binary bytes:', db.get('binary').toString('hex'));
console.log('date comes back as:', typeof db.get('when'), db.get('when'));

const copy = db.get('object');
copy.nested.list.push(99);
console.log('mutating a read does not touch the store:', JSON.stringify(db.get('object')));

for (const [label, value] of [
  ['NaN', NaN],
  ['Infinity', Infinity],
  ['undefined', undefined],
  ['function', () => 1],
  ['bigint', 10n],
  ['invalid Date', new Date('nope')],
  ['class instance', new Map()]
]) {
  try {
    db.set('bad', value);
    console.log(label, '-> stored (unexpected)');
  } catch (error) {
    console.log(label, '->', error.code + ':', error.message);
  }
}

const circular = { name: 'loop' };
circular.self = circular;
try {
  db.set('circular', circular);
} catch (error) {
  console.log('circular ->', error.code + ':', error.message);
}

let deep = { level: 0 };
for (let i = 1; i <= 70; i += 1) deep = { level: i, child: deep };
try {
  db.set('deep', deep);
} catch (error) {
  console.log('70 levels ->', error.code + ':', error.message);
}

db.close();
