'use strict';
// The operations surface: advice, backupReport, the three exports, restoreTo, refresh,
// reopen and optionsFromEnv.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-ops-'));
const file = path.join(dir, 'app.sqlite');

let db = new Qeed(file, { namespace: 'app', sweeperInterval: 0 });
db.set('a', { n: 1 }, { meta: { tier: 'gold' } });
db.set('b', { n: 2 }, { namespace: 'other' });

const advice = db.advice();
console.log('advice ->', JSON.stringify({ freePages: advice.freePages, liveKeys: advice.liveKeys, actions: advice.recommendations.map((entry) => entry.action) }));

const backup = path.join(dir, 'backup.sqlite');
db.backup(backup);
const report = db.backupReport(backup);
console.log('backupReport ->', JSON.stringify({ integrity: report.integrity, keys: report.keys, namespaces: report.namespaces.length }));

const csv = path.join(dir, 'out.csv');
console.log('exportCSV ->', JSON.stringify({ rows: db.exportCSV(csv).rows, lines: fs.readFileSync(csv, 'utf8').trim().split('\n').length }));

const sql = path.join(dir, 'dump.sql');
const dumped = db.dump(sql);
console.log('dump ->', JSON.stringify({ rows: dumped.rows, hasMeta: fs.readFileSync(sql, 'utf8').includes('qeed_meta') }));

const schema = path.join(dir, 'schema.sql');
console.log('exportSchema ->', JSON.stringify({ tables: db.exportSchema(schema).tables }));

const restored = Qeed.restoreTo(backup, path.join(dir, 'restored.sqlite'), { open: { namespace: 'app' } });
console.log('restoreTo ->', JSON.stringify(restored.get('a')));
restored.close();

const follower = new Qeed(file, { readonly: true, namespace: 'app' });
console.log('refresh before ->', follower.refresh());
db.set('a', { n: 3 });
console.log('refresh after ->', follower.refresh(), JSON.stringify(follower.get('a')));
follower.close();

const env = Qeed.optionsFromEnv({ QEED_NAMESPACE: 'work', QEED_FTS: '1', QEED_BUSY_TIMEOUT: '250' });
console.log('optionsFromEnv ->', JSON.stringify(env));

db.close();
db = Qeed.reopen(db);
console.log('reopen ->', db.namespace, db.get('a') !== undefined);
db.close();

fs.rmSync(dir, { recursive: true, force: true });
