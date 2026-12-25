const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { namespace: 'sessions' });
const THIRTY_MINUTES = 30 * 60_000;

function startSession(user, id) {
  db.set(`session:${id}`, { user, seenAt: Date.now() }, { ttl: THIRTY_MINUTES, meta: { user } });
  return id;
}

function touch(id) {
  const session = db.get(`session:${id}`);
  if (session === undefined) return null;
  db.set(`session:${id}`, { ...session, seenAt: Date.now() }, { ttl: THIRTY_MINUTES, meta: { user: session.user } });
  return session.user;
}

function endSession(id) {
  return db.delete(`session:${id}`, { secure: true });
}

startSession('ada', 'abc');
startSession('grace', 'def');
console.log('touch', touch('abc'));
console.log('live sessions', db.keys({ prefix: 'session:' }).length);
console.log('ended', endSession('abc'), 'again', endSession('abc'));
console.log('live sessions now', db.keys({ prefix: 'session:' }).length);
console.log('a session that is gone', touch('abc'));
console.log('meta index sees the owner', db.query().whereMeta('user', 'eq', 'grace').count());

db.close();
