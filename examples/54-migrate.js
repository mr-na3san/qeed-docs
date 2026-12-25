const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');
db.mset({ 'user:1': { name: 'Ada' }, 'user:2': { name: 'Grace' } });

const first = db.migrate('add-roles', () => {
  for (const key of db.keys({ prefix: 'user:' })) {
    db.set(key, { ...db.get(key), role: 'member' });
  }
});
console.log('first run', JSON.stringify(first));

const again = db.migrate('add-roles', () => {
  throw new Error('this must not run');
});
console.log('second run', JSON.stringify(again));

const failed = (() => {
  try {
    db.migrate('broken', () => {
      db.set('user:1', { name: 'Ada', role: 'admin' });
      throw new Error('half way');
    });
  } catch (error) {
    return error.message;
  }
})();
console.log('a migration that throws:', failed);
console.log('its write was rolled back:', db.get('user:1').role);

const late = (() => {
  try {
    db.migrate('async-one', async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      db.set('late', 1);
    });
  } catch (error) {
    return error.message;
  }
})();
console.log('an async migration:', late);
setTimeout(() => {
  console.log('nothing wrote after the transaction:', db.get('late'));
  console.log('migrations that ran', db.migrations().map((row) => row.name).join(','));
  db.close();
}, 30);
