const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');

const rows = [
  { team: 'core', score: 12, tag: 'pinned' },
  { team: 'core', score: 3, tag: 'plain' },
  { team: 'design', score: 7, tag: 'plain' },
  { team: 'ops', score: 20, tag: 'plain' },
  { team: 'ops', score: 2, tag: 'pinned' }
];
rows.forEach((row, index) => db.set(`key${index}`, row));

const grouped = db.query()
  .whereGroup((group) => group.where('team', 'eq', 'core').orWhere('team', 'eq', 'design'))
  .whereGroup((group) => group.where('score', 'gte', 10).orWhere('tag', 'eq', 'plain'))
  .get();
console.log('(core or design) and (score>=10 or pinned/plain)', grouped.map((row) => row.key).join(','));

const nested = db.query()
  .whereGroup((group) => group
    .where('team', 'eq', 'ops')
    .whereGroup((inner) => inner.where('score', 'lt', 5).orWhere('tag', 'eq', 'pinned')))
  .get();
console.log('ops and (score<5 or pinned)', nested.map((row) => row.key).join(','));

const either = db.query().where('team', 'eq', 'design').orWhereGroup((group) => group.where('tag', 'eq', 'pinned')).get();
console.log('design or pinned', either.map((row) => row.key).join(','));

try {
  db.query().whereGroup(() => {}).get();
} catch (error) {
  console.log('empty group', error.code);
}

db.close();
