const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');

db.defineKeySchema('user/:id/:field', { id: 'int', field: 'string' });
db.defineKeySchema('order/:id', { id: /^ORD-\d+$/ });

db.set('user/42/name', 'Ada');
db.set('order/ORD-1001', { total: 20 });
console.log('accepted', db.get('user/42/name'), JSON.stringify(db.get('order/ORD-1001')));

try {
  db.set('user/abc/name', 'Ada');
} catch (error) {
  console.log('refused', error.code, error.details.segment, error.details.pattern);
}

db.set('anything/at/all', true);
console.log('a key that fits no schema passes', db.get('anything/at/all'));

console.log('schemas', db.keySchemas().join(' '));
console.log('removed', db.removeKeySchema('order/:id'), 'left', db.keySchemas().join(' '));

db.close();
