// Asserts no page scrolls horizontally at any target width, and grabs
// screenshots at the narrow and wide ends for a visual check.
// Run: node scripts/check-overflow.mjs [--shots <dir>]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'file://' + ROOT + '/';
const PAGES = [
  'index', 'installation', 'quick-start', 'configuration', 'query-builder',
  'transactions', 'cache', 'api', 'advanced', 'faq'
];
const WIDTHS = [1440, 1280, 1024, 768, 390];
const SHOT_WIDTHS = [1280, 390];
const shotArg = process.argv.indexOf('--shots');
const SHOT_DIR = shotArg > -1 ? resolve(process.argv[shotArg + 1]) : null;
if (SHOT_DIR) mkdirSync(SHOT_DIR, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu']
});
const page = await browser.newPage();

const failures = [];
const rows = [];
for (const width of WIDTHS) {
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
  for (const name of PAGES) {
    await page.goto(BASE + name + '.html', { waitUntil: 'load' });
    const m = await page.evaluate(() => {
      const de = document.documentElement;
      const vw = de.clientWidth;
      const clipped = (el) => {
        for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
          const ox = getComputedStyle(n).overflowX;
          if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true;
        }
        return false;
      };
      const culprits = [];
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.right > vw + 1 && !clipped(el)) {
          culprits.push(el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).trim().split(/\s+/).join('.') : ''));
        }
      }
      return {
        scrollWidth: de.scrollWidth,
        clientWidth: vw,
        culprits: [...new Set(culprits)].slice(0, 5)
      };
    });
    const ok = m.scrollWidth <= m.clientWidth + 1;
    rows.push({ width, name, ...m, ok });
    if (!ok) failures.push(`${width}px ${name}.html: scrollWidth ${m.scrollWidth} > clientWidth ${m.clientWidth} ${m.culprits.join(', ')}`);
  }
}

if (SHOT_DIR) {
  for (const width of SHOT_WIDTHS) {
    await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
    for (const name of ['index', 'api', 'installation']) {
      await page.goto(BASE + name + '.html', { waitUntil: 'load' });
      await page.screenshot({ path: `${SHOT_DIR}/${name}-${width}.png`, fullPage: false });
    }
  }
}

await browser.close();

const header = 'width  ' + PAGES.map((p) => p.slice(0, 12).padEnd(13)).join('');
console.log(header);
for (const width of WIDTHS) {
  const line = String(width).padEnd(7) + PAGES.map((name) => {
    const r = rows.find((x) => x.width === width && x.name === name);
    return (`${r.scrollWidth}/${r.clientWidth}`.padEnd(13));
  }).join('');
  console.log(line);
}
console.log('');
console.log(`pages: ${PAGES.length}  widths: ${WIDTHS.join(', ')}  checks: ${rows.length}  failures: ${failures.length}`);
for (const f of failures) console.log('FAIL ' + f);
if (failures.length === 0) console.log('OK: documentElement.scrollWidth <= clientWidth + 1 on every page at every width');
process.exit(failures.length === 0 ? 0 : 1);
