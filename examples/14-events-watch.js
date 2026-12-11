'use strict';
// Events and watchers: what fires, in what order, and what a broken listener cannot do.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });
const log = [];

db.on('set', (payload) => log.push(`set ${payload.key} created=${payload.created} type=${payload.type}`));
db.on('delete', (payload) => log.push(`delete ${payload.key}`));
db.on('clear', (payload) => log.push(`clear ${payload.namespace} count=${payload.count}`));

db.set('a', 1);
db.set('a', 2);
db.delete('a');
db.delete('a');
db.set('b', 3);
db.clear();
console.log(log.join('\n'));

let once = 0;
db.once('set', () => { once += 1; });
db.set('x', 1);
db.set('x', 2);
console.log('once fired', once, 'time(s)');

const hits = [];
const stop = db.watch('user:*', (payload) => hits.push(payload.key));
db.set('user:1', 1);
db.set('users', 1);
db.set('user:2', 1);
stop();
db.set('user:3', 1);
console.log('watched keys:', JSON.stringify(hits));

const scoped = [];
db.watch('*', (payload) => scoped.push(`${payload.namespace}/${payload.key}`), { namespace: 'billing' });
db.set('invoice', 1, { namespace: 'billing' });
db.set('invoice', 1, { namespace: 'shipping' });
console.log('namespace-scoped watch:', JSON.stringify(scoped));

const errors = [];
db.on('error', (error) => errors.push(error.message));
db.on('set', () => { throw new Error('listener blew up'); });
db.set('still-written', 'yes');
console.log('a throwing listener cannot break a write:', db.get('still-written'), JSON.stringify(errors));

const expiries = [];
db.on('expire', (payload) => expiries.push(payload.count));
db.set('short', 1, { ttl: 20 });
setTimeout(() => {
  db.get('short');
  console.log('expire payloads:', JSON.stringify(expiries));

  try {
    db.watch('', () => {});
  } catch (error) {
    console.log('empty pattern:', error.code + ':', error.message);
  }
  try {
    db.watch('*'.repeat(1025), () => {});
  } catch (error) {
    console.log('1025-char pattern:', error.code + ':', error.message);
  }
  db.close();
}, 40);
