'use strict';

const Qeed = require('@na3san/qeed');
const { hashingEmbedder } = require('@na3san/qeed');

const db = new Qeed(':memory:', { fts: true });
const memory = db.memory('notes', {
  embedder: hashingEmbedder({ dims: 128 }),
  halfLife: 7 * 24 * 60 * 60 * 1000,
  maxItems: 4
});

memory.remember('the deploy key rotates every friday at 09:00', { importance: 0.9, meta: { topic: 'ops' } });
memory.remember('lunch with Sam on Tuesday about the Cairo office');
memory.remember('Ada prefers dark mode and short replies', { importance: 0.7 });
memory.remember('the staging cluster runs on the old laptop', { importance: 0.3 });

console.log('stored:', memory.stats().items, 'memories,', memory.stats().vectors, 'vectors');

const result = memory.recall('when does the deploy key rotate', { k: 2 });
for (const hit of result.hits) {
  console.log('hit:', hit.text, '| score', hit.score.toFixed(5), '| lexical', hit.lexical.toFixed(4), '| semantic', hit.semantic.toFixed(4));
}
console.log('sources:', JSON.stringify(result.sources));

const byImportance = db.memory('by-importance', {
  rerank: (query, candidates) => candidates.slice().sort((a, b) => b.importance - a.importance)
});
byImportance.remember('the deploy key rotates every friday', { importance: 0.2 });
byImportance.remember('the office wifi password is on the fridge', { importance: 0.95 });
console.log('reranked first hit:', byImportance.recall('deploy key office', { k: 1 }).hits[0].text);

const small = db.memory('small', { maxItems: 2 });
small.remember('one', { importance: 0.1 });
small.remember('two', { importance: 0.9 });
small.remember('three', { importance: 0.5 });
console.log('after capacity:', small.list().map((record) => record.text).sort().join(', '));
console.log('prune:', JSON.stringify(small.prune()));

const external = db.memory('external', { embedder: () => [1, 0, 0, 0, 0, 0, 0, 0] });
external.remember('a fact embedded by another service', { vector: [1, 0, 0, 0, 0, 0, 0, 0] });
console.log('external recall:', external.recall('a fact').hits.length);

db.close();
