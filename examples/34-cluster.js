'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-cluster-'));
const file = path.join(dir, 'shared.sqlite');
const shared = new Qeed(file, { autoSweep: false, busyTimeout: 2000 });

const workerOne = shared.cluster('jobs', { nodeId: 'worker-1', lease: 5000 });
const workerTwo = shared.cluster('jobs', { nodeId: 'worker-2', lease: 5000 });

workerOne.join();
workerTwo.join();
console.log('members:', workerOne.members().map((member) => member.nodeId).join(', '));

const first = workerOne.campaign();
console.log('worker-1 campaigns:', JSON.stringify({ elected: first.elected, term: first.term, fence: first.fence }));
const second = workerTwo.campaign();
console.log('worker-2 campaigns:', JSON.stringify({ elected: second.elected, leader: second.leader.nodeId }));

const done = workerOne.write(() => shared.inc('jobs:done'), { kind: 'job-done' });
console.log('leader write:', JSON.stringify(done));

try {
  workerTwo.write(() => shared.inc('jobs:done'));
} catch (error) {
  console.log('follower write refused:', error.code);
}

const replica = new Qeed(':memory:').cluster('jobs', { nodeId: 'replica' });
const applied = replica.applyLog(workerOne.exportLog(), (entry) => entry.kind);
console.log('follower applied:', JSON.stringify(applied));

workerOne.resign();
const retry = workerTwo.campaign();
console.log('worker-2 takes over:', JSON.stringify({ term: retry.term, fence: retry.fence }));
try {
  workerOne.write(() => 1, { fence: first.fence });
} catch (error) {
  console.log('stale fence refused:', error.code);
}

console.log('status:', JSON.stringify(workerTwo.status()));

shared.close();
fs.rmSync(dir, { recursive: true, force: true });
