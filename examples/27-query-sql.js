'use strict';
// The SQL every operator compiles to, and the parameters it binds.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'app', sweeperInterval: 0 });

const cases = [
  ['eq', () => db.query().where('age', 'eq', 30)],
  ['= (alias)', () => db.query().where('age', '=', 30)],
  ['== (alias)', () => db.query().where('age', '==', 30)],
  ['ne', () => db.query().where('age', 'ne', 30)],
  ['!= (alias)', () => db.query().where('age', '!=', 30)],
  ['<> (alias)', () => db.query().where('age', '<>', 30)],
  ['gt', () => db.query().where('age', 'gt', 30)],
  ['gte', () => db.query().where('age', 'gte', 30)],
  ['lt', () => db.query().where('age', 'lt', 30)],
  ['lte', () => db.query().where('age', 'lte', 30)],
  ['in', () => db.query().where('role', 'in', ['admin', 'user'])],
  ['between', () => db.query().where('score', 'between', [10, 20])],
  ['like', () => db.query().where('name', 'like', 'Ada%')],
  ['isNull', () => db.query().where('deletedAt', 'isNull')],
  ['notNull', () => db.query().where('deletedAt', 'notNull')],
  ['shorthand equality', () => db.query().where('age', 30)],
  ['column field', () => db.query().where('createdAt', 'gt', 0)],
  ['dot path', () => db.query().where('profile.city', 'eq', 'Cairo')],
  ['or group', () => db.query().where('a', 1).where('b', 2).orWhere('c', 3)],
  ['prefix', () => db.query().prefix('user:')],
  ['sort on a value field', () => db.query().sort('age', 'desc')],
  ['sort on a column', () => db.query().sort('updatedAt', 'asc')],
  ['two sorts', () => db.query().sort('age', 'desc').sort('name', 'asc')]
];

for (const [label, build] of cases) {
  const { sql, params } = build().toSQL();
  const start = sql.indexOf('WHERE');
  const end = sql.indexOf(' ORDER BY');
  console.log(label + ':');
  console.log('  ' + sql.slice(start, end));
  console.log('  params: ' + JSON.stringify(params.slice(2)));
}

const paged = db.query().where('age', 'gt', 1).limit(5).offset(10).toSQL();
console.log('limit and offset are bound too:');
console.log('  ' + paged.sql.slice(-46));
console.log('  ' + JSON.stringify(paged.params.slice(-2)));

db.close();
