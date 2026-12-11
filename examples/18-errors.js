'use strict';
// The error surface: one base class, stable codes, no SQL or file paths in messages.
const Qeed = require('@na3san/qeed');
const { QeedError, InvalidKeyError, InvalidValueError, ValidationError } = Qeed.errors;

const db = new Qeed(':memory:', { maxValueSize: 32, sweeperInterval: 0 });

const cases = [
  ['empty key', () => db.set('', 1)],
  ['key that is not a string', () => db.get(42)],
  ['key longer than 1024', () => db.set('k'.repeat(1025), 1)],
  ['NUL byte in a key', () => db.set('a\u0000b', 1)],
  ['value over maxValueSize', () => db.set('big', 'x'.repeat(64))],
  ['undefined value', () => db.set('u', undefined)],
  ['ttl of zero', () => db.set('t', 1, { ttl: 0 })],
  ['unknown option', () => new Qeed(':memory:', { nope: true })],
  ['bad namespace', () => db.set('k', 1, { namespace: 'not valid' })],
  ['bad operator', () => db.query().where('n', 'contains', 1).get()],
  ['null comparison', () => db.query().where('n', 'eq', null).get()],
  ['limit over the maximum', () => db.query().limit(20000).get()]
];

for (const [label, fn] of cases) {
  try {
    fn();
    console.log(label, '-> no error');
  } catch (error) {
    console.log(`${label} -> ${error.name} ${error.code} | ${error.message}`);
  }
}

try {
  db.set('', 1);
} catch (error) {
  console.log('instanceof QeedError:', error instanceof QeedError);
  console.log('instanceof InvalidKeyError:', error instanceof InvalidKeyError);
  console.log('instanceof ValidationError:', error instanceof ValidationError);
  console.log('as JSON for a log line:', JSON.stringify(error));
}

const db2 = new Qeed(':memory:');
db2.close();
try {
  db2.get('k');
} catch (error) {
  console.log('closed handle ->', error.code + ':', error.message);
}
console.log('error classes exported:', Object.keys(Qeed.errors).join(', '));
console.log('version:', Qeed.version);

db.close();
