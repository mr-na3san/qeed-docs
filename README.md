# qeed-docs

The documentation site for [Qeed](https://github.com/mr-na3san/qeed), the synchronous
key-value store for Node.js built on SQLite.

Static HTML, CSS and vanilla JavaScript. No framework, no bundler, no CDN, no external
fonts or images. It works opened straight from disk (`file://`) and from any subpath,
because every link is relative.

## Pages

| Page | File | Group |
| --- | --- | --- |
| Home | `index.html` | Getting started |
| Installation | `installation.html` | Getting started |
| Quick Start | `quick-start.html` | Getting started |
| Configuration | `configuration.html` | Using Qeed |
| Query Builder | `query-builder.html` | Using Qeed |
| Transactions | `transactions.html` | Using Qeed |
| Cache System | `cache.html` | Using Qeed |
| Job Queue | `queue.html` | Using Qeed |
| The File Format | `file-format.html` | Using Qeed |
| CRDT Sync | `crdt.html` | Building with Qeed |
| Consensus Clustering | `cluster.html` | Building with Qeed |
| Agent Memory | `memory.html` | Building with Qeed |
| Feature Flags | `flags.html` | Building with Qeed |
| Redis-Style Facade | `redis.html` | Building with Qeed |
| GraphQL Resolvers | `graphql.html` | Building with Qeed |
| Resource Routes | `routes.html` | Building with Qeed |
| Adapters | `adapters.html` | Building with Qeed |
| Cookbook | `cookbook.html` | Building with Qeed |
| API Reference | `api.html` | Reference |
| Advanced Guide | `advanced.html` | Reference |
| Benchmarks | `benchmarks.html` | Reference |
| FAQ | `faq.html` | Reference |
| Release notes | `release-notes.html` | Reference |
| What's New in 0.4 | `new-in-0-4.html` | Archive, not in the nav |
| What's New in 0.3 | `new-in-0-3.html` | Archive, not in the nav |

## How the site is built

Pages live as fragments in `src/pages/`. `scripts/build.mjs` wraps each one in the shared
shell (topbar, sidebar, pager, footer), inlines example source and captured output, adds
heading ids, writes the HTML, then generates `assets/js/search-index.js` from the pages it
just wrote and checks every internal link.

The sidebar is built from `scripts/pages.mjs`, which is the one list of pages, their group
and their title. Pages of a group must sit next to each other in that list, because a group
is written once and a page that reopens a group would repeat its heading. A page marked
`hidden: true` is still built and keeps the same nav, but stays out of the sidebar and the
pager: that is how the older release pages remain reachable from the release notes without
being offered as current.

```bash
npm install          # qeed, better-sqlite3 and puppeteer-core are dev-only
npm run build        # write the 24 pages and the search index
npm run check        # registry freshness, build, HTML validation, rerun every example
```

`package.json` pins the `qeed` dev dependency to the published `^0.32.3`, so the examples
run against the same package users install, and the version pill in the sidebar comes from
that installed copy. The captures under `examples/*.out` were produced against the same
published version. The published site itself needs neither: the shipped HTML is final.

Because the pill follows the installed copy, a site can quietly keep documenting an older
release. `scripts/check-registry.mjs` closes that: it asks the registry for the latest
version and fails when it is newer than the installed one. `npm run check` runs it first, so
the release routine is `npm install @na3san/qeed@<new version>`, `npm run check`, then commit
the rebuilt pages and the regenerated captures. `npm run registry` is the same check with
`--strict`, which also fails when the registry cannot be reached; the plain run warns and
passes in that case so an offline build still works.

The release notes page is generated, not written: `node scripts/release-notes.mjs <path to the
qeed CHANGELOG.md>` reads the changelog and writes `src/pages/release-notes.html`, one `h2` per
version with the anchor `#v0-32-3`, the `###` subsections as `h3`s, and a jump list of every
release at the top. Run it, then `npm run build`. It does not summarise: the text on the page is
the changelog's own, so a release is added by adding it to the changelog and regenerating.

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
