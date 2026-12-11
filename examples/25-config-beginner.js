'use strict';
// The two options a first project actually needs.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-config-'));
const db = new Qeed(path.join(dir, 'app.sqlite'), {
  namespace: 'app',      // every call defaults to this namespace
  sweeperInterval: 60000 // sweep expired rows once a minute
});

db.set('theme', 'dark');
db.set('session', { user: 1 }, { ttl: 60000 });
console.log('namespace:', db.namespace);
console.log('keys:', db.keys());
console.log('resolved options:', JSON.stringify(db.options));
console.log('everything else is a default:', db.options.maxValueSize === 1048576);
db.close();
fs.rmSync(dir, { recursive: true, force: true });
