'use strict';
// The query surface beyond filters: a deadline, the plan SQLite chose, and a
// saved query that lives in the file.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-query-'));
const db = new Qeed(path.join(dir, 'app.sqlite'));

const entries = [];
for (let index = 0; index < 30_000; index += 1) entries.push([`row:${index}`, { index, text: 'x'.repeat(40) }]);
db.mset(entries);

try {
  db.query().deadline(1).each(() => {});
  console.log('deadline: nothing thrown');
} catch (error) {
  console.log('deadline:', error.code, error.details.reason);
}

const plan = db.query().where('index', 'gte', 0).limit(10).plan();
console.log('plan steps:', plan.plan.length, 'estimate:', plan.estimate);

db.saveQuery('top', { filter: { index: { gte: 29_990 } }, sort: { field: 'index', direction: 'desc' }, limit: 3 });
console.log('saved:', db.savedQueries().map((entry) => entry.name).join(', '));
console.log('run:', db.runSavedQuery('top').map((row) => row.key).join(', '));
console.log('deleted:', db.deleteQuery('top'));

db.close();
fs.rmSync(dir, { recursive: true, force: true });
