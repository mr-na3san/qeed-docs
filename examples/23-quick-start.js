'use strict';
// The end-to-end example: a tiny settings store with expiring sessions.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-app-'));
const db = new Qeed(path.join(dir, 'app.sqlite'), { namespace: 'app' });

// 1. Seed the defaults once. ensure() never overwrites a value the user changed.
const settings = db.ensure('settings', { theme: 'dark', locale: 'en', pageSize: 20 });
console.log('settings on first boot:', JSON.stringify(settings));

// 2. A session that expires on its own.
const session = db.set('session:42', { userId: 42, role: 'admin' }, { ttl: 60 * 60 * 1000 });
console.log('session expires at:', new Date(session.expiresAt).toISOString());

// 3. Change one setting without rewriting the rest.
db.merge('settings', { theme: 'light' });
console.log('after merge:', JSON.stringify(db.get('settings')));

// 4. Count something.
console.log('page views:', db.inc('metrics:pageViews'), db.inc('metrics:pageViews'));

// 5. Read back a list of sessions, newest first.
db.set('session:43', { userId: 43, role: 'user' }, { ttl: 60 * 60 * 1000 });
const sessions = db.query().prefix('session:').sort('key', 'desc').get();
console.log('sessions:', sessions.map((row) => `${row.key}=${row.value.role}`).join(', '));

// 6. Everything in one transaction, so a crash cannot leave half a batch.
db.transaction(() => {
  db.set('audit:1', { action: 'boot', at: '2026-12-11' });
  db.set('audit:2', { action: 'seed', at: '2026-12-11' });
});

// 7. Take a copy before the next deploy.
const copy = db.backup(path.join(dir, 'before-deploy.sqlite'));
console.log('backup verified:', copy.verified);

const report = db.stats();
console.log('keys:', report.keys, 'bytes:', report.bytes);
console.log('cache hit rate:', report.cache.hitRate);
db.close();
fs.rmSync(dir, { recursive: true, force: true });
