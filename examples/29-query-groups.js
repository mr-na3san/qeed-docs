'use strict';
// where() conditions AND together; each orWhere() starts a new OR group.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });
db.set('a', { status: 'open', priority: 9, team: 'core' });
db.set('b', { status: 'open', priority: 2, team: 'core' });
db.set('c', { status: 'closed', priority: 1, team: 'web' });
db.set('d', { status: 'open', priority: 1, team: 'web' });
db.set('e', { status: 'closed', priority: 8, team: 'core' });

const grouped = db.query()
  .where('status', 'open')
  .where('priority', 'gte', 5)
  .orWhere('team', 'web');

console.log('(open AND priority >= 5) OR team = web:', grouped.pluck('key').get());
console.log('the condition group as SQL:');
console.log('  ' + grouped.toSQL().sql.slice(grouped.toSQL().sql.indexOf('AND ((') + 5));

const andOnly = db.query().where('status', 'open').where('priority', 'gte', 5);
console.log('open AND priority >= 5:', andOnly.pluck('key').get());

const orFirst = db.query().orWhere('team', 'web');
console.log('a leading orWhere still starts one group:', orFirst.pluck('key').get());

db.close();
