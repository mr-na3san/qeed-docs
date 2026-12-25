'use strict';
// A resolver map over the store: reads answer null rather than throwing, and a
// bad argument throws so GraphQL reports it as a field error.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');
const { createResolvers } = require('@na3san/qeed/graphql');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-graphql-'));
const db = new Qeed(path.join(dir, 'app.sqlite'));
const resolvers = createResolvers(db, { namespace: 'app' });

console.log('set:', JSON.stringify(resolvers.Mutation.set({}, { key: 'user:1', value: { id: 1, name: 'ada' } })));
resolvers.Mutation.set({}, { key: 'user:2', value: { id: 2, name: 'grace' } });
console.log('get:', JSON.stringify(resolvers.Query.get({}, { key: 'user:1' })));
console.log('a missing key answers null:', resolvers.Query.get({}, { key: 'user:9' }));

console.log('list:', JSON.stringify(resolvers.Query.list({}, { prefix: 'user:', limit: 2 })));
console.log('count:', resolvers.Query.count({}, { prefix: 'user:' }));

const other = { namespace: 'other' };
resolvers.Mutation.set({}, { key: 'user:1', value: 'in another namespace' }, other);
console.log('the context namespace wins:', resolvers.Query.get({}, { key: 'user:1' }, other));
console.log('and the default namespace is untouched:', JSON.stringify(resolvers.Query.get({}, { key: 'user:1' })));

console.log('delete:', resolvers.Mutation.delete({}, { key: 'user:2' }), 'again:', resolvers.Mutation.delete({}, { key: 'user:2' }));

try {
  resolvers.Query.get({}, {});
} catch (error) {
  console.log('a missing argument throws:', error.code);
}
try {
  resolvers.Query.list({}, { limit: 5000 });
} catch (error) {
  console.log('an out of range limit throws:', error.code);
}

db.close();
fs.rmSync(dir, { recursive: true, force: true });
