/* Characters live in three places: on screen, on this device, and (inside Claude) in the shared store.
   Edits land on screen and on the device at once. They wait in `queue` until the shared store has taken them,
   and are laid over whatever arrives from there, so a slow line or a second device never eats a change. */
{
const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

/* What to change in `a` to get `b`. A key that went away becomes null. */
function diff(a, b) {
  const out = {};
  for (const k of Object.keys(b)) {
    if (b[k] === undefined) continue;
    if (plain(a[k]) && plain(b[k])) { const d = diff(a[k], b[k]); if (Object.keys(d).length) out[k] = d; }
    else if (!same(a[k], b[k])) out[k] = b[k];
  }
  for (const k of Object.keys(a)) if (b[k] === undefined && a[k] !== null && a[k] !== undefined) out[k] = null;
  return out;
}
/* Nested objects merge, everything else replaces: the same thing the shared store's update() does. */
function merge(a, patch) {
  if (!patch) return a;
  const out = { ...a };
  for (const k of Object.keys(patch)) out[k] = plain(patch[k]) ? merge(plain(out[k]) ? out[k] : {}, patch[k]) : patch[k];
  return out;
}

const KEY = 'ctl-sheets', COLLECTION = 'characters', KEEP = 60;

function makeStore({ storage = null, wait = 500, retry = 2000, shared = false } = {}) {
  let base = {}, queue = {}, sending = {}, fresh = {}, gone = {}, trash = [], sel = null, prefs = {}, log = [];
  let db = null, stop = null, busy = false, timer = 0, saveTimer = 0, delay = retry, ready = !shared, late = false, readonly = false, problem = '', history = [];
  const views = {}, made = {}, ears = new Set();
  const tell = () => { for (const f of ears) f(); };
  const touch = id => { delete views[id]; };

  function get(id) {
    if (!base[id]) return null;
    if (!views[id]) views[id] = CTL.normal(clone(merge(merge(base[id], sending[id]), queue[id])));
    return views[id];
  }
  const ids = () => Object.keys(base).filter(id => !gone[id]).sort((a, b) => (get(b).changed || 0) - (get(a).changed || 0) || a.localeCompare(b));

  /* ---- this device ---- */
  const dump = () => ({ v: 1, base, queue: Object.keys(queue).length || Object.keys(sending).length ? mergeAll(sending, queue) : {}, fresh, gone, trash, sel, prefs, log: log.slice(0, 40) });
  const mergeAll = (a, b) => { const out = { ...a }; for (const id of Object.keys(b)) out[id] = merge(out[id] || {}, b[id]); return out; };
  function load(d) {
    if (!d || d.v !== 1) return false;
    base = d.base || {}; queue = d.queue || {}; sending = {}; fresh = d.fresh || {}; gone = d.gone || {}; trash = d.trash || []; sel = d.sel || null; prefs = d.prefs || {}; log = d.log || [];
    for (const id of Object.keys(views)) touch(id);
    return true;
  }
  function saveNow() { clearTimeout(saveTimer); saveTimer = 0; try { storage?.setItem(KEY, JSON.stringify(dump())); } catch { /* private mode or full: the page still works */ } }
  const save = () => { if (!saveTimer) saveTimer = setTimeout(saveNow, 120); };
  function open() { try { const s = storage?.getItem(KEY); return s ? load(JSON.parse(s)) : false; } catch { return false; } }

  /* ---- changes ---- */
  function change(id, patch) {
    if (fresh[id] || !shared) base[id] = merge(base[id], patch);
    else queue[id] = merge(queue[id] || {}, patch);
    touch(id); save(); plan(); tell();
  }
  /* `join` groups fast changes of one thing (typing in a field) into a single undo step. */
  function edit(id, label, fn, join = '') {
    const before = get(id);
    if (!before) return false;
    const after = clone(before);
    if (fn(after) === false) return false;
    const patch = diff(before, after);
    if (!Object.keys(patch).length) return false;
    const last = history[history.length - 1], back = diff(after, before);
    if (join && last && last.id === id && last.join === join && Date.now() - last.at < 2500) { last.back = merge(back, last.back); last.at = Date.now(); }
    else history.push({ id, label, back, join, at: Date.now() });
    if (history.length > KEEP) history.shift();
    change(id, { ...patch, changed: Date.now() });
    return true;
  }
  function undo() {
    const h = history.pop();
    if (!h) return null;
    if (h.back === 'restore') { bringBack(h.id); return h.label; }
    if (!get(h.id)) return undo();
    change(h.id, { ...h.back, changed: Date.now() });
    return h.label;
  }
  function add(doc, id = 'c' + CTL.uid()) {
    base[id] = clone({ ...doc, changed: Date.now() });
    delete gone[id]; delete queue[id]; made[id] = Date.now();
    if (shared) fresh[id] = true;
    sel = id; touch(id); save(); plan(); tell();
    return id;
  }
  function remove(id) {
    const doc = get(id);
    if (!doc) return;
    trash = [{ id, doc: clone(doc), at: Date.now() }, ...trash.filter(t => t.id !== id)].slice(0, 12);
    history = history.filter(h => h.id !== id);
    history.push({ id, label: `Delete ${doc.name || 'character'}`, back: 'restore', at: Date.now() });
    if (shared && !fresh[id]) gone[id] = true;
    delete base[id]; delete queue[id]; delete fresh[id]; touch(id);
    if (sel === id) sel = ids()[0] || null;
    save(); plan(); tell();
  }
  function bringBack(id) {
    const t = trash.find(x => x.id === id);
    if (!t) return;
    trash = trash.filter(x => x !== t);
    add(t.doc, t.id);
  }
  const select = id => { sel = id; save(); tell(); };
  const pref = (k, v) => { prefs = { ...prefs, [k]: v }; save(); tell(); };
  const note = entry => { log = [entry, ...log].slice(0, 40); save(); tell(); };
  const clearLog = () => { log = []; save(); tell(); };

  /* ---- the shared store ---- */
  const waiting = () => Object.keys(gone).length + Object.keys(fresh).length + Object.keys(queue).length;
  function plan(ms = wait) { if (db && !readonly && !busy && waiting()) { clearTimeout(timer); timer = setTimeout(flush, ms); } }
  const doc = id => db.doc(`${COLLECTION}/${id}`);

  async function flush() {
    if (busy || !db || readonly) return;
    busy = true; problem = ''; tell();
    let failed = null;
    try {
      for (const id of Object.keys(gone)) { await doc(id).delete(); delete gone[id]; }
      for (const id of Object.keys(fresh)) {
        const sent = clone(base[id]);
        made[id] = Date.now();
        await doc(id).set(sent);
        // Anything typed while it was on its way goes out as a normal change
        delete fresh[id];
        if (base[id]) { const rest = diff(sent, base[id]); if (Object.keys(rest).length) { queue[id] = merge(queue[id] || {}, rest); base[id] = sent; touch(id); } }
      }
      for (const id of Object.keys(queue)) {
        const patch = queue[id];
        sending[id] = patch; delete queue[id];
        try { await doc(id).update(patch); if (base[id]) base[id] = merge(base[id], patch); delete sending[id]; touch(id); }
        catch (e) {
          queue[id] = merge(patch, queue[id]); delete sending[id]; touch(id);
          if (e?.code !== 'invalid_argument') throw e;
          // Refused: either the sheet was deleted elsewhere, or this person may only look
          const snap = await doc(id).get();
          if (snap.exists) throw e;
          base[id] = merge(base[id], queue[id]); delete queue[id]; fresh[id] = true;
        }
      }
      delay = retry;
    } catch (e) { failed = e; }
    busy = false;
    if (failed) {
      const code = failed?.code;
      if (code === 'invalid_argument') readonly = true;
      else if (['revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(code)) { db = null; problem = 'cut'; }
      else { problem = code === 'quota_exceeded' ? 'full' : 'retry'; clearTimeout(timer); timer = setTimeout(flush, delay); delay = Math.min(delay * 2, 60000); }
    } else plan();
    save(); tell();
  }

  function take(snap) {
    const seen = new Set(), sure = !snap.metadata?.fromCache;
    for (const d of snap.docs) {
      seen.add(d.id);
      if (gone[d.id] || fresh[d.id]) continue;
      base[d.id] = clone(d.data()); touch(d.id);
    }
    if (sure) {
      for (const id of Object.keys(base)) if (!seen.has(id) && !fresh[id] && !(Date.now() - (made[id] || 0) < 30000)) {
        // Deleted on another device. Keep a copy here, so that it can be brought back.
        trash = [{ id, doc: clone(get(id)), at: Date.now() }, ...trash.filter(t => t.id !== id)].slice(0, 12);
        delete base[id]; delete queue[id]; touch(id);
      }
      late = false;
    }
    if (sure || snap.docs.length) ready = true;
    if (sel && !base[sel]) sel = null;
    if (!sel) sel = ids()[0] || null;
    save(); plan(0); tell();
  }

  /* `source` resolves to the db namespace, or null where this view has none. */
  async function connect(source, user) {
    const slow = setTimeout(() => { if (!ready) { late = true; tell(); } }, 10000);
    const found = await Promise.resolve(source).catch(() => null);
    if (!found) { clearTimeout(slow); ready = true; problem = shared ? 'cut' : ''; tell(); return; }
    db = found;
    Promise.resolve(user).then(u => u?.can?.('data.write')).then(ok => { if (ok === false) { readonly = true; tell(); } }).catch(() => {});
    const again = setTimeout(() => { late = true; tell(); }, 10000);
    try {
      stop = db.collection(COLLECTION).onSnapshot(s => { if (!s.metadata?.fromCache) clearTimeout(again); take(s); },
        e => { clearTimeout(again); ready = true; if (e?.code === 'unavailable') { problem = 'retry'; setTimeout(() => connect(found, user), 5000); } else { db = null; problem = 'cut'; } tell(); });
    } catch { ready = true; db = null; problem = 'cut'; }
    clearTimeout(slow); tell();
  }

  function status() {
    if (!shared) return { k: 'device', text: 'Saved on this device' };
    if (readonly) return { k: 'look', text: 'You can look at these sheets. Your changes stay on this device.' };
    if (problem === 'full') return { k: 'bad', text: 'The shared store is full. Changes are safe on this device.' };
    if (problem === 'cut') return { k: 'device', text: 'Saved on this device for now' };
    if (!ready) return { k: 'wait', text: late ? 'Can’t reach your saved characters yet. Still trying.' : 'Looking for your characters' };
    if (problem === 'retry') return { k: 'bad', text: 'Not saved online yet. Trying again.' };
    if (busy || waiting()) return { k: 'wait', text: 'Saving' };
    return { k: 'ok', text: 'Saved' };
  }

  return {
    on: f => (ears.add(f), () => ears.delete(f)),
    open, load, dump, saveNow, get, ids, edit, undo, add, remove, bringBack, select, pref, note, clearLog, connect, flush, status,
    all: () => ids().map(id => ({ id, c: get(id) })),
    close: () => { stop?.(); clearTimeout(timer); clearTimeout(saveTimer); },
    get sel() { return sel && base[sel] ? sel : ids()[0] || null; }, get prefs() { return prefs; }, get log() { return log; }, get trash() { return trash; },
    get ready() { return ready; }, get late() { return late; }, get lastUndo() { return history[history.length - 1]?.label || ''; },
  };
}
Object.assign(CTL, { makeStore, diff, merge, STORE_KEY: KEY });
}
