const Qeed = require('@na3san/qeed');

function freshDatabase() {
  const db = new Qeed(':memory:');
  db.seed({
    users: { ada: { name: 'Ada', team: 'core' }, grace: { name: 'Grace', team: 'design' } },
    config: { theme: 'dark' }
  });
  return db;
}

const db = freshDatabase();

const readOnlyPath = db.assertNoWrite(() => db.query().whereMeta('user', 'eq', 'grace').count());
console.log('reading writes nothing', readOnlyPath >= 0);

try {
  db.assertNoWrite(() => db.set('surprise', 1));
} catch (error) {
  console.log('a write is caught', error.code, error.details.writes[0].type);
}

console.log('fixtures are there', db.get('ada', { namespace: 'users' }).name, db.get('theme', { namespace: 'config' }));

db.close();
