'use strict';
// Two processes, one file: since 0.2.0 a read-modify-write holds the write lock for
// its whole span, so counters add up instead of overwriting each other.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-mp-'));
const file = path.join(dir, 'shared.sqlite');

const child = (mode) => `
  const Qeed = require('@na3san/qeed');
  const db = new Qeed(${JSON.stringify(file)}, { sweeperInterval: 0, busyTimeout: 10000 });
  for (let i = 0; i < 200; i += 1) {
    if (${JSON.stringify(mode)} === 'loose') db.inc('counter');
    else db.transaction(() => db.inc('counter'));
  }
  db.close();
`;

const run = (mode) => {
  const writer = new Qeed(file, { sweeperInterval: 0 });
  writer.set('counter', 0);
  writer.close();
  const started = Date.now();
  const kids = [0, 1].map(() => new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ['-e', child(mode)], { cwd: __dirname });
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('child exited ' + code))));
  }));
  return Promise.all(kids).then(() => {
    const check = new Qeed(file, { sweeperInterval: 0 });
    const value = check.get('counter');
    check.close();
    return { value, ms: Date.now() - started };
  });
};

run('loose').then((loose) => {
  console.log('200 + 200 bare inc() calls -> counter =', loose.value, 'in', loose.ms, 'ms');
  return run('transactional').then((tx) => {
    console.log('200 + 200 inc() inside transaction() -> counter =', tx.value, 'in', tx.ms, 'ms');
    console.log('expected value in both runs:', 400);
    const reader = new Qeed(file, { readonly: true, sweeperInterval: 0 });
    console.log('a reader in a third process sees:', reader.get('counter'));
    reader.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
}).catch((error) => {
  console.log('failed:', error.message);
  fs.rmSync(dir, { recursive: true, force: true });
});
