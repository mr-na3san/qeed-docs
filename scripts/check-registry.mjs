// Fails when the registry has a newer @na3san/qeed than the copy installed here.
//
// The site's version pill and every version string in the built pages come from the
// installed package, so a stale install silently ships a site that documents an older
// release. This turns remembering to reinstall into a check that runs with the build.
//
// The registry read needs the network. When it cannot be reached the script says so and
// passes, so an offline build still works; pass --strict to make an unreachable registry
// a failure as well.
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const strict = process.argv.includes('--strict');
const NAME = '@na3san/qeed';

const installed = JSON.parse(readFileSync(resolve(ROOT, 'node_modules', NAME, 'package.json'), 'utf8')).version;

const parse = (version) => {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(version).trim());
  if (match === null) return null;
  return { parts: [Number(match[1]), Number(match[2]), Number(match[3])], pre: match[4] || null };
};

const newer = (left, right) => {
  const a = parse(left);
  const b = parse(right);
  if (a === null || b === null) return false;
  for (let index = 0; index < 3; index += 1) {
    if (a.parts[index] !== b.parts[index]) return a.parts[index] > b.parts[index];
  }
  if (a.pre === b.pre) return false;
  if (a.pre === null) return true;
  if (b.pre === null) return false;
  return a.pre > b.pre;
};

let latest = null;
let failure = null;
try {
  const response = await fetch(`https://registry.npmjs.org/${NAME}/latest`, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) failure = `the registry answered ${response.status}`;
  else latest = (await response.json()).version;
} catch (error) {
  failure = error && error.message ? error.message : String(error);
}

if (latest === null) {
  const line = `registry check skipped: ${failure}. The site documents the installed ${NAME} ${installed}.`;
  if (strict) {
    console.error(line);
    process.exit(1);
  }
  console.warn(line);
  process.exit(0);
}

if (newer(latest, installed)) {
  console.error(
    `the registry has ${NAME} ${latest} and this folder installs ${installed}: run npm install ${NAME}@${latest}, then rebuild, so the site does not document an older release`
  );
  process.exit(1);
}

console.log(`registry check: installed ${installed}, registry ${latest}`);
