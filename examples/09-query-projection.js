'use strict';
// select, pluck, sort, limit, offset, count, exists and toSQL.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

for (let i = 1; i <= 6; i += 1) {
  db.set(`order:${i}`, { id: i, total: i * 25, status: i % 2 === 0 ? 'paid' : 'open' },
    { meta: { source: 'import' } });
}

console.log('default row shape:', JSON.stringify(db.query().where('key', 'order:1').first()));
console.log('select projects:', JSON.stringify(db.query().where('key', 'order:1').select('id', 'total').first()));
console.log('select meta:', JSON.stringify(db.query().where('key', 'order:1').select('meta').first()));
console.log('pluck returns bare values:', JSON.stringify(db.query().where('status', 'paid').pluck('total').get()));
console.log('sort by a value field:', JSON.stringify(db.query().sort('total', 'desc').pluck('id').get()));
console.log('sort by key:', JSON.stringify(db.query().sort('key', 'desc').limit(3).pluck('key').get()));
console.log('limit and offset:', JSON.stringify(db.query().sort('id').limit(2).offset(2).pluck('id').get()));
console.log('count ignores limit:', db.query().limit(1).count());
console.log('exists:', db.query().where('status', 'open').exists(), db.query().where('status', 'void').exists());

const compiled = db.query().where('status', 'paid').where('total', 'gte', 50).sort('total', 'desc').limit(10).offset(0);
console.log('SQL:', compiled.toSQL().sql);
console.log('params:', JSON.stringify(compiled.toSQL().params));

console.log('default limit is 100:', (() => {
  const big = new Qeed(':memory:', { sweeperInterval: 0 });
  for (let i = 0; i < 130; i += 1) big.set(`k:${i}`, i);
  const rows = big.query().get().length;
  big.close();
  return rows;
})());

console.log('rows come back as copies:', (() => {
  const row = db.query().where('key', 'order:1').first();
  row.value.total = 999999;
  return db.query().where('key', 'order:1').pluck('total').get()[0];
})());

db.close();
