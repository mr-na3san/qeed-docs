'use strict';
// The one performance decision every Qeed user makes: one write per key, or one transaction.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-batch-'));
const N = 5000;
const payload = (i) => ({ id: i, name: `user-${i}`, tags: ['a', 'b'], score: i % 100 });

const db = new Qeed(path.join(dir, 'batch.sqlite'), { cacheEntries: 500 });

const t0 = process.hrtime.bigint();
for (let i = 0; i < N; i += 1) db.set(`loose:${i}`, payload(i));
const looseMs = Number(process.hrtime.bigint() - t0) / 1e6;

db.clear();
const t1 = process.hrtime.bigint();
db.transaction(() => {
  for (let i = 0; i < N; i += 1) db.set(`batched:${i}`, payload(i));
});
const batchedMs = Number(process.hrtime.bigint() - t1) / 1e6;

console.log('one write per key :', looseMs.toFixed(1), 'ms', Math.round(N / (looseMs / 1000)), 'ops/s');
console.log('one transaction   :', batchedMs.toFixed(1), 'ms', Math.round(N / (batchedMs / 1000)), 'ops/s');
console.log('speed-up          :', (looseMs / batchedMs).toFixed(2) + 'x');
console.log('rows after both   :', db.stats().keys);

const t2 = process.hrtime.bigint();
db.transaction(() => {
  for (let i = 0; i < N; i += 1) {
    const row = db.get(`batched:${i}`);
    db.set(`batched:${i}`, { ...row, score: row.score + 1 });
  }
});
console.log('read+write batch  :', (Number(process.hrtime.bigint() - t2) / 1e6).toFixed(1), 'ms');

db.close();
fs.rmSync(dir, { recursive: true, force: true });
