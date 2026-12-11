'use strict';
// Every operator, including the two that surprise people: ne and isNull.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

db.set('u1', { name: 'Ada', role: 'admin', age: 36, score: 91, profile: { city: 'Cairo' } });
db.set('u2', { name: 'Grace', role: 'user', age: 45, score: 78, profile: { city: 'Alex' } });
db.set('u3', { name: 'Linus', age: 30, score: 60 });
db.set('u4', { name: 'Margaret', role: null, age: 28, score: 99 });

const keys = (builder) => builder.pluck('key').get();

console.log('eq / =     :', keys(db.query().where('role', 'eq', 'admin')));
console.log('ne / !=    :', keys(db.query().where('role', 'ne', 'admin')));
console.log('gt / >     :', keys(db.query().where('age', 'gt', 36)));
console.log('gte / >=   :', keys(db.query().where('age', 'gte', 36)));
console.log('lt / <     :', keys(db.query().where('age', 'lt', 36)));
console.log('lte / <=   :', keys(db.query().where('age', 'lte', 36)));
console.log('in         :', keys(db.query().where('role', 'in', ['admin', 'user'])));
console.log('between    :', keys(db.query().where('score', 'between', [60, 91])));
console.log('like       :', keys(db.query().where('name', 'like', '%a%')));
console.log('isNull     :', keys(db.query().where('role', 'isNull')));
console.log('notNull    :', keys(db.query().where('role', 'notNull')));

console.log('ne is null-safe, so a missing field matches:', keys(db.query().where('role', 'ne', 'user')));

console.log('shorthand equality:', keys(db.query().where('name', 'Ada')));
console.log('symbol operators:', keys(db.query().where('age', '>', 30).where('score', '>=', 90)));
console.log('nested object path:', keys(db.query().where('profile.city', 'eq', 'Cairo')));
try {
  db.query().where('tags.0', 'eq', 'math');
} catch (error) {
  console.log('array index as a path:', error.code + ':', error.message);
}
console.log('row columns work too:', keys(db.query().where('key', 'like', 'u%').where('createdAt', 'gt', 0)));

for (const [label, fn] of [
  ['eq null', () => db.query().where('role', 'eq', null).get()],
  ['unknown operator', () => db.query().where('role', 'contains', 'a').get()],
  ['in with an empty array', () => db.query().where('role', 'in', []).get()],
  ['like with a number', () => db.query().where('role', 'like', 5).get()],
  ['field with a space', () => db.query().where('bad field', 1).get()],
  ['forbidden field', () => db.query().where('a.__proto__', 1).get()]
]) {
  try {
    fn();
    console.log(label, '-> no error');
  } catch (error) {
    console.log(label, '->', error.code + ':', error.message);
  }
}

db.close();
