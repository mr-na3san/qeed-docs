// The package is CommonJS with an exports map, so ESM gets a default export.
import Qeed from '@na3san/qeed';

const db = new Qeed(':memory:', { sweeperInterval: 0 });
db.set('from', 'esm');
console.log('read through an ESM import:', db.get('from'));
console.log('version:', Qeed.version);
console.log('error classes:', typeof Qeed.errors.InvalidKeyError);
db.close();
