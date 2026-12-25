import { createServer as createHttpServer } from 'node:http';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Qeed = require('@na3san/qeed');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'search.qeed');

export function startServer(options = {}) {
  const db = new Qeed(FILE, { readonly: true, fts: true });
  const host = options.host || '127.0.0.1';
  const port = options.port === undefined ? 8787 : Number(options.port);

  const server = createHttpServer((request, response) => {
    const url = new URL(request.url, `http://${host}`);
    const send = (status, payload) => {
      const body = JSON.stringify(payload);
      response.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'content-length': Buffer.byteLength(body),
        'cache-control': 'public, max-age=60'
      });
      response.end(body);
    };
    if (url.pathname === '/health') {
      send(200, { ok: true, sections: db.count() });
      return;
    }
    if (url.pathname !== '/search') {
      send(404, { error: 'not found' });
      return;
    }
    const query = (url.searchParams.get('q') || '').trim();
    if (query === '') {
      send(400, { error: 'q is required' });
      return;
    }
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 10), 1), 50);
    try {
      const hits = db.search(query, { limit, withValues: true });
      send(200, {
        query,
        count: hits.length,
        results: hits.map((hit) => ({
          page: hit.value.page,
          anchor: hit.value.anchor,
          title: hit.value.title,
          url: `${hit.value.page}.html#${hit.value.anchor}`,
          snippet: hit.snippet
        }))
      });
    } catch (error) {
      send(400, { error: error.message });
    }
  });

  return new Promise((resolvePromise) => {
    server.listen(port, host, () => {
      const address = server.address();
      resolvePromise({
        server,
        db,
        port: address.port,
        url: `http://${host}:${address.port}`,
        close: () => new Promise((done) => server.close(() => {
          db.close();
          done();
        }))
      });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT ? Number(process.env.PORT) : 8787;
  const started = await startServer({ port });
  console.log(`docs search on ${started.url}/search?q=jsonb (${started.db.count()} sections)`);
}
