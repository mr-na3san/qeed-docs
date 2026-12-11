'use strict';
// The sweeper: what it removes, what it announces, and how to drive it yourself.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { autoSweep: false });

const announced = [];
db.on('expire', (payload) => {
  announced.push({ count: payload.count, swept: payload.swept, keys: payload.keys.map((row) => row.key) });
});

for (let i = 0; i < 12; i += 1) db.set(`job:${i}`, { i }, { ttl: 20 });
db.set('permanent', true);
console.log('rows written:', db.stats().keys);

setTimeout(() => {
  console.log('expired but unswept:', db.stats().expired);
  console.log('visible keys:', db.keys().length);

  console.log('sweep(limit 5) removed:', db.database.sweep(5));
  console.log('after one limited sweep:', db.stats().keys, 'rows left,', db.stats().expired, 'expired');
  console.log('announced so far:', JSON.stringify(announced.map((a) => a.count)));

  console.log('second sweep removed:', db.database.sweep());
  console.log('after second sweep:', db.stats().keys, 'rows left,', db.stats().expired, 'expired');
  console.log('every announced key was really deleted:', announced.every((a) => a.count === a.swept));

  const total = announced.reduce((sum, a) => sum + a.count, 0);
  console.log('total keys announced:', total);
  db.close();
}, 60);
