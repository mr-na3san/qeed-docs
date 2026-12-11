// Browser-free HTML checks: tag balance, duplicate ids, heading order, a11y basics,
// and that the search index covers every built page.
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const PAGES = ['index', 'installation', 'quick-start', 'configuration', 'query-builder', 'transactions', 'cache', 'api', 'advanced', 'faq'];

let problems = 0;
const fail = (page, msg) => { console.log(`  ${page}: ${msg}`); problems += 1; };

for (const slug of PAGES) {
  const html = readFileSync(join(ROOT, `${slug}.html`), 'utf8');
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<!doctype[^>]*>/i, '');

  const stack = [];
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  let m;
  while ((m = tagRe.exec(body)) !== null) {
    const [, closing, rawName, , selfClose] = m;
    const name = rawName.toLowerCase();
    if (VOID.has(name) || selfClose === '/') continue;
    if (closing) {
      const top = stack.pop();
      if (top !== name) {
        fail(slug, `closing </${name}> does not match <${top || 'nothing'}>`);
        break;
      }
    } else {
      stack.push(name);
    }
  }
  if (stack.length > 0) fail(slug, `unclosed tags: ${stack.join(', ')}`);

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) fail(slug, `duplicate ids: ${[...new Set(dupes)].join(', ')}`);

  const heads = [...html.matchAll(/<h([1-6])\b[^>]*>/g)].map((x) => Number(x[1]));
  const h1s = heads.filter((h) => h === 1).length;
  if (h1s !== 1) fail(slug, `expected exactly one h1, found ${h1s}`);
  for (let i = 1; i < heads.length; i += 1) {
    if (heads[i] - heads[i - 1] > 1) fail(slug, `heading jump h${heads[i - 1]} -> h${heads[i]}`);
  }
  const headingsWithoutId = [...html.matchAll(/<h[23](?![^>]*\sid=)[^>]*>/g)];
  if (headingsWithoutId.length) fail(slug, `${headingsWithoutId.length} h2/h3 without an id`);

  for (const img of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt=/.test(img[0])) fail(slug, 'img without alt');
  }
  for (const btn of html.matchAll(/<button\b[^>]*>(?:\s*)<\/button>/g)) {
    if (!/aria-label|title/.test(btn[0])) fail(slug, 'empty button without a label');
  }
  if (!/<html lang="[a-z-]+"/.test(html)) fail(slug, 'html element without lang');
  if (!/<meta name="description"/.test(html)) fail(slug, 'missing meta description');

  const pres = [...html.matchAll(/<pre class="code"([^>]*)>/g)];
  for (const pre of pres) if (!/data-lang="(js|bash|json|text)"/.test(pre[1])) fail(slug, 'code block without a data-lang');

  for (const src of ['assets/js/highlight.js', 'assets/js/search-index.js', 'assets/js/app.js']) {
    if (!html.includes(src)) fail(slug, `missing ${src}`);
  }
}

const indexSrc = readFileSync(join(ROOT, 'assets/js/search-index.js'), 'utf8');
const rows = JSON.parse(indexSrc.slice(indexSrc.indexOf('['), indexSrc.lastIndexOf(']') + 1));
const covered = new Set(rows.map((r) => r.slug));
for (const slug of PAGES) {
  const count = rows.filter((r) => r.slug === slug).length;
  if (count === 0) fail(slug, 'no search index entries');
  else console.log(`  search index: ${slug} -> ${count} sections`);
}
const missingAnchors = rows.filter((r) => r.anchor && !readFileSync(join(ROOT, `${r.slug}.html`), 'utf8').includes(`id="${r.anchor}"`));
if (missingAnchors.length) fail('search-index', `${missingAnchors.length} entries point at a missing anchor`);
if (covered.size !== PAGES.length) fail('search-index', `covers ${covered.size} of ${PAGES.length} pages`);

console.log(problems === 0 ? 'HTML and index checks passed' : `${problems} problems found`);
if (problems > 0) process.exitCode = 1;
