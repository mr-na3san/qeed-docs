'use strict';
// Pragmas, stats, optimize and vacuum: the knobs you touch on a busy file.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-tune-'));
const file = path.join(dir, 'app.sqlite');
const db = new Qeed(file, {
  journalMode: 'wal',
  synchronous: 'normal',
  busyTimeout: 5000,
  sqliteCacheSize: -2000,
  cacheEntries: 2000
});

for (let i = 0; i < 2000; i += 1) db.set(`item:${i}`, { i, label: `item ${i}`, tags: ['x', 'y'] });

const pragmas = db.database.db.prepare('PRAGMA journal_mode').get();
console.log('journal_mode:', pragmas.journal_mode);
console.log('synchronous:', db.database.db.prepare('PRAGMA synchronous').get().synchronous);
console.log('busy_timeout:', db.database.db.prepare('PRAGMA busy_timeout').get().timeout);
console.log('cache_size:', db.database.db.prepare('PRAGMA cache_size').get().cache_size);

const stats = db.stats();
console.log('stats:', JSON.stringify({
  keys: stats.keys, bytes: stats.bytes, expired: stats.expired,
  schemaVersion: stats.schemaVersion, inMemory: stats.inMemory, file: path.basename(stats.file)
}));
console.log('namespaces:', JSON.stringify(stats.namespaces));
console.log('cache:', JSON.stringify({ enabled: stats.cache.enabled, entries: stats.cache.entries, hitRate: stats.cache.hitRate }));
console.log('metrics:', JSON.stringify(stats.metrics.counters));

console.log('scoped stats:', JSON.stringify(db.stats({ namespace: 'default' }).keys));

const walBefore = fs.existsSync(`${file}-wal`) ? fs.statSync(`${file}-wal`).size : 0;
console.log('wal before checkpoint:', walBefore, 'bytes');
console.log('optimize:', db.optimize());
const walAfter = fs.existsSync(`${file}-wal`) ? fs.statSync(`${file}-wal`).size : 0;
console.log('wal after checkpoint:', walAfter, 'bytes');

for (let i = 100; i < 2000; i += 1) db.delete(`item:${i}`);
const sizeBefore = fs.statSync(file).size;
console.log('rows left:', db.stats().keys);
console.log('vacuum:', db.vacuum());
console.log('size right after vacuum:', fs.statSync(file).size, '(the rebuild is in the WAL)');
db.optimize();
console.log('size after the checkpoint:', fs.statSync(file).size, 'was', sizeBefore);
console.log('still healthy:', db.stats().keys, 'keys');

db.close();
fs.rmSync(dir, { recursive: true, force: true });
