'use strict';
// Two things a deploy script cares about: what a restore would do before it does
// it, and a clock you can move without waiting.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-restore-'));
const source = path.join(dir, 'app.sqlite');
const backup = path.join(dir, 'backup.sqlite');

let clock = 1_000_000;
const db = new Qeed(source, { now: () => clock });
db.set('customer:1', { name: 'Ada' }, { namespace: 'prod' });
db.set('draft:1', { name: 'Grace' }, { namespace: 'staging' });
db.backup(backup);
db.close();

const preview = Qeed.restoreTo(backup, path.join(dir, 'restored.sqlite'), { dryRun: true, remap: { prod: 'live' } });
console.log('dry run ok:', preview.ok, 'keys:', preview.keys, 'schema:', preview.schemaVersion);
console.log('namespaces it would create:', preview.namespaces.map((entry) => entry.namespace).join(', '));
console.log('target written:', fs.existsSync(path.join(dir, 'restored.sqlite')));

const restored = Qeed.restoreTo(backup, path.join(dir, 'restored.sqlite'), { remap: { prod: 'live' } });
console.log('restored namespaces:', restored.stats().namespaces.map((entry) => entry.namespace).join(', '));
restored.close();

const skews = [];
const timed = new Qeed(path.join(dir, 'timed.sqlite'), { now: () => clock, clockToleranceMs: 0 });
timed.events.on('clockSkew', (payload) => skews.push(payload));
timed.set('session', 'token', { ttl: 60_000 });
console.log('session alive:', timed.get('session'));
clock += 61_000;
console.log('session after the clock moved a minute:', timed.get('session'));
clock -= 120_000;
timed.set('after-a-wake', true);
console.log('skew noticed:', skews.length, 'backwards by:', skews[0].backwardsByMs);
timed.close();

fs.rmSync(dir, { recursive: true, force: true });
