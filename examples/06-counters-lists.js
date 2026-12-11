'use strict';
// inc, dec, push and pull, and the numbers they return.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

console.log('inc on a missing key:', db.inc('visits'));
console.log('inc by 5:', db.inc('visits', 5));
console.log('dec by 2:', db.dec('visits', 2));
console.log('inc by -10:', db.inc('visits', -10));
console.log('stored value:', db.get('visits'));

db.set('temp', 0, { ttl: 60000 });
db.inc('temp');
console.log('inc keeps the existing expiry:', db.query().where('key', 'temp').select('expiresAt').get()[0].expiresAt !== null);

db.set('queue', ['job-1']);
console.log('push one:', db.push('queue', 'job-2'));
console.log('push several:', db.push('queue', ['job-3', 'job-4']));
console.log('queue:', JSON.stringify(db.get('queue')));
console.log('pull by value:', db.pull('queue', 'job-2'));
console.log('pull by predicate:', db.pull('queue', (item) => item.endsWith('4')));
console.log('queue now:', JSON.stringify(db.get('queue')));
console.log('pull on a missing key:', db.pull('nothing', 1));

db.set('objects', [{ id: 1 }, { id: 2 }, { id: 1 }]);
console.log('pull compares objects deeply:', db.pull('objects', { id: 1 }), JSON.stringify(db.get('objects')));

for (const [label, fn] of [
  ['inc on a string', () => { db.set('s', 'x'); db.inc('s'); }],
  ['push on an object', () => { db.set('o', {}); db.push('o', 1); }],
  ['pull on an object', () => { db.set('o2', {}); db.pull('o2', 1); }],
  ['inc past the safe range', () => { db.set('big', Number.MAX_SAFE_INTEGER); db.inc('big'); }],
  ['inc with a non-number amount', () => db.inc('visits', 'two')]
]) {
  try {
    fn();
    console.log(label, '-> no error');
  } catch (error) {
    console.log(label, '->', error.code + ':', error.message);
  }
}

db.close();
