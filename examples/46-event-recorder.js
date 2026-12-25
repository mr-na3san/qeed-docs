const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');

const recorder = db.record({ max: 5, types: ['set', 'delete'] });

for (let index = 0; index < 8; index += 1) db.set(`key${index}`, { index });
db.delete('key0');

console.log('kept', recorder.entries().length);
console.log('types', recorder.entries().map((entry) => entry.type).join(','));
console.log('counts', JSON.stringify(recorder.counts()));
console.log('oldest kept', recorder.entries()[0].payload.key);

recorder.clear();
console.log('after clear', recorder.entries().length, JSON.stringify(recorder.counts()));

db.set('key9', { index: 9 });
console.log('still attached', recorder.entries().length);

recorder.stop();
db.set('key10', { index: 10 });
console.log('after stop', recorder.entries().length);

db.close();
