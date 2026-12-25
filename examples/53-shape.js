const Qeed = require('@na3san/qeed');

const user = Qeed.shape({ name: 'string', age: 'int?', address: { city: 'string' } });

const db = new Qeed(':memory:');
db.defineSchema('user/*', user);

db.set('user/ada', { name: 'Ada', address: { city: 'London' } });
console.log('a valid user is stored');

try {
  db.set('user/grace', { age: 37, address: { city: 'New York' } });
} catch (error) {
  console.log('a missing field:', error.message);
}

try {
  db.set('user/linus', { name: 'Linus', age: 'old', address: { city: 'Portland' } });
} catch (error) {
  console.log('a wrong type:', error.message);
}

const order = Qeed.shape({ id: 'int', total: 'number', note: 'string|null' });
console.log('a good order returns', order({ id: 1, total: 9.5, note: null }));
console.log('a bad one returns', order({ id: '1', total: 9.5, note: null }));

db.close();
