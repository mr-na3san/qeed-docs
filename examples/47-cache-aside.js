const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'cache' });
const calls = [];

function expensive(id) {
  calls.push(id);
  return { id, answer: id * 2 };
}

function cached(id, ttl) {
  const hit = db.get(`report:${id}`);
  if (hit !== undefined) return hit;
  const value = expensive(id);
  db.set(`report:${id}`, value, { ttl });
  return value;
}

console.log('first', JSON.stringify(cached(7, 60_000)));
console.log('second', JSON.stringify(cached(7, 60_000)));
console.log('computed', calls.length, 'times for two reads');
console.log('keys in the cache', db.keys().length);

db.delete('report:7');
console.log('after invalidating', JSON.stringify(cached(7, 60_000)), 'computed', calls.length, 'times');

db.close();
