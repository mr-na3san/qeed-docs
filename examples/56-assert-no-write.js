const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');
db.mset({ 'user:1': { team: 'core' }, 'user:2': { team: 'web' } });

db.assertNoWrite(() => db.query().where('team', 'eq', 'core').get());
console.log('a read path stays a read path');

try {
  db.assertNoWrite(() => db.set('sneaky', 1));
} catch (error) {
  console.log(error.code);
  console.log(error.message);
}

console.log('the write still happened:', db.get('sneaky'));
db.close();
