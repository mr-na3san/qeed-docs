'use strict';
// A Redis-style facade: the same commands and the same answers, over the store.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');
const { createRedisFacade } = require('@na3san/qeed/redis');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-redis-'));
const db = new Qeed(path.join(dir, 'app.sqlite'));
const r = createRedisFacade(db, { namespace: 'cache' });

console.log('ping:', r.ping());
console.log('set:', r.set('visits', 1), 'get:', r.get('visits'), 'missing:', r.get('nothing'));
console.log('incr:', r.incr('visits'), 'incrby 10:', r.incrby('visits', 10), 'decr:', r.decr('visits'));
console.log('exists:', r.exists('visits', 'nothing'), 'del:', r.del('visits'), 'del again:', r.del('visits'));

r.mset({ 'user:1': 'ada', 'user:2': 'grace' });
console.log('mget:', JSON.stringify(r.mget('user:1', 'user:2', 'user:3')));
console.log('keys:', r.keys('user:*').join(', '));

r.set('session', { token: 'abc' }, 60);
console.log('ttl of a key set with 60 seconds:', r.ttl('session'));
console.log('ttl of a key without one:', r.ttl('user:1'), 'of a missing key:', r.ttl('nothing'));
console.log('expire:', r.expire('user:1', 30), 'ttl now:', r.ttl('user:1'), 'persist:', r.persist('user:1'), 'ttl:', r.ttl('user:1'));

const [cursor, page] = r.scan(0, { count: 2 });
console.log('first page:', page.join(', '), 'cursor:', cursor);
console.log('dbsize:', r.dbsize(), 'flushdb removed:', r.flushdb(), 'dbsize now:', r.dbsize());

db.close();
fs.rmSync(dir, { recursive: true, force: true });
