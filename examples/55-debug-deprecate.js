const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { debug: true });
db.on('debug', ({ area, message }) => console.log('debug', area, '-', message));

db.set('user:1', { name: 'Ada' });
try {
  db.transaction(() => {
    db.set('user:2', { name: 'Grace' });
    throw new Error('no');
  });
} catch (error) {
  console.log('the transaction failed:', error.message);
}
db.close();

const useOldOption = Qeed.deprecate('options.cacheTtl', 'use cacheEntries instead');
useOldOption();
useOldOption();
console.log('counted', JSON.stringify(Qeed.deprecations()));
