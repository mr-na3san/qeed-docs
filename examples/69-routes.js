'use strict';
// Four routes for one resource, described rather than bound: a handler takes
// { params, query, body } and returns { status, body }, so any framework adapter
// is a few lines and this package depends on none of them.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');
const { createRoutes } = require('@na3san/qeed/routes');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-routes-'));
const db = new Qeed(path.join(dir, 'app.sqlite'));
const router = createRoutes(db, { resource: 'users', basePath: '/users', namespace: 'app' });

console.log('routes:', router.routes.map((route) => `${route.method} ${route.path}`).join(', '));

const call = (method, url, request = {}) => {
  const match = router.match(method, url);
  if (match === null) return `no route for ${method} ${url}`;
  const response = match.handler({ params: match.params, query: request.query, body: request.body });
  return `${response.status} ${JSON.stringify(response.body)}`;
};

console.log('create:', call('PUT', '/users/u:1', { body: { name: 'ada' } }));
console.log('replace:', call('PUT', '/users/u:1', { body: { name: 'ada lovelace' } }));
console.log('read:', call('GET', '/users/u:1'));
console.log('it is a plain key in the namespace:', JSON.stringify(db.get('u:1', { namespace: 'app' })));
console.log('read a missing key:', call('GET', '/users/u:9'));
console.log('write without a body:', call('PUT', '/users/u:2'));
console.log('bad limit:', call('GET', '/users', { query: { limit: '0' } }));
console.log('list:', call('GET', '/users', { query: { prefix: 'u:' } }));
console.log('delete:', call('DELETE', '/users/u:1'));
console.log('delete again:', call('DELETE', '/users/u:1'));
console.log('unrouted:', call('POST', '/users'));

db.close();
fs.rmSync(dir, { recursive: true, force: true });
