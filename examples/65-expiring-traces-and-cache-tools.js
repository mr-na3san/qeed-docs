'use strict';
// Five tools that answer "what is about to expire", "what did this request do",
// "is the cache the right size", "are my statements being reused" and "how do I
// load a lot without holding it all in one transaction".
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-tools-'));
const db = new Qeed(path.join(dir, 'app.sqlite'), { cacheEntries: 100, onSpan: () => {} });

db.set('session:1', 'token', { ttl: 60_000 });
db.set('session:2', 'token', { ttl: 600_000 });
console.log('expiring inside two minutes:', db.expiring({ withinMs: 120_000 }).map((row) => row.key).join(', '));
console.log('everything with a ttl:', db.expiring().map((row) => row.key).join(', '));

db.withTrace('request-1', () => {
  db.set('traced', true);
  console.log('inside the trace:', db.traceId());
});
console.log('after the trace:', db.traceId());

for (let index = 0; index < 50; index += 1) db.get(`session:${index % 2 ? 1 : 2}`);
console.log('cache adjustment:', JSON.stringify(db.adaptCache({ targetHitRate: 0.9 })));

db.query().where('traced', 'eq', true).get();
db.query().where('traced', 'eq', true).get();
console.log('statement cache:', JSON.stringify(db.statementCache()));

const entries = [];
for (let index = 0; index < 100; index += 1) entries.push([`bulk:${index}`, index]);
db.mset(entries, { chunkSize: 25 });
console.log('bulk keys written:', db.keys({ prefix: 'bulk:', limit: 200 }).length);

db.close();
fs.rmSync(dir, { recursive: true, force: true });
