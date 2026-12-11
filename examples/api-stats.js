'use strict';
// stats, optimize and vacuum.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-stats-'));
const db = new Qeed(path.join(dir, 'app.sqlite'), { sweeperInterval: 0 });

db.set('a', { hello: 'world' });
db.set('b', 2, { namespace: 'other' });
db.get('a');
db.get('a');
db.get('missing');

const stats = db.stats();
console.log('whole database:', JSON.stringify({
  keys: stats.keys, bytes: stats.bytes, expired: stats.expired,
  oldestAt: typeof stats.oldestAt, newestAt: typeof stats.newestAt,
  schemaVersion: stats.schemaVersion, inMemory: stats.inMemory
}));
console.log('namespaces:', JSON.stringify(stats.namespaces));
console.log('scoped:', JSON.stringify(db.stats({ namespace: 'other' }).keys), 'key in "other"');
console.log('cache:', JSON.stringify(stats.cache));
console.log('counters:', JSON.stringify(stats.metrics.counters));
console.log('timings present:', typeof stats.metrics.timings === 'object');
console.log('uptime is a number:', typeof stats.metrics.uptimeMs === 'number');

console.log('optimize ->', db.optimize());
console.log('vacuum ->', db.vacuum());
console.log('data survives both ->', JSON.stringify(db.get('a')));

db.close();
fs.rmSync(dir, { recursive: true, force: true });
