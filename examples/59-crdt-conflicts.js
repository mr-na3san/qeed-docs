'use strict';
// Two replicas write the same field while apart. After the merge, conflicts() says
// which write won and which one the merge discarded.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-conflicts-'));
const phone = new Qeed(path.join(dir, 'phone.sqlite')).crdt({ replicaId: 'phone' });
const laptop = new Qeed(path.join(dir, 'laptop.sqlite')).crdt({ replicaId: 'laptop' });

phone.doc('profile').set('name', 'Ada');
laptop.doc('profile').set('name', 'Grace');
phone.doc('profile').set('city', 'Cairo');
laptop.doc('profile').add('tags', 'work');

phone.sync(laptop);

console.log('value:', JSON.stringify(phone.doc('profile').value()));
const conflicts = phone.conflicts();
console.log('contested fields:', conflicts.map((entry) => entry.field).join(', '));
console.log('winner:', conflicts[0].winner.replica, JSON.stringify(conflicts[0].winner.value));
console.log('discarded:', conflicts[0].discarded.map((entry) => `${entry.replica} ${JSON.stringify(entry.value)}`).join(', '));

phone.compact();
console.log('after compaction:', phone.conflicts().length);
console.log('value is still:', phone.doc('profile').get('name'));

fs.rmSync(dir, { recursive: true, force: true });
