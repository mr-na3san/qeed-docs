'use strict';
// What Qeed does with a file it did not write: refuse, name the reason, never guess.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-bad-'));
const file = path.join(dir, 'good.sqlite');
const db = new Qeed(file, { sweeperInterval: 0 });
for (let i = 0; i < 200; i += 1) db.set(`row:${i}`, { i, pad: 'x'.repeat(40) });
db.close();

const attempt = (label, target) => {
  try {
    const handle = new Qeed(target, { sweeperInterval: 0 });
    console.log(label, '-> opened,', handle.stats().keys, 'keys');
    handle.close();
  } catch (error) {
    console.log(label, '->', error.code, JSON.stringify(error.details || {}));
  }
};

fs.writeFileSync(path.join(dir, 'garbage.sqlite'), 'definitely not a database');
attempt('random bytes', path.join(dir, 'garbage.sqlite'));

const truncated = path.join(dir, 'truncated.sqlite');
fs.copyFileSync(file, truncated);
fs.truncateSync(truncated, Math.floor(fs.statSync(truncated).size * 0.5));
attempt('truncated to half', truncated);

const foreign = path.join(dir, 'foreign.sqlite');
const better = require('better-sqlite3');
const raw = new better(foreign);
raw.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)');
raw.prepare('INSERT INTO notes (body) VALUES (?)').run('hello');
raw.close();
attempt('a SQLite file without a qeed table', foreign);

const wrongShape = path.join(dir, 'wrong.sqlite');
const raw2 = new better(wrongShape);
raw2.exec("CREATE TABLE qeed (namespace TEXT, key TEXT, type TEXT, meta TEXT, expires_at INTEGER, created_at INTEGER, updated_at INTEGER)");
raw2.exec("CREATE TABLE qeed_meta (name TEXT PRIMARY KEY, value TEXT)");
raw2.close();
attempt('a qeed table missing the value column', wrongShape);

const triggered = path.join(dir, 'triggered.sqlite');
const raw3 = new better(triggered);
raw3.exec(`CREATE TABLE qeed (namespace TEXT NOT NULL, key TEXT NOT NULL, value BLOB NOT NULL, type TEXT NOT NULL DEFAULT 'json', meta TEXT, expires_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (namespace, key)) WITHOUT ROWID`);
raw3.exec('CREATE TABLE qeed_meta (name TEXT PRIMARY KEY, value TEXT) WITHOUT ROWID');
raw3.exec("INSERT INTO qeed_meta VALUES ('schema_version', '1')");
raw3.exec("CREATE TRIGGER scrub AFTER INSERT ON qeed BEGIN UPDATE qeed SET value = 'scrubbed' WHERE key = new.key; END");
raw3.close();
attempt('a qeed table with a trigger', triggered);

const newer = path.join(dir, 'newer.sqlite');
fs.copyFileSync(file, newer);
const raw4 = new better(newer);
raw4.prepare("UPDATE qeed_meta SET value = '2' WHERE name = 'schema_version'").run();
raw4.close();
attempt('schema version from the future', newer);

console.log('the good file still opens:', (() => {
  const again = new Qeed(file, { sweeperInterval: 0 });
  const keys = again.stats().keys;
  again.close();
  return keys;
})());

fs.rmSync(dir, { recursive: true, force: true });
