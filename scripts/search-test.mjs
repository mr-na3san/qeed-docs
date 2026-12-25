import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { startServer } from './search-server.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

if (!existsSync(join(ROOT, 'search.qeed'))) {
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'build-search-db.mjs')], { stdio: 'inherit' });
}

const started = await startServer({ port: 0 });
let failures = 0;
const check = (label, condition) => {
  console.log(`${condition ? 'ok  ' : 'FAIL'} ${label}`);
  if (!condition) failures += 1;
};

const health = await fetch(`${started.url}/health`).then((response) => response.json());
check('health reports indexed sections', health.ok === true && health.sections > 100);

const jsonb = await fetch(`${started.url}/search?q=jsonb`).then((response) => response.json());
check('jsonb finds the configuration page', jsonb.results.some((hit) => hit.page === 'configuration'));
check('every hit carries a url that points at a section', jsonb.results.every((hit) => /^[a-z0-9-]+\.html#[\w-]+$/.test(hit.url)));

const none = await fetch(`${started.url}/search?q=zzzznotaword`).then((response) => response.json());
check('a word nobody wrote finds nothing', none.count === 0);

const missing = await fetch(`${started.url}/search`).then((response) => response.status);
check('a missing q is a 400', missing === 400);

const limited = await fetch(`${started.url}/search?q=the&limit=3`).then((response) => response.json());
check('limit caps the page', limited.results.length <= 3);

const routed = await fetch(`${started.url}/nope`).then((response) => response.status);
check('an unknown path is a 404', routed === 404);

await started.close();
if (failures > 0) {
  console.error(`${failures} checks failed`);
  process.exit(1);
}
console.log('search endpoint checks passed');
