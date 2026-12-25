const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');

const fixtures = {
  users: {
    ada: { name: 'Ada', role: 'admin' },
    grace: { name: 'Grace', role: 'engineer' }
  },
  flags: {
    'checkout-v2': { enabled: false, rollout: 0 },
    'search-rerank': { enabled: true, rollout: 50 }
  }
};

const first = db.seed(fixtures);
console.log('seeded', first.count, 'rows into', first.namespaces.join(', '));

const second = db.seed(fixtures, { overwrite: false });
console.log('second run wrote', second.count, 'and skipped', second.skipped);

db.seed({ flags: { 'checkout-v2': { enabled: true, rollout: 25 } } });
console.log('a flag can be changed on its own', JSON.stringify(db.get('checkout-v2', { namespace: 'flags' })));

console.log('users', db.keys({ namespace: 'users' }).join(','));

db.close();
