// Runs every example and compares its output with the captured .out file that the
// site embeds. Numbers that change between runs (timings, sizes, timestamps) are
// normalised before comparing, so a structural change still fails the check.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const write = process.argv.includes('--write');
const normalise = (text) => text
  .replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, '<timestamp>')
  .replace(/\d+(\.\d+)?/g, '<n>')
  .replace(/\/tmp\/[^\s/]+/g, '<tmp>')
  .trim();

const files = readdirSync(join(ROOT, 'examples'))
  .filter((f) => f.endsWith('.js') || f.endsWith('.mjs'))
  .sort();

let ran = 0;
let mismatched = 0;
let failed = 0;

for (const file of files) {
  const stem = file.replace(/\.(js|mjs)$/, '');
  const outPath = join(ROOT, 'examples', `${stem}.out`);
  let stdout;
  try {
    stdout = execFileSync(process.execPath, [join(ROOT, 'examples', file)], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120000
    });
  } catch (error) {
    failed += 1;
    console.log(`FAIL  ${file}: exit ${error.status} ${String(error.stderr || '').split('\n')[0]}`);
    continue;
  }
  ran += 1;
  if (write) {
    writeFileSync(outPath, stdout);
    continue;
  }
  let expected = null;
  try { expected = readFileSync(outPath, 'utf8'); } catch { expected = null; }
  if (expected === null) {
    mismatched += 1;
    console.log(`MISS  ${file}: no captured output`);
  } else if (normalise(expected) !== normalise(stdout)) {
    mismatched += 1;
    console.log(`DIFF  ${file}`);
  }
}

console.log(`${ran} examples ran, ${failed} failed, ${mismatched} outputs differ`);
if (failed > 0 || mismatched > 0) process.exitCode = 1;
