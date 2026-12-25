'use strict';
// A write-heavy batch job: bigger page cache, patient locks, larger read cache.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-tuned-'));
const db = new Qeed(path.join(dir, 'batch.sqlite'), {
  namespace: 'batch',
  maxValueSize: 4 * 1024 * 1024,
  cacheEntries: 5000,
  busyTimeout: 15000,
  sqliteCacheSize: -16000,
  journalMode: 'wal',
  synchronous: 'normal',
  sweeperInterval: 0,
  autoSweep: false
});

console.log('cache_size pragma:', db.database.db.prepare('PRAGMA cache_size').get().cache_size, 'KiB');
console.log('busy_timeout pragma:', db.database.db.prepare('PRAGMA busy_timeout').get().timeout, 'ms');
console.log('journal_mode:', db.database.db.prepare('PRAGMA journal_mode').get().journal_mode);
console.log('sweeper running:', db.database.sweeper !== null);

db.transaction(() => {
  for (let i = 0; i < 2000; i += 1) db.set(`row:${i}`, { i, blob: 'x'.repeat(200) });
});
// No duration here: this page shows what the options do, and a millisecond count
// would be a different number on every machine. The Benchmarks page measures instead.
console.log('2000 writes in one transaction: committed');
console.log('rows:', db.stats().keys);
console.log('expired rows waiting (no sweeper):', db.stats().expired);

db.set('short', 1, { ttl: 10 });
const deadline = Date.now() + 30;
while (Date.now() < deadline) { /* wait */ }
console.log('expired but still in the file:', db.stats().expired);
console.log('manual sweep removed:', db.database.sweep());

db.close();
fs.rmSync(dir, { recursive: true, force: true });
