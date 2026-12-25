'use strict';
// Every constructor option, its default, and the effect you can observe.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:');
console.log('defaults:', JSON.stringify(db.options));
console.log('namespace is also a property:', db.namespace);
db.close();

const tuned = new Qeed(':memory:', {
  namespace: 'app',
  maxValueSize: 512,
  cacheEntries: 8,
  cacheEnabled: true,
  busyTimeout: 2500,
  sqliteCacheSize: -4000,
  journalMode: 'wal',
  synchronous: 'full',
  sweeperInterval: 0,
  autoSweep: false,
  readonly: false,
  fileMustExist: false
});
console.log('pragma busy_timeout:', tuned.database.db.prepare('PRAGMA busy_timeout').get().timeout);
console.log('pragma cache_size:', tuned.database.db.prepare('PRAGMA cache_size').get().cache_size);
console.log('pragma synchronous:', tuned.database.db.prepare('PRAGMA synchronous').get().synchronous);
console.log('in-memory files ignore journalMode:', tuned.database.db.prepare('PRAGMA journal_mode').get().journal_mode);
console.log('cache maxEntries:', tuned.cache.stats().maxEntries);

try {
  tuned.set('big', 'x'.repeat(600));
} catch (error) {
  console.log('maxValueSize 512 ->', error.code + ':', error.message);
}

const quiet = new Qeed(':memory:', { autoSweep: false });
console.log('autoSweep false leaves no timer:', quiet.database.sweeper === null);
quiet.close();

const noSweep = new Qeed(':memory:', { sweeperInterval: 0 });
console.log('sweeperInterval 0 leaves no timer:', noSweep.database.sweeper === null);
noSweep.close();

for (const [label, options] of [
  ['unknown option', { cacheEntrys: 10 }],
  ['maxValueSize 0', { maxValueSize: 0 }],
  ['cacheEntries -1', { cacheEntries: -1 }],
  ['sweeperInterval 500', { sweeperInterval: 500 }],
  ['journalMode memory', { journalMode: 'memory' }],
  ['synchronous maybe', { synchronous: 'maybe' }],
  ['namespace with a space', { namespace: 'two words' }],
  ['options as an array', []]
]) {
  try {
    const handle = new Qeed(':memory:', options);
    console.log(label, '-> accepted');
    handle.close();
  } catch (error) {
    console.log(label, '->', error.code + ':', error.message);
  }
}

const asFirstArgument = new Qeed({ namespace: 'no-file' });
console.log('options as the only argument:', asFirstArgument.namespace, asFirstArgument.database.file);
asFirstArgument.close();
