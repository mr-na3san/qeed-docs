'use strict';
// What the read cache is actually worth, measured on this machine.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-cachebench-'));
const file = path.join(dir, 'bench.sqlite');

const seed = new Qeed(file, { sweeperInterval: 0 });
seed.transaction(() => {
  for (let i = 0; i < 50000; i += 1) {
    seed.set(`row:${i}`, { id: i, name: `row ${i}`, tags: ['a', 'b'], nested: { x: i % 10 } });
  }
});
seed.close();

function run(label, cacheOptions, reads, keyOf) {
  const db = new Qeed(file, Object.assign({ sweeperInterval: 0 }, cacheOptions));
  for (let i = 0; i < 1000; i += 1) db.get(keyOf(i));
  const started = process.hrtime.bigint();
  let sum = 0;
  for (let i = 0; i < reads; i += 1) sum += db.get(keyOf(i)).id;
  const ms = Number(process.hrtime.bigint() - started) / 1e6;
  const stats = db.cache.stats();
  db.close();
  console.log(
    label.padEnd(30),
    String(reads).padStart(7), 'reads',
    String(ms.toFixed(1)).padStart(8), 'ms',
    String(Math.round(reads / (ms / 1000))).padStart(9), 'reads/s',
    ' hitRate', String(stats.hitRate).padStart(6),
    ' sum', sum
  );
}

const hot = (i) => `row:${i % 500}`;
const cold = (i) => `row:${i % 50000}`;

run('hot keys, cache on (1000)', { cacheEntries: 1000 }, 200000, hot);
run('hot keys, cache off', { cacheEnabled: false }, 200000, hot);
run('cold keys, cache on (1000)', { cacheEntries: 1000 }, 50000, cold);
run('cold keys, cache off', { cacheEnabled: false }, 50000, cold);

fs.rmSync(dir, { recursive: true, force: true });
