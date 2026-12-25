'use strict';
// keys, values, entries and random: order, prefix, limit and offset.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });
for (const key of ['user:1', 'user:2', 'user:10', 'admin:1']) db.set(key, { key });

console.log('keys are sorted byte-wise:', JSON.stringify(db.keys()));
console.log('prefix is literal and case sensitive:', JSON.stringify(db.keys({ prefix: 'user:' })));
console.log('limit and offset:', JSON.stringify(db.keys({ limit: 2, offset: 1 })));
console.log('values follow key order:', JSON.stringify(db.values({ prefix: 'admin' })));
console.log('entries:', JSON.stringify(db.entries({ limit: 2 })));
console.log('random returns one entry:', Object.keys(db.random()).join(', '));
console.log('random on an empty namespace:', db.random({ namespace: 'empty' }));
console.log('uppercase sorts before lowercase:', JSON.stringify((() => {
  const d = new Qeed(':memory:', { sweeperInterval: 0 });
  for (const k of ['b', 'A', 'a', 'B']) d.set(k, 1);
  const keys = d.keys();
  d.close();
  return keys;
})()));

db.close();
