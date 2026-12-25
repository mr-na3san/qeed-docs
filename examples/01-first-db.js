'use strict';
// Creates a database file, writes two keys, closes, and opens it again.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-first-'));
const file = path.join(dir, 'app.sqlite');

const db = new Qeed(file);
console.log('file exists as soon as the handle opens:', fs.existsSync(file));

db.set('greeting', 'hello');
db.set('user:1', { name: 'Ada', plan: 'pro' });

console.log('greeting:', db.get('greeting'));
console.log('user:1:', JSON.stringify(db.get('user:1')));
console.log('keys:', db.keys());
console.log('stats.keys:', db.stats().keys);

db.close();
console.log('file on disk:', fs.existsSync(file), fs.statSync(file).size, 'bytes');

const again = new Qeed(file, { readonly: true });
console.log('after reopen:', JSON.stringify(again.get('user:1')));
again.close();

fs.rmSync(dir, { recursive: true, force: true });
