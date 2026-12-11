'use strict';
// Expiry: reads hide expired rows, the sweeper removes them later.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { autoSweep: false });
const expiries = [];
db.on('expire', (payload) => expiries.push(payload.keys.map((row) => row.key)));

db.set('otp', '123456', { ttl: 60 });
db.set('config', { theme: 'dark' });
const written = db.set('session', { user: 7 }, { ttl: 60 });

console.log('otp now:', db.get('otp'));
console.log('expires in ms:', written.expiresAt - Date.now());
console.log('stats.expired now:', db.stats().expired);

setTimeout(() => {
  console.log('otp after expiry:', db.get('otp'));
  console.log('has otp:', db.has('otp'));
  console.log('keys hide it:', db.keys());
  console.log('query hides it:', db.query().get().map((row) => row.key));
  console.log('but the row is still in the file:', db.stats().expired, 'expired rows');
  console.log('sweep removed:', db.database.sweep(), 'rows');
  console.log('expire events:', JSON.stringify(expiries));
  console.log('expired rows after sweep:', db.stats().expired);

  db.set('keep', 1, { ttl: 60 });
  db.set('keep', 2);
  const row = db.query().where('key', 'keep').select('expiresAt').get();
  console.log('set without ttl clears the expiry:', row[0].expiresAt === null);
  db.close();
}, 120);
