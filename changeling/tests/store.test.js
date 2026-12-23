/* The storage layer against a small stand-in for the shared store. */
process.env.STORE = '1';
const test = require('node:test'), eq = require('node:assert/strict');
const CTL = require('./load.js');
const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));

function fakeStorage(init = {}) { const m = { ...init }; return { m, getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; }
function fakeDb(docs = {}) {
  const d = { docs, writes: [], fail: null, ears: new Set(), running: 0, most: 0 };
  const err = code => Object.assign(new Error(code), { code });
  const snap = (cache = false) => ({ docs: Object.keys(d.docs).map(id => ({ id, exists: true, data: () => Object.freeze(d.docs[id]) })), metadata: { fromCache: cache, hasPendingWrites: false } });
  d.push = cache => { for (const f of d.ears) f(snap(cache)); };
  const act = async (kind, id, body) => {
    d.running++; d.most = Math.max(d.most, d.running);
    try {
      await tick(5); if (d.fail) throw err(d.fail);
      if (kind === 'update' && !d.docs[id]) throw err('invalid_argument');
      d.writes.push([kind, id, body && JSON.parse(JSON.stringify(body))]);
      if (kind === 'set') d.docs[id] = JSON.parse(JSON.stringify(body)); if (kind === 'update') d.docs[id] = CTL.merge(d.docs[id], JSON.parse(JSON.stringify(body))); if (kind === 'delete') delete d.docs[id];
    } finally { d.running--; }
    d.push();
  };
  d.doc = path => { const id = path.split('/')[1]; return { get: async () => ({ exists: !!d.docs[id], data: () => d.docs[id] }), set: b => act('set', id, b), update: b => act('update', id, b), delete: () => act('delete', id) }; };
  d.collection = () => ({ onSnapshot: next => { d.ears.add(next); setTimeout(() => next(snap()), 5); return () => d.ears.delete(next); } });
  return d;
}
const make = (o = {}) => CTL.makeStore({ wait: 5, retry: 10, shared: true, ...o });
const sheet = name => CTL.blank({ name });

test('diff and merge undo each other', () => {
  const a = { x: 1, o: { p: 1, q: 2 }, l: [1, 2], gone: 3 }, b = { x: 1, o: { p: 5, q: 2 }, l: [1], more: 'z' };
  const p = CTL.diff(a, b);
  eq.deepEqual(p, { o: { p: 5 }, l: [1], more: 'z', gone: null });
  eq.deepEqual(CTL.merge(a, p), { ...b, gone: null });
});

test('without a shared store everything stays on the device and survives a reload', async () => {
  const storage = fakeStorage(), s = make({ storage, shared: false });
  s.open(); await s.connect(null);
  const id = s.add(sheet('Solo'));
  s.edit(id, 'x', c => { c.attrs.dex = 4; }); s.saveNow();
  const t = make({ storage, shared: false }); t.open();
  eq.deepEqual([t.get(id).name, t.get(id).attrs.dex, t.sel, t.status().k], ['Solo', 4, id, 'device']);
});

test('edits go out as small patches, one write at a time', async () => {
  const db = fakeDb({ a: sheet('Ada') }), s = make();
  await s.connect(db); await tick();
  eq.equal(s.sel, 'a');
  s.edit('a', 'x', c => { c.glamour = 3; }); s.edit('a', 'y', c => { c.attrs.dex = 2; });
  eq.equal(s.get('a').glamour, 3);
  await tick(60);
  const w = db.writes.filter(x => x[0] === 'update');
  eq.equal(w.length, 1); delete w[0][2].changed;
  eq.deepEqual(w[0][2], { glamour: 3, attrs: { dex: 2 } });
  eq.equal(db.most, 1); eq.equal(s.status().k, 'ok');
});

test('a change from another device lands without losing an unsent one', async () => {
  const db = fakeDb({ a: sheet('Ada') }), s = make({ wait: 200 });
  await s.connect(db); await tick();
  s.edit('a', 'x', c => { c.glamour = 1; });
  db.docs.a = { ...db.docs.a, notes: 'from the laptop', glamour: 9 }; db.push();
  eq.deepEqual([s.get('a').glamour, s.get('a').notes], [1, 'from the laptop']);
  s.close();
});

test('a sheet made before the store answers is sent once it does', async () => {
  const db = fakeDb(), s = make();
  const id = s.add(sheet('Early')); s.edit(id, 'x', c => { c.name = 'Early bird'; });
  await s.connect(new Promise(r => setTimeout(() => r(db), 20))); await tick(80);
  eq.equal(db.docs[id].name, 'Early bird'); eq.equal(s.get(id).name, 'Early bird');
});

test('failed writes are kept and tried again', async () => {
  const db = fakeDb({ a: sheet('Ada') }), storage = fakeStorage(), s = make({ storage });
  await s.connect(db); await tick();
  db.fail = 'unavailable'; s.edit('a', 'x', c => { c.glamour = 2; }); await tick(40);
  eq.equal(s.status().k, 'bad'); eq.equal(s.get('a').glamour, 2);
  s.saveNow(); const t = make({ storage }); t.open(); eq.equal(t.get('a').glamour, 2);
  db.fail = null; await tick(120);
  eq.equal(db.docs.a.glamour, 2); eq.equal(s.status().k, 'ok');
});

test('someone who may only look keeps changes on the device', async () => {
  const db = fakeDb({ a: sheet('Ada') }), s = make();
  await s.connect(db); await tick();
  db.fail = 'invalid_argument'; s.edit('a', 'x', c => { c.glamour = 2; }); await tick(60);
  eq.equal(s.status().k, 'look'); eq.equal(s.get('a').glamour, 2);
});

test('delete, undo, and a delete from another device', async () => {
  const db = fakeDb({ a: sheet('Ada'), b: sheet('Bo') }), s = make();
  await s.connect(db); await tick();
  s.remove('a'); await tick(50); eq.equal(db.docs.a, undefined);
  eq.equal(s.undo(), 'Delete Ada'); await tick(60); eq.equal(db.docs.a.name, 'Ada');
  delete db.docs.b; db.push(); eq.equal(s.get('b'), null); eq.equal(s.trash[0].doc.name, 'Bo');
});

test('undo takes back only its own change, and typing is one step', async () => {
  const s = make({ shared: false }), id = s.add(sheet(''));
  for (const t of ['A', 'An', 'Ana']) s.edit(id, 'Name', c => { c.name = t; }, 'name');
  s.edit(id, 'Glamour', c => { c.glamour = 1; });
  eq.equal(s.undo(), 'Glamour'); eq.deepEqual([s.get(id).name, s.get(id).glamour], ['Ana', 5]);
  eq.equal(s.undo(), 'Name'); eq.equal(s.get(id).name, '');
  eq.equal(s.undo(), null);
});

test('an unconfirmed empty answer never removes anything', async () => {
  const db = fakeDb({ a: sheet('Ada') }), s = make();
  await s.connect(db); await tick();
  const keep = db.docs; db.docs = {}; db.push(true); eq.equal(s.get('a').name, 'Ada'); db.docs = keep;
});
