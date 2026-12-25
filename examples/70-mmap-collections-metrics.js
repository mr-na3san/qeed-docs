'use strict';
// Four 0.22.0 additions in one run: a memory-mapped file, the limits a container
// reports, a typed collection over a namespace, and metrics that outlive the
// process.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-022-'));
const file = path.join(dir, 'app.sqlite');
const db = new Qeed(file, { mmapSize: 64 * 1024 * 1024, metricsStore: true });

const mmap = db.mmap();
console.log('mmap asked for:', mmap.requested, 'granted a number:', typeof mmap.actual === 'number', 'active:', mmap.active);

const limits = db.containerLimits();
console.log('limits source is one of the three:', ['cgroup2', 'cgroup1', 'none'].includes(limits.source));
console.log('limits fields:', Object.keys(limits).sort().join(', '));
console.log('a memory limit is a number or null:', limits.memoryBytes === null || typeof limits.memoryBytes === 'number');
console.log('cache entries in use:', db.options.cacheEntries >= 100);

const users = db.collection('users', { shape: { id: 'number', name: 'string' } });
users.set('u:1', { id: 1, name: 'ada' });
users.set('u:2', { id: 2, name: 'grace' });
console.log('collection get:', JSON.stringify(users.get('u:1')));
console.log('collection count:', users.count());
console.log('collection keys:', users.keys().join(', '));
console.log('it is the same storage, under a namespace:', db.get('u:1') === undefined, db.get('u:1', { namespace: 'users' }).name);

try {
  users.set('u:3', { id: 'three', name: 'hopper' });
} catch (error) {
  console.log('a bad shape is refused:', error.code);
}
console.log('nothing was stored for it:', users.get('u:3') === undefined);

db.set('work', 1);
console.log('no snapshot before a flush:', db.storedMetrics() === null);
db.flushMetrics();
const snapshot = db.storedMetrics();
console.log('after a flush, counters are stored:', Object.keys(snapshot.metrics.counters).length > 0);
console.log('and the snapshot has a time:', typeof snapshot.at === 'number');
db.close();

const reopened = new Qeed(file);
console.log('after close, the stored snapshot is still there:', reopened.storedMetrics() !== null);
console.log('and the collection still has its two rows:', reopened.collection('users').count());
reopened.close();
fs.rmSync(dir, { recursive: true, force: true });
