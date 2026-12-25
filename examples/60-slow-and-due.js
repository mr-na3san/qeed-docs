'use strict';
// What is slow, and what is due: the slow operation log, a stats sample, and the
// write-ahead log as it stands.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-slow-'));
const file = path.join(dir, 'app.sqlite');
const db = new Qeed(file, { slowOpMs: 1 });

const entries = [];
for (let index = 0; index < 2000; index += 1) entries.push([`row:${index}`, { index, text: `value ${index}` }]);
db.mset(entries);

console.log('slow operations:', db.slowOps().map((record) => record.op).join(', '));
console.log('slow queries:', db.slowQueries().length);

const sample = db.sampleStats();
console.log('sample keys:', sample.keys, 'bytes over zero:', sample.bytes > 0);
console.log('history length:', db.statsHistory().length);

const busy = db.wal();
console.log('wal mode:', busy.mode, 'lagging:', busy.walBytes > 0, 'checkpoints:', busy.checkpoints);
db.optimize();
const clean = db.wal();
console.log('after optimize: lagging:', clean.walBytes > 0, 'checkpoints:', clean.checkpoints);

console.log('maintenance due:', db.maintenanceDue({ everyMs: 3600000 }).due);
db.runMaintenance();
console.log('maintenance due after a run:', db.maintenanceDue({ everyMs: 3600000 }).due);

db.close();
fs.rmSync(dir, { recursive: true, force: true });
