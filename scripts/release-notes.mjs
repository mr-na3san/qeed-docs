// Writes src/pages/release-notes.html from the qeed repository's CHANGELOG.md.
//
// The changelog is the source: this script does not summarise, reorder or invent
// anything. One `## version` section becomes one h2 with an anchor built from the
// version, its `### subsection` headings become h3s, and the bullets stay bullets.
//
//   node scripts/release-notes.mjs ../qeed/CHANGELOG.md   # then npm run build
//
// Without an argument it reads CHANGELOG.md from the repository root.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, 'CHANGELOG.md');
const target = join(ROOT, 'src/pages/release-notes.html');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
// 0.32.3 -> v0-32-3, so #v0-32-3 is a link to one release and it does not change
// when the text around it does.
const anchor = (version) => 'v' + version.replace(/[^0-9A-Za-z]+/g, '-').replace(/-+$/, '');

const lines = readFileSync(source, 'utf8').replace(/\r\n/g, '\n').split('\n');

const releases = [];
for (const line of lines) {
  const heading = /^##\s+(.+?)\s*$/.exec(line);
  if (heading) {
    const match = /^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?:\s*[-–]\s*(.+))?$/.exec(heading[1]);
    releases.push({
      raw: heading[1],
      version: match ? match[1] : heading[1],
      date: match && match[2] ? match[2] : null,
      body: []
    });
    continue;
  }
  if (releases.length) releases[releases.length - 1].body.push(line);
}

if (releases.length === 0) {
  console.error(`no "## version" sections in ${source}`);
  process.exit(1);
}

// --- body: paragraphs, bullets and h3 subsections, in the order the changelog has them.
function renderBody(body, versionAnchor) {
  const out = [];
  let paragraph = [];
  let list = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${inline(paragraph.join(' '))}</p>`);
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      out.push(`<ul>\n${list.map((item) => `  <li>${inline(item)}</li>`).join('\n')}\n</ul>`);
      list = null;
    }
  };
  const flush = () => { flushParagraph(); flushList(); };

  for (const line of body) {
    const text = line.trimEnd();
    if (text.trim() === '') { flush(); continue; }

    const sub = /^###\s+(.+?)\s*$/.exec(text);
    if (sub) {
      flush();
      out.push(`<h3 id="${versionAnchor}-${slug(sub[1])}">${inline(sub[1])}</h3>`);
      continue;
    }

    const bullet = /^[-*]\s+(.*)$/.exec(text);
    if (bullet) {
      flushParagraph();
      if (!list) list = [];
      list.push(bullet[1]);
      continue;
    }

    if (list && /^\s{2,}/.test(line)) {
      list[list.length - 1] += ' ' + text.trim();
      continue;
    }

    flushList();
    paragraph.push(text.trim());
  }
  flush();
  return out.join('\n');
}

const newest = releases[0];
const jump = releases
  .map((release) => `<a href="#${anchor(release.version)}">${release.version}</a>`)
  .join('\n  ');

const page = `<h1>Release notes</h1>
<p class="lead">Every release, newest first: ${newest.version} back to ${releases[releases.length - 1].version}, taken from the <a href="https://github.com/mr-na3san/qeed/blob/main/CHANGELOG.md">changelog in the repository</a>. The current release is ${newest.version}.</p>

<p>Each version has its own heading and its own anchor, so a single release can be linked on its own. The two pages written at the time, <a href="new-in-0-4.html">What's New in 0.4</a> and <a href="new-in-0-3.html">What's New in 0.3</a>, are still here as they were written.</p>

<p class="release-jump-label">${releases.length} releases, newest first</p>
<nav class="release-jump" aria-label="Jump to a release">
  ${jump}
</nav>

${releases.map((release) => `<h2 id="${anchor(release.version)}">${release.version}${release.date ? ` <span class="release-date">${esc(release.date)}</span>` : ''}</h2>
${renderBody(release.body, anchor(release.version))}`).join('\n\n')}
`;

writeFileSync(target, page);
console.log(`wrote ${target}: ${releases.length} releases, ${newest.version} first, ${releases[releases.length - 1].version} last`);
