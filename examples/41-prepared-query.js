const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');

for (let index = 0; index < 60; index += 1) db.set(`key${index}`, { team: ['core', 'design', 'ops'][index % 3], score: index });

const byTeam = db.prepareQuery((query, params) => query.where('team', 'eq', params.team).sort('score', 'desc').limit(2));

console.log('core', byTeam.all({ team: 'core' }).map((row) => row.value.score).join(','));
console.log('design', byTeam.all({ team: 'design' }).map((row) => row.value.score).join(','));
console.log('count', byTeam.count({ team: 'ops' }));
console.log('statements after three calls', db.preparedStatements());

const byPrefix = db.prepareQuery((query) => query.prefix('key1'));
byPrefix.all();
console.log('statements after a different shape', db.preparedStatements());
console.log('sql', byTeam.sql({ team: 'core' }).sql.replace(/\s+/g, ' ').slice(0, 60));

db.close();
