'use strict';
// rename, copy, move, touch, expire, persist, deleteMany, deletePrefix, setPath, swap, inspect and forEach.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'app', sweeperInterval: 0 });

db.set('draft', { title: 'Notes' }, { ttl: 60_000, meta: { owner: 'ada' } });
console.log('rename ->', db.rename('draft', 'live'), 'draft still there ->', db.has('draft'));
console.log('renamed value ->', JSON.stringify(db.get('live')));

db.set('backup', { title: 'Notes' });
console.log('copy ->', db.copy('live', 'snapshot'), 'both ->', db.has('live'), db.has('snapshot'));

db.set('refuse', 1);
console.log('rename onto a taken key ->', (() => {
  try {
    db.rename('live', 'refuse');
    return 'overwrote';
  } catch (error) {
    return error.code;
  }
})());
console.log('rename with overwrite ->', db.rename('live', 'refuse', { overwrite: true }));

console.log('move to another namespace ->', db.move('snapshot', 'archive'), 'here ->', db.has('snapshot'));
console.log('there ->', JSON.stringify(db.get('snapshot', { namespace: 'archive' })));

const info = db.inspect('refuse');
console.log('inspect ->', JSON.stringify({
  key: info.key,
  namespace: info.namespace,
  type: info.type,
  value: info.value,
  meta: info.meta,
  hasTtl: info.ttl > 0,
  timestamps: info.createdAt > 0 && info.updatedAt > 0
}));
console.log('touch ->', db.touch('refuse', 30_000), 'ttl now ->', db.inspect('refuse').ttl > 0);
console.log('persist ->', db.persist('refuse'), 'ttl now ->', db.inspect('refuse').ttl);

db.set('user:1', 'ada');
db.set('user:2', 'grace');
db.set('user:3', 'alan');
db.set('config', 'kept');
console.log('deleteMany ->', db.deleteMany(['user:1', 'user:2', 'missing']));
console.log('deletePrefix ->', db.deletePrefix('user:'));
console.log('keys left ->', JSON.stringify(db.keys()));

console.log('setPath ->', JSON.stringify(db.setPath('settings', 'db.host', 'localhost')));
console.log('setPath again ->', JSON.stringify(db.setPath('settings', 'db.port', 5432)));
console.log('stored ->', JSON.stringify(db.get('settings')));

db.set('left', 'L');
db.set('right', 'R');
console.log('swap ->', db.swap('left', 'right'), JSON.stringify([db.get('left'), db.get('right')]));

const seen = [];
db.forEach((value, key) => seen.push(key), { prefix: 'se' });
console.log('forEach ->', seen.length, JSON.stringify(seen.sort()));

db.close();
