// Builds the static Qeed docs site from src/pages fragments.
// - wraps each fragment in the shared shell (topbar, sidebar, pager, footer)
// - inlines real example source and real captured output from examples/
// - writes assets/js/search-index.js by parsing the generated pages
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const PAGES = [
  { slug: 'index', nav: 'Home', group: 'Getting started',
    title: 'Qeed: a synchronous key-value store for Node.js',
    desc: 'Qeed is a synchronous, transactional key-value store for Node.js, built on SQLite. One file, no server, no build step.' },
  { slug: 'installation', nav: 'Installation', group: 'Getting started',
    title: 'Installation', desc: 'Requirements, npm install, better-sqlite3 native build notes, and your first database file.' },
  { slug: 'quick-start', nav: 'Quick Start', group: 'Getting started',
    title: 'Quick Start', desc: 'A working end-to-end example, then the five things a beginner does first.' },
  { slug: 'configuration', nav: 'Configuration', group: 'Using Qeed',
    title: 'Configuration', desc: 'Every constructor option with its type, default and effect.' },
  { slug: 'query-builder', nav: 'Query Builder', group: 'Using Qeed',
    title: 'Query Builder', desc: 'Every method and operator, the SQL it compiles to, and what that means for indexes.' },
  { slug: 'transactions', nav: 'Transactions', group: 'Using Qeed',
    title: 'Transactions', desc: 'The synchronous model, savepoints, what is rejected and why, and batch write patterns.' },
  { slug: 'cache', nav: 'Cache System', group: 'Using Qeed',
    title: 'Cache System', desc: 'How the read cache works, how it is invalidated, its per-process scope, and when to turn it off.' },
  { slug: 'api', nav: 'API Reference', group: 'Reference',
    title: 'API Reference', desc: 'Every public method: signature, parameters, return value, throws, example.' },
  { slug: 'advanced', nav: 'Advanced Guide', group: 'Reference',
    title: 'Advanced Guide', desc: 'Backup and restore, NDJSON export and import, TTL sweeps, multi-process reality, tuning, corruption.' },
  { slug: 'faq', nav: 'FAQ', group: 'Reference',
    title: 'FAQ', desc: 'The questions developers actually ask, including what Qeed does not do.' }
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function codeBlock(file, caption, kind = 'code') {
  const text = readFileSync(join(ROOT, file), 'utf8').replace(/\s+$/, '');
  const lang = file.endsWith('.js') || file.endsWith('.mjs') ? 'js' : file.endsWith('.sh') ? 'bash' : 'text';
  const head = caption ? `<div class="block-label">${esc(caption)}</div>` : '';
  return `<figure class="snippet">${head}<pre class="code" data-lang="${lang}"><code>${esc(text)}</code></pre></figure>`;
}

function outputBlock(file, caption = 'Output') {
  const text = readFileSync(join(ROOT, file), 'utf8').replace(/\s+$/, '');
  return `<figure class="snippet output"><div class="block-label">${esc(caption)}</div><pre class="code" data-lang="text"><code>${esc(text)}</code></pre></figure>`;
}

function expand(body) {
  return body
    .replace(/\{\{code:([^|}]+)(?:\|([^}]*))?\}\}/g, (_, f, cap) => codeBlock(f.trim(), cap && cap.trim()))
    .replace(/\{\{out:([^|}]+)(?:\|([^}]*))?\}\}/g, (_, f, cap) => outputBlock(f.trim(), (cap && cap.trim()) || 'Output'))
    .replace(/\{\{mark:([a-z0-9-]+)\}\}/g, (_, id) => mark(id));
}

// One monogram, one place. Dropping assets/logo.png in hides it automatically.
function mark(suffix) {
  return `<span class="mark"><img class="logo-img" src="assets/logo.png" alt="" width="30" height="30" decoding="async"><svg class="logo-mark" viewBox="0 0 32 32" width="30" height="30" role="img" aria-label="Qeed"><defs><linearGradient id="qg-${suffix}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset=".55" stop-color="#7c3aed"/><stop offset="1" stop-color="#4c1d95"/></linearGradient></defs><rect width="32" height="32" rx="9.5" fill="url(#qg-${suffix})"/><circle cx="14.6" cy="13.8" r="6.9" fill="none" stroke="#0b0913" stroke-width="4.1"/><path d="M18.6 17.9 24.7 24" stroke="#0b0913" stroke-width="4.1" stroke-linecap="round"/></svg></span>`;
}

function sidebar(active) {
  let out = '';
  let group = '';
  for (const p of PAGES) {
    if (p.group !== group) {
      if (group) out += '</ul></div>';
      group = p.group;
      out += `<div class="nav-group"><div class="nav-group-title">${group}</div><ul class="nav-list">`;
    }
    const current = p.slug === active;
    out += `<li><a class="nav-link${current ? ' is-current' : ''}" href="${p.slug}.html"${current ? ' aria-current="page"' : ''}>${p.nav}</a></li>`;
  }
  return out + '</ul></div>';
}

function pager(slug) {
  const i = PAGES.findIndex((p) => p.slug === slug);
  const prev = i > 0 ? PAGES[i - 1] : null;
  const next = i < PAGES.length - 1 ? PAGES[i + 1] : null;
  const cell = (p, dir) => p
    ? `<a class="pager-link ${dir}" href="${p.slug}.html"><span class="pager-dir">${dir === 'prev' ? 'Previous' : 'Next'}</span><span class="pager-title">${p.nav}</span></a>`
    : '<span class="pager-link empty"></span>';
  return `<nav class="pager" aria-label="Page navigation">${cell(prev, 'prev')}${cell(next, 'next')}</nav>`;
}

function shell(page, body) {
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.slug === 'index' ? page.title : `${page.nav} · Qeed`}</title>
<meta name="description" content="${esc(page.desc)}">
<meta name="color-scheme" content="dark light">
<link rel="icon" type="image/png" href="assets/favicon.png">
<link rel="apple-touch-icon" href="assets/logo.png">
<link rel="stylesheet" href="assets/css/style.css">
</head>
<body data-page="${page.slug}">
<div class="progress" aria-hidden="true"><span class="progress-bar" id="progressBar"></span></div>
<header class="topbar">
  <button class="icon-btn menu-btn" id="menuBtn" aria-label="Open navigation" aria-expanded="false" aria-controls="sidebar"><span></span><span></span><span></span></button>
  <a class="brand" href="index.html">${mark('topbar')}<span class="brand-name">Qeed</span></a>
  <div class="topbar-actions">
    <button class="search-trigger" id="searchBtn" type="button" aria-label="Search the documentation"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.7 12.7 17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>Search</span><kbd>/</kbd></button>
    <button class="icon-btn" id="themeBtn" type="button" aria-label="Switch to light theme"><svg class="ico-moon" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><path d="M15.5 12.4A6.4 6.4 0 0 1 7.6 4.5 6.5 6.5 0 1 0 15.5 12.4Z" fill="currentColor"/></svg><svg class="ico-sun" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="currentColor"/><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 1.6v2.2M10 16.2v2.2M1.6 10h2.2M16.2 10h2.2M3.9 3.9l1.6 1.6M14.5 14.5l1.6 1.6M16.1 3.9l-1.6 1.6M5.5 14.5l-1.6 1.6"/></g></svg></button>
    <a class="ghost-link" href="https://github.com/mr-na3san/qeed">GitHub</a>
  </div>
</header>
<div class="scrim" id="scrim" hidden></div>
<div class="shell">
  <aside class="sidebar" id="sidebar" aria-label="Documentation navigation">
    <div class="sidebar-inner">
      <div class="sidebar-brand">${mark('sidebar')}<span>Qeed<em>docs</em></span></div>
      <nav>${sidebar(page.slug)}</nav>
      <div class="sidebar-foot"><span class="version-pill">v0.1.1</span><span class="license">MIT</span></div>
    </div>
  </aside>
  <main class="content" id="content">
    <article class="prose">
${body}
    </article>
    ${pager(page.slug)}
    <footer class="site-footer"><p>Qeed is built and maintained by Mr.&nbsp;Na3san. Docs for version 0.1.1, written from the source and the test suite.</p></footer>
  </main>
</div>
<div class="search-overlay" id="searchOverlay" hidden>
  <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search documentation">
    <div class="search-head"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.7 12.7 17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="searchInput" type="search" placeholder="Search methods, options, errors..." autocomplete="off" spellcheck="false" aria-label="Search query"><button class="icon-btn" id="searchClose" type="button" aria-label="Close search">Esc</button></div>
    <ul class="search-results" id="searchResults" role="listbox" aria-label="Search results"></ul>
    <div class="search-foot"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd> move</span><span><kbd>&crarr;</kbd> open</span><span><kbd>esc</kbd> close</span></div>
  </div>
</div>
<script src="assets/js/highlight.js"></script>
<script src="assets/js/search-index.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
`;
}

const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

// Gives every h2/h3 a stable id so anchors and search results resolve.
function anchorize(html) {
  const seen = new Map();
  return html.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g, (m, level, attrs = '', inner) => {
    if (/\bid=/.test(attrs)) return m;
    let id = slugify(inner) || `section-${level}`;
    const n = seen.get(id) || 0;
    seen.set(id, n + 1);
    if (n > 0) id = `${id}-${n + 1}`;
    return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });
}

function textOf(html) {
  return html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function searchIndex(html, page) {
  const article = html.slice(html.indexOf('<article'), html.indexOf('</article>'));
  const chunks = article.split(/(?=<h2 id=)/);
  const rows = [];
  for (const chunk of chunks) {
    const h2 = /<h2 id="([^"]+)">([\s\S]*?)<\/h2>/.exec(chunk);
    const body = textOf(chunk);
    if (!body) continue;
    rows.push({
      page: page.nav,
      slug: page.slug,
      anchor: h2 ? h2[1] : '',
      title: h2 ? textOf(h2[2]) : page.nav,
      text: body.slice(0, 1400)
    });
  }
  return rows;
}

const built = [];
for (const page of PAGES) {
  const raw = readFileSync(join(ROOT, 'src/pages', `${page.slug}.html`), 'utf8');
  const html = shell(page, anchorize(expand(raw)));
  writeFileSync(join(ROOT, `${page.slug}.html`), html);
  built.push({ page, html });
}

const index = built.flatMap(({ page, html }) => searchIndex(html, page));
writeFileSync(
  join(ROOT, 'assets/js/search-index.js'),
  `// Generated by scripts/build.mjs. Do not edit by hand.\nwindow.QEED_SEARCH = ${JSON.stringify(index)};\n`
);

// Internal link and asset check.
const slugs = new Set(PAGES.map((p) => p.slug));
let broken = 0;
let logoMissing = false;
for (const { page, html } of built) {
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|#|data:)/.test(ref)) {
      if (ref.startsWith('#') && ref.length > 1 && !html.includes(`id="${ref.slice(1)}"`)) {
        console.log(`  broken anchor ${page.slug}: ${ref}`); broken += 1;
      }
      continue;
    }
    const [file] = ref.split('#');
    if (file.endsWith('.html')) {
      if (!slugs.has(file.replace(/\.html$/, ''))) { console.log(`  broken link ${page.slug}: ${ref}`); broken += 1; }
      else if (ref.includes('#') && !readFileSync(join(ROOT, file), 'utf8').includes(`id="${ref.split('#')[1]}"`)) {
        console.log(`  broken cross-page anchor ${page.slug}: ${ref}`); broken += 1;
      }
    } else if (file === 'assets/logo.png') {
      // Expected to be absent until the owner supplies the real logo; the CSS
      // monogram is the fallback and this is the only path allowed to miss.
      if (!statSync(join(ROOT, file), { throwIfNoEntry: false })) logoMissing = true;
    } else if (!statSync(join(ROOT, file), { throwIfNoEntry: false })) {
      console.log(`  missing asset ${page.slug}: ${ref}`); broken += 1;
    }
  }
}
console.log(`built ${built.length} pages, ${index.length} search sections, ${broken} broken references`);
console.log(logoMissing ? 'assets/logo.png absent: the CSS monogram is the fallback in use' : 'assets/logo.png present: the monogram is hidden');
if (broken > 0) process.exitCode = 1;
