'use strict';
// The read cache: hits, misses, invalidation and how to turn it off.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { cacheEntries: 3, sweeperInterval: 0 });

db.set('a', { v: 1 });
db.set('b', { v: 2 });
console.log('after two writes (writes fill the cache):', JSON.stringify(db.cache.stats()));

db.get('a');
db.get('a');
db.get('a');
console.log('after three reads of one key:', JSON.stringify(db.cache.stats()));

db.set('a', { v: 99 });
console.log('a write invalidates its own key:', db.get('a').v);

console.log('cache size is capped at cacheEntries:', (() => {
  for (let i = 0; i < 10; i += 1) db.set(`k${i}`, i);
  return db.cache.stats().entries + ' entries for maxEntries ' + db.cache.stats().maxEntries;
})());

const off = new Qeed(':memory:', { cacheEnabled: false, sweeperInterval: 0 });
off.set('x', 1);
off.get('x');
console.log('cache off:', JSON.stringify(off.cache.stats()));
console.log('reads still work:', off.get('x'));
off.close();

const zero = new Qeed(':memory:', { cacheEntries: 0, sweeperInterval: 0 });
console.log('cacheEntries 0 disables it too:', zero.cache.stats().enabled);
zero.close();

const timed = new Qeed(':memory:', { sweeperInterval: 0 });
timed.set('t', 1, { ttl: 40 });
timed.get('t');
console.log('a cached row expires from the cache:', (() => {
  const deadline = Date.now() + 60;
  while (Date.now() < deadline) { /* wait */ }
  return timed.get('t');
})());

console.log('counters from stats():', JSON.stringify(timed.stats().metrics.counters));
timed.close();

console.log('the cache is per handle, not global:', (() => {
  const a = new Qeed(':memory:', { cacheEntries: 10, sweeperInterval: 0 });
  const b = new Qeed(':memory:', { cacheEntries: 4, sweeperInterval: 0 });
  const sizes = [a.cache.stats().maxEntries, b.cache.stats().maxEntries];
  a.close();
  b.close();
  return JSON.stringify(sizes);
})());

db.close();
