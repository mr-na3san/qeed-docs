const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');
db.mset({ 'user:1': { name: 'Ada' }, 'user:2': { name: 'Grace' }, 'config:theme': { mode: 'dark' } });

const users = db.scope({ prefix: 'user:' });
console.log('keys the handle can see', users.keys().join(','));

try {
  users.get('config:theme');
} catch (error) {
  console.log('outside the prefix:', error.code);
}

try {
  users.mget(['user:1', 'config:theme']);
} catch (error) {
  console.log('a batch is checked too:', error.code);
}

const reader = db.scope({ prefix: 'user:', readonly: true });
console.log('a read-only handle reads', reader.get('user:1').name);

try {
  reader.set('user:3', { name: 'Linus' });
} catch (error) {
  console.log('a read-only handle refuses a write:', error.code);
}

try {
  users.query().prefix('config:');
} catch (error) {
  console.log('a query cannot widen the prefix:', error.code);
}

console.log('rows the scoped query returns', users.query().get().length);

db.close();
