'use strict';
// Two handles in one process share invalidation. Two processes do not share a cache.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-handles-'));
const file = path.join(dir, 'shared.sqlite');

const first = new Qeed(file, { cacheEntries: 50, sweeperInterval: 0 });
const second = new Qeed(file, { cacheEntries: 5, sweeperInterval: 0 });

first.set('k', { from: 'first' });
console.log('second sees the first write:', JSON.stringify(second.get('k')));
second.set('k', { from: 'second' });
console.log('first sees the second write:', JSON.stringify(first.get('k')));
console.log('each handle keeps its own cache size:', first.cache.stats().maxEntries, second.cache.stats().maxEntries);

const noCache = new Qeed(file, { cacheEnabled: false, sweeperInterval: 0 });
noCache.set('counter', 0);
console.log('a cache-less handle still invalidates the others:', first.get('counter'));
noCache.inc('counter');
console.log('increment through the cache-less handle:', first.get('counter'));

first.close();
console.log('second still works after first.close():', JSON.stringify(second.get('k')));
second.close();

// A separate process is a separate cache. Nothing invalidates across processes.
const writer = new Qeed(file, { sweeperInterval: 0 });
writer.set('cross', 'before');
console.log('cached read:', writer.get('cross'));

execFileSync(process.execPath, ['-e', `
  const Qeed = require('@na3san/qeed');
  const db = new Qeed(${JSON.stringify(file)}, { sweeperInterval: 0 });
  db.set('cross', 'after');
  db.close();
`], { cwd: __dirname, stdio: 'pipe' });

console.log('same handle, cached read:', writer.get('cross'));
writer.cache.clear();
console.log('after clearing this process cache:', writer.get('cross'));
writer.close();

fs.rmSync(dir, { recursive: true, force: true });
