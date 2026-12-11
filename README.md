# qeed-docs

The documentation site for [Qeed](https://github.com/mr-na3san/qeed), the synchronous
key-value store for Node.js built on SQLite.

Static HTML, CSS and vanilla JavaScript. No framework, no bundler, no CDN, no external
fonts or images. It works opened straight from disk (`file://`) and from any subpath,
because every link is relative.

## Pages

| Page | File |
| --- | --- |
| Home | `index.html` |
| Installation | `installation.html` |
| Quick Start | `quick-start.html` |
| Configuration | `configuration.html` |
| Query Builder | `query-builder.html` |
| Transactions | `transactions.html` |
| Cache System | `cache.html` |
| API Reference | `api.html` |
| Advanced Guide | `advanced.html` |
| FAQ | `faq.html` |

## How the site is built

Pages live as fragments in `src/pages/`. `scripts/build.mjs` wraps each one in the shared
shell (topbar, sidebar, pager, footer), inlines example source and captured output, adds
heading ids, writes the HTML, then generates `assets/js/search-index.js` from the pages it
just wrote and checks every internal link.

```bash
npm install          # qeed, better-sqlite3 and puppeteer-core are dev-only
npm run build        # write the 10 pages and the search index
npm run check        # build + HTML validation + rerun every example
```

`package.json` points the `qeed` dev dependency at `file:../qeed/qeed`, which assumes the
library repository sits next to this one. Once `qeed` is published, change it to `^0.1.0`.
The published site itself needs neither: the shipped HTML is final.

Placeholders used inside the fragments:

- `{{code:examples/file.js|caption}}` inlines an example file, syntax highlighted at runtime
- `{{out:examples/file.out|caption}}` inlines captured stdout
- `{{mark:name}}` places the logo/monogram component (name must be unique per page)

## Examples

Everything under `examples/` is a real, runnable script against the published library.
Every output block on the site is the captured stdout of one of these files. To regenerate
the captures:

```bash
node scripts/run-examples.mjs --write
npm run build
```

`scripts/run-examples.mjs` without `--write` reruns all of them and fails if any output
changed structurally.

## The logo

Drop the real logo at `assets/logo.png`. It is used in the navbar, the hero and the
favicon. Until it exists, the inline SVG monogram is the fallback; once the file loads, the
monogram hides itself. No other change is needed.

## Notes

- `assets/js/search-index.js` is generated. Do not edit it by hand.
- The site has no build step at runtime: the shipped HTML is final.
