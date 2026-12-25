'use strict';
// count, page, stat, getMeta and setMeta, plus reverse and glob scans.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'app', sweeperInterval: 0 });

for (let index = 1; index <= 9; index += 1) {
  db.set(`user:0${index}`, { name: `user${index}` }, { meta: { tier: index <= 3 ? 'gold' : 'silver' } });
}
db.set('other:1', 'kept');

console.log('count ->', db.count());
console.log('count prefix ->', db.count({ prefix: 'user:' }));
console.log('count match ->', db.count({ match: 'user:0[12]' }));

console.log('reverse keys ->', JSON.stringify(db.keys({ prefix: 'user:', limit: 3, reverse: true })));
console.log('glob keys ->', JSON.stringify(db.keys({ match: 'other:*' })));

let page = db.page({ prefix: 'user:', limit: 4 });
console.log('page 1 ->', JSON.stringify(page.entries.map((entry) => entry[0])), 'cursor ->', page.cursor, 'more ->', page.hasMore);
page = db.page({ prefix: 'user:', limit: 4, after: page.cursor });
console.log('page 2 ->', JSON.stringify(page.entries.map((entry) => entry[0])), 'cursor ->', page.cursor, 'more ->', page.hasMore);
page = db.page({ prefix: 'user:', limit: 4, after: page.cursor });
console.log('page 3 ->', JSON.stringify(page.entries.map((entry) => entry[0])), 'more ->', page.hasMore);

const info = db.stat('user:01');
console.log('stat ->', JSON.stringify({ type: info.type, bytes: info.bytes, metaBytes: info.metaBytes, hasTtl: info.ttl !== null }));
console.log('stat missing ->', db.stat('nope'));

console.log('getMeta ->', JSON.stringify(db.getMeta('user:01')));
console.log('setMeta ->', db.setMeta('user:01', { tier: 'platinum' }));
console.log('getMeta after ->', JSON.stringify(db.getMeta('user:01')));
console.log('value unchanged ->', JSON.stringify(db.get('user:01')));

db.close();
