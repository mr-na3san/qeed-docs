const Qeed = require('@na3san/qeed');

const seen = [];
const db = new Qeed(':memory:', {
  onQuery: (entry) => seen.push({ kind: entry.kind, rows: entry.rows, ns: entry.namespace })
});

for (let index = 0; index < 20; index += 1) db.set(`key${index}`, { team: index % 2, score: index });

db.query().where('team', 'eq', 1).get();
db.query().count();
db.query().sample(3);
db.get('key0');

console.log('entries', seen.length);
console.log(JSON.stringify(seen));

const broken = new Qeed(':memory:', { onQuery: () => { throw new Error('boom'); } });
broken.on('hookError', (event) => console.log('hookError', event.hook, event.message));
broken.set('a', 1);
console.log('query still works', broken.query().get().length);

db.close();
broken.close();
