// Runs every example and compares its output with the captured .out file that the
// site embeds.
//
// Every number in the captured output must match, so a wrong count, size or result
// in a page fails the check. Two things are allowed to move:
//
//   1. Values that are not reproducible run to run. Each example is run up to three
//      times; any number position that differs between those runs is masked on both
//      sides before comparing. Timings, remaining ttls and durations fall out here
//      without a hand-written rule.
//   2. Examples listed in VOLATILE below, whose numbers are not reproducible even
//      across three runs. For those the whole output is compared with every number
//      masked, which still catches a changed sentence or a changed line count but
//      not a changed number. Each entry says why it is there.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const write = process.argv.includes('--write');

// 04-ttl prints the milliseconds left on a ttl, which is already a few short by the
// time the line is written, so the last digit moves on every run.
// 16-export-import prints durationMs for a transaction that sometimes takes 0 ms and
// sometimes 1 ms, and skipped counts that follow it.
// 31-cache-bench prints hit ratios and timings from a hot loop, which vary by a few
// percent between runs on the same machine.
const VOLATILE = new Set(['04-ttl', '16-export-import', '31-cache-bench']);

const TIMESTAMP = /\d{4}-\d{2}-\d{2}T[\d:.]+Z/g;
const TMP = /\/tmp\/[^\s/]+/g;
const NUMBER = /\d+(?:\.\d+)?/g;

const flatten = (text) => text.replace(TIMESTAMP, 'T').replace(TMP, 'P').trim();
const skeleton = (text) => flatten(text).replace(NUMBER, '#');
const numbers = (text) => flatten(text).match(NUMBER) || [];
// Volatile examples print columns padded to a width the numbers set, so the spaces
// move with the numbers. Their comparison collapses runs of spaces as well.
const loose = (text) => skeleton(text).replace(/[ \t]+/g, ' ');

const files = readdirSync(join(ROOT, 'examples'))
  .filter((file) => file.endsWith('.js') || file.endsWith('.mjs'))
  .sort();

const runOnce = (file) => execFileSync(process.execPath, [join(ROOT, 'examples', file)], {
  cwd: ROOT,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
  timeout: 120000
});

let ran = 0;
let mismatched = 0;
let failed = 0;

for (const file of files) {
  const stem = file.replace(/\.(js|mjs)$/, '');
  const outPath = join(ROOT, 'examples', `${stem}.out`);
  let first;
  try {
    first = runOnce(file);
  } catch (error) {
    failed += 1;
    console.log(`FAIL  ${file}: exit ${error.status} ${String(error.stderr || '').split('\n')[0]}`);
    continue;
  }
  ran += 1;
  if (write) {
    writeFileSync(outPath, first);
    continue;
  }
  let expected = null;
  try { expected = readFileSync(outPath, 'utf8'); } catch { expected = null; }
  if (expected === null) {
    mismatched += 1;
    console.log(`MISS  ${file}: no captured output`);
    continue;
  }
  if (VOLATILE.has(stem)) {
    if (loose(expected) !== loose(first)) {
      mismatched += 1;
      console.log(`DIFF  ${file}: the output changed shape`);
    }
    continue;
  }
  if (skeleton(expected) !== skeleton(first)) {
    mismatched += 1;
    console.log(`DIFF  ${file}: the output changed shape`);
    continue;
  }
  const repeats = [];
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const again = runOnce(file);
      if (skeleton(again) === skeleton(first)) repeats.push(numbers(again));
    } catch {
      continue;
    }
  }
  const expectedNumbers = numbers(expected);
  const firstNumbers = numbers(first);
  const volatile = new Set();
  for (const run of repeats) {
    for (let index = 0; index < firstNumbers.length; index += 1) {
      if (firstNumbers[index] !== run[index]) volatile.add(index);
    }
  }
  const wrong = [];
  for (let index = 0; index < expectedNumbers.length; index += 1) {
    if (volatile.has(index)) continue;
    if (expectedNumbers[index] !== firstNumbers[index]) wrong.push(`${expectedNumbers[index]} -> ${firstNumbers[index]}`);
  }
  if (wrong.length > 0) {
    mismatched += 1;
    console.log(`DIFF  ${file}: ${wrong.slice(0, 3).join(', ')}`);
  }
}

console.log(`${ran} examples ran, ${failed} failed, ${mismatched} outputs differ`);
if (failed > 0 || mismatched > 0) process.exitCode = 1;
