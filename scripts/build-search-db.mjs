import { readFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { PAGES } from './pages.mjs';

const require = createRequire(import.meta.url);
const Qeed = require('@na3san/qeed');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = join(ROOT, 'search.qeed');

const decode = (text) => text
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ')
  .trim();

function sections(html) {
  const found = [];
  const pattern = /<h([23])\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[23]\s+id="|<\/main>|$)/g;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    const title = decode(match[3]);
    const body = decode(match[4]);
    if (body.length < 20) continue;
    found.push({ anchor: match[2], title, text: `${title} ${body}` });
  }
  return found;
}

if (existsSync(TARGET)) rmSync(TARGET);
const db = new Qeed(TARGET, { fts: true });
let indexed = 0;
for (const page of PAGES) {
  const file = join(ROOT, `${page.slug}.html`);
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  const intro = decode((html.match(/<p class="lead">([\s\S]*?)<\/p>/) || [null, ''])[1]);
  if (intro.length > 20) {
    db.set(`${page.slug}#top`, { page: page.slug, anchor: 'top', title: page.title, text: `${page.title} ${intro}` });
    indexed += 1;
  }
  for (const section of sections(html)) {
    db.set(`${page.slug}#${section.anchor}`, { page: page.slug, anchor: section.anchor, title: section.title, text: section.text });
    indexed += 1;
  }
}
db.optimize();
const stats = db.stats();
db.close();
console.log(`search.qeed: ${indexed} sections from ${PAGES.length} pages, ${stats.bytes} bytes stored`);
