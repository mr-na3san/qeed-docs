// The site's pages, in navigation order. One source of truth: scripts/build.mjs
// renders the sidebar and pager from this list, and the checks read it too.
//
// `group` is the sidebar section a page belongs to; consecutive pages share a group,
// so a group is written once and every page of it sits together. `hidden: true` builds
// the page but keeps it out of the sidebar and the pager: that is how an old release
// page stays reachable from the release notes without being offered as current.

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
  { slug: 'queue', nav: 'Job Queue', group: 'Using Qeed',
    title: 'Job Queue', desc: 'A durable queue in the same file: priorities, leases, backoff, cron schedules and a worker loop.' },
  { slug: 'file-format', nav: 'The File Format', group: 'Using Qeed',
    title: 'What is guaranteed about the file', desc: 'What you may rely on in the file - SQLite, a schema version row, opaque values, automatic migration - and what is internal.' },

  { slug: 'crdt', nav: 'CRDT Sync', group: 'Building with Qeed',
    title: 'CRDT Sync', desc: 'Replicated documents that merge without a server: per-field logical clocks, last-writer-wins scalars, OR-Sets and RGA lists.' },
  { slug: 'cluster', nav: 'Consensus Clustering', group: 'Building with Qeed',
    title: 'Consensus Clustering', desc: 'One writer at a time over one file: a lease based leader, a fence per term, and a log written with the change it describes.' },
  { slug: 'memory', nav: 'Agent Memory', group: 'Building with Qeed',
    title: 'Agent Memory', desc: 'Text plus a vector, recalled by words and by meaning in one query, reranked, and forgotten on a policy. The embedder is yours.' },
  { slug: 'flags', nav: 'Feature Flags', group: 'Building with Qeed',
    title: 'Feature Flags', desc: 'A flag client in the same file: a default, per-environment overrides, a percentage rollout that keeps a subject on one side, and a kill switch.' },
  { slug: 'redis', nav: 'Redis-Style Facade', group: 'Building with Qeed',
    title: 'Redis-Style Facade', desc: 'The Redis commands a cache or a session store actually uses, over a namespace, with the answers Redis gives.' },
  { slug: 'graphql', nav: 'GraphQL Resolvers', group: 'Building with Qeed',
    title: 'GraphQL Resolvers', desc: 'A resolver map over the store: a missing key answers null, a bad argument throws as a field error, and there is no batching.' },
  { slug: 'routes', nav: 'Resource Routes', group: 'Building with Qeed',
    title: 'Resource Routes', desc: 'Four routes for one resource, described as handlers that take params, query and body, so no framework is a dependency.' },
  { slug: 'adapters', nav: 'Adapters', group: 'Building with Qeed',
    title: 'Adapters', desc: 'The separate packages that put Qeed behind someone else\'s interface: a Level store, an express-session store, a Keyv cache and an unstorage driver.' },
  { slug: 'cookbook', nav: 'Cookbook', group: 'Building with Qeed',
    title: 'Cookbook', desc: 'Recipes with runnable examples: counters, cache-aside, sessions, fixtures, a test setup, locks, backups and export.' },

  { slug: 'api', nav: 'API Reference', group: 'Reference',
    title: 'API Reference', desc: 'Every public method: signature, parameters, return value, throws, example.' },
  { slug: 'advanced', nav: 'Advanced Guide', group: 'Reference',
    title: 'Advanced Guide', desc: 'Backup and restore, NDJSON export and import, TTL sweeps, multi-process reality, tuning, corruption.' },
  { slug: 'benchmarks', nav: 'Benchmarks', group: 'Reference',
    title: 'Benchmarks', desc: 'How to measure Qeed on your own machine: the presets, the reporter, the protocol, and what the measurement does not cover.' },
  { slug: 'faq', nav: 'FAQ', group: 'Reference',
    title: 'FAQ', desc: 'The questions developers actually ask, including what Qeed does not do.' },
  { slug: 'release-notes', nav: 'Release notes', group: 'Reference',
    title: 'Release notes', desc: 'What each release in the 0.32 line fixed, changed and documented, taken from the changelog in the repository.' },

  // Older release pages, kept at their URLs so outside links keep working. Not in the nav.
  { slug: 'new-in-0-4', nav: "What's New in 0.4", group: 'Archive', hidden: true,
    title: "What's New in 0.4", desc: 'Scoped handles, key templates, shapes, seeding, migrations, a debug and deprecation channel, a no-write assertion, a starter project and a benchmark method, plus the four defects the pre-release audit found.' },
  { slug: 'new-in-0-3', nav: "What's New in 0.3", group: 'Archive', hidden: true,
    title: "What's New in 0.3", desc: 'Bulk loading, prepared queries, a query hook, a file ceiling, bracketed condition groups, typed keys and an event recorder, each with an executed example.' }
];

// What the sidebar and pager show: every page that is not an archive page.
export const NAV = PAGES.filter((page) => !page.hidden);
