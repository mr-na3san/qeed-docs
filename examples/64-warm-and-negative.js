'use strict';
// Warming the cache before traffic, and caching the fact that a key is absent.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-cache-'));
const file = path.join(dir, 'app.sqlite');

const db = new Qeed(file, { cacheEntries: 1000, negativeCacheMs: 500 });
for (let index = 0; index < 50; index += 1) db.set(`session:${index}`, { index });
db.cache.clear();
console.log('cache entries before warm:', db.stats().cache.entries);
console.log('warm:', JSON.stringify(db.warmCache({ prefix: 'session:', limit: 20 })));
console.log('cache entries after warm:', db.stats().cache.entries);

console.log('first miss:', db.get('session:missing'));
console.log('second miss:', db.get('session:missing'));
console.log('negative hits:', db.metrics.snapshot().counters['cache.negativeHits']);

db.set('session:missing', 'now it exists');
console.log('after a write:', db.get('session:missing'));

db.close();
fs.rmSync(dir, { recursive: true, force: true });
