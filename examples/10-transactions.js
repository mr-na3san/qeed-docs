'use strict';
// All or nothing, savepoints, and the two callbacks Qeed refuses.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });
db.set('account:a', 100);
db.set('account:b', 0);

const transfer = db.transaction(() => {
  db.dec('account:a', 30);
  db.inc('account:b', 30);
  return [db.get('account:a'), db.get('account:b')];
});
console.log('committed:', JSON.stringify(transfer));

try {
  db.transaction(() => {
    db.dec('account:a', 1000);
    throw new Error('insufficient funds');
  });
} catch (error) {
  console.log('thrown:', error.message);
}
console.log('rolled back:', db.get('account:a'));

db.transaction(() => {
  db.inc('log:outer');
  try {
    db.transaction(() => {
      db.inc('log:inner');
      throw new Error('inner failure');
    });
  } catch (error) {
    console.log('inner caught:', error.message);
  }
  db.inc('log:after');
});
console.log('savepoint kept the outer writes:', db.get('log:outer'), db.get('log:inner'), db.get('log:after'));

console.log('return value passes through:', db.transaction(() => 42));

try {
  db.transaction(async () => 1);
} catch (error) {
  console.log('async callback:', error.code + ':', error.message);
}

try {
  db.transaction(() => Promise.resolve(1));
} catch (error) {
  console.log('promise returned:', error.code + ':', error.message);
}

try {
  db.transaction('not a function');
} catch (error) {
  console.log('non-function:', error.code + ':', error.message);
}

try {
  db.transaction(() => db.vacuum());
} catch (error) {
  console.log('VACUUM inside a transaction:', error.code + ':', error.message);
}

console.log('still usable:', db.get('account:a'));
db.close();
