const Qeed = require('@na3san/qeed');

const userKey = Qeed.keyTemplate('user/:id/:field', { id: 'int', field: 'string' });

console.log('built', userKey.build({ id: 42, field: 'name' }));
console.log('parsed', JSON.stringify(userKey.parse('user/42/name')));
console.log('a wrong type parses to', userKey.parse('user/abc/name'));
console.log('matches', userKey.matches('user/7/age'), userKey.matches('user/7'));

try {
  userKey.build({ id: '42', field: 'name' });
} catch (error) {
  console.log('build refuses a wrong type:', error.code);
}

const db = new Qeed(':memory:');
db.defineKeySchema(userKey.pattern, userKey.types);
db.set(userKey.build({ id: 7, field: 'name' }), 'Ada');
console.log('a built key passes the schema');

try {
  db.set('user/seven/name', 'Ada');
} catch (error) {
  console.log('a hand-written key does not:', error.code);
}

db.close();
