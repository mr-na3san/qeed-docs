'use strict';
// A feature flag client over the store: a default, an environment override, a
// percentage rollout that keeps a subject on the same side, and a kill switch.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Qeed = require('@na3san/qeed');
const { createFlags } = require('@na3san/qeed/flags');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qeed-flags-'));
const db = new Qeed(path.join(dir, 'app.sqlite'));
const flags = createFlags(db, { environment: 'production' });

flags.define('checkout-v2', { default: false, overrides: { production: true } });
flags.define('new-search', { rollout: 50 });

console.log('checkout-v2 in production:', flags.enabled('checkout-v2'));
console.log('checkout-v2 in staging:', createFlags(db, { environment: 'staging' }).enabled('checkout-v2'));

const subjects = ['user-1', 'user-2', 'user-3', 'user-4', 'user-5', 'user-6'];
const inside = subjects.filter((subject) => flags.enabled('new-search', subject));
console.log('new-search for', subjects.length, 'subjects:', inside.join(', '));
console.log('user-1 twice:', flags.enabled('new-search', 'user-1'), flags.enabled('new-search', 'user-1'));

flags.kill('checkout-v2');
console.log('after the kill switch:', flags.enabled('checkout-v2'));
flags.restore('checkout-v2');
console.log('after restore:', flags.enabled('checkout-v2'));

console.log('every flag for user-1:', JSON.stringify(flags.all('user-1')));
console.log('defined flags:', flags.names().join(', '));

try {
  flags.enabled('missing-flag');
} catch (error) {
  console.log('an undefined flag throws:', error.code);
}

const changes = [];
const stop = flags.onChange((change) => changes.push(`${change.name}:${change.killed ? 'killed' : 'set'}`));
flags.kill('new-search');
flags.forget('new-search');
stop();
flags.define('after-unsubscribe', { default: true });
console.log('changes seen:', changes.join(', '));

db.close();
fs.rmSync(dir, { recursive: true, force: true });
