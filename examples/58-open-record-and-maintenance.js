'use strict';
// What a handle can tell you about itself: how often the file has been opened, and
// whether maintenance is owed.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-record-'));
const file = path.join(dir, 'app.sqlite');

const first = new Qeed(file, { openRecord: true });
first.set('a', 1);
console.log('opens after the first handle:', first.openRecord().count);
first.close();

const second = new Qeed(file, { openRecord: true });
console.log('opens after the second:', second.openRecord().count);
console.log('last open was this process:', second.openRecord().lastOpenedBy.pid === process.pid);
console.log('due before any run:', second.maintenanceDue({ everyMs: 3600000 }).due);
const optimized = second.runMaintenance();
console.log('ran:', optimized.task, 'runs so far:', optimized.count);
console.log('due straight after:', second.maintenanceDue({ everyMs: 3600000 }).due);
const vacuumed = second.runMaintenance({ vacuum: true });
console.log('ran:', vacuumed.task, 'runs so far:', vacuumed.count);
second.close();

const reader = new Qeed(file, { readonly: true });
console.log('a read-only handle reads the record:', reader.openRecord().count);
console.log('runs it can see:', reader.maintenanceDue({ everyMs: 3600000 }).count);
reader.close();

fs.rmSync(dir, { recursive: true, force: true });
