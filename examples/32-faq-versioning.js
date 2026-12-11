'use strict';
// No schema: a version field inside the value, upgraded on read.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

// An old row, written before the shape changed.
db.set('user:1', { name: 'Ada', email: 'ada@example.com' });

function readUser(key) {
  const raw = db.get(key);
  if (raw === undefined) return undefined;
  if ((raw.v || 1) === 1) {
    const upgraded = { v: 2, name: raw.name, contact: { email: raw.email } };
    db.set(key, upgraded);
    return upgraded;
  }
  return raw;
}

console.log('read once (upgrades):', JSON.stringify(readUser('user:1')));
console.log('stored now:', JSON.stringify(db.get('user:1')));
console.log('read again (already v2):', JSON.stringify(readUser('user:1')));
console.log('missing keys stay missing:', readUser('user:404'));

db.close();
