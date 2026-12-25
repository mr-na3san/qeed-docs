'use strict';
// A transaction locks the file for one handle. A second handle waits, then gives up.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-tx-'));
const file = path.join(dir, 'app.sqlite');
const a = new Qeed(file, { sweeperInterval: 0, busyTimeout: 200 });
const b = new Qeed(file, { sweeperInterval: 0, busyTimeout: 200 });

a.set('outside:a', 1);
b.set('outside:b', 1);
console.log('outside a transaction both handles write:', a.has('outside:a'), b.has('outside:b'));

try {
  a.transaction(() => {
    a.set('inside:a', 1);
    b.set('inside:b', 1);
  });
} catch (error) {
  console.log('a write from the other handle inside the transaction:', error.code + ':', error.message);
}
console.log('the transaction handle rolled back:', a.has('inside:a') === false);
console.log('the other handle wrote nothing:', b.has('inside:b') === false);

a.set('shared', 'before');
console.log('cached read:', a.get('shared'));
try {
  a.transaction(() => {
    a.set('shared', 'inside');
    throw new Error('undo');
  });
} catch (error) {
  console.log('rolled back:', error.message);
}
console.log('the rollback cleared the cache, so the value is fresh:', a.get('shared'));

a.close();
b.close();
fs.rmSync(dir, { recursive: true, force: true });
