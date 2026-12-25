'use strict';
// Aggregates, grouping, filters, cursors and bulk writes on the query builder.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'app', sweeperInterval: 0 });

for (let index = 1; index <= 8; index += 1) {
  db.set(`user:0${index}`, {
    age: index * 10,
    name: `user${index}`,
    tags: index % 2 === 0 ? ['even', 'paid'] : ['odd'],
    team: index <= 4 ? 'a' : 'b'
  }, { meta: { tier: index <= 2 ? 'gold' : 'silver' } });
}

console.log('count ->', db.query().count());
console.log('between ->', db.query().whereBetween('age', 20, 40).count());
console.log('startsWith ->', db.query().where('name', 'startsWith', 'user').count());
console.log('endsWith ->', db.query().where('name', 'endsWith', '1').count());
console.log('has ->', db.query().where('tags', 'has', 'paid').count());
console.log('whereMeta ->', db.query().whereMeta('tier', 'eq', 'gold').count());
console.log('whereText ->', db.query().whereText('user3').count());
console.log('whereType ->', db.query().whereType('json').count());

console.log('aggregate ->', JSON.stringify(db.query().aggregate('age')));
console.log('sum ->', db.query().sum('age'), 'avg ->', db.query().avg('age'));
console.log('min ->', db.query().min('age'), 'max ->', db.query().max('age'));
console.log('groupBy ->', JSON.stringify(db.query().groupBy('team')));
console.log('groupBy minCount ->', JSON.stringify(db.query().groupBy('team', { minCount: 5 })));
console.log('distinct ->', JSON.stringify(db.query().distinct('team').sort()));
console.log('countDistinct ->', db.query().countDistinct('team'));

console.log('after ->', JSON.stringify(db.query().after('user:06').get().map((row) => row.key)));
console.log('map ->', JSON.stringify(db.query().limit(2).map((row) => row.key)));
let visited = 0;
console.log('each ->', db.query().each(() => { visited += 1; }), visited);
console.log('sample ->', db.query().sample(3).length);
console.log('nulls ->', JSON.stringify(db.query().sort('expiresAt', 'asc').nulls('last').limit(1).get().map((row) => row.key)));
console.log('explain rows ->', db.query().where('age', 'gt', 20).explain().length > 0);

console.log('projection ->', JSON.stringify(db.query().where('key', 'eq', 'user:02').select('tags.0', 'tags.1').first()));

console.log('updateAll ->', db.query().where('team', 'eq', 'a').updateAll({ seen: true }));
console.log('after update ->', db.query().where('seen', 'eq', true).count());
console.log('deleteAll ->', db.query().where('team', 'eq', 'b').deleteAll());
console.log('left ->', db.query().count());

db.close();
