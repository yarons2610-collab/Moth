/* Shared pieces of the page: its state, its small controls, and the actions every view uses. */
globalThis.UI = (() => {
const { html, render, useState, useEffect, useLayoutEffect, useRef, useMemo } = htmPreact;
const cx = (...a) => a.filter(Boolean).join(' ');
const minus = n => (n < 0 ? `−${-n}` : String(n)), signed = n => (n < 0 ? `−${-n}` : `+${n}`);
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;

/* ---- state ---- */
const ui = { tab: 'play', editing: false, pool: null, result: null, more: false, sheet: null, rule: '', q: '', how: '', toast: null };
let draw = () => {};
const set = patch => { Object.assign(ui, patch); draw(); };
let store = null, toastTimer = 0;
const use = s => { store = s; };
const me = () => store.get(store.sel);
/* Change the open character. `join` makes quick changes to one thing a single undo step. */
const ed = (label, fn, join) => store.edit(store.sel, label, fn, join);
function toast(text, undo = false) {
  clearTimeout(toastTimer); set({ toast: { text, undo, n: Date.now() } });
  toastTimer = setTimeout(() => set({ toast: null }), undo ? 7000 : 4000);
}
const undo = () => { const what = store.undo(); toast(what ? `Undone: ${what}` : 'Nothing to undo'); };
const go = tab => { if (location.hash !== '#' + tab) location.hash = tab; else set({ tab }); };
const sheet = (k, more = {}) => set({ sheet: { k, ...more } });
const closeSheet = () => set({ sheet: null });

/* ---- dice pool actions ---- */
const load = over => set({ pool: CTL.emptyPool(over), result: null, more: false, sheet: null });
function pick(k) {
  // After a roll, or with a ready-made pool loaded, a tap starts a new one
  const p = ui.pool && !ui.pool.name && !ui.result ? ui.pool : CTL.emptyPool();
  const parts = p.parts.includes(k) ? p.parts.filter(x => x !== k) : [...p.parts, k].slice(-4);
  set({ pool: parts.length ? { ...p, parts } : null, result: null });
}
const tune = patch => set({ pool: { ...ui.pool, ...patch } });
const clearPool = () => set({ pool: null, result: null, more: false });
const poolName = p => p.name || p.parts.map(k => CTL.TRAIT[k].name).join(' + ') || 'Dice';

/* Pay Glamour and Willpower. Says no when there isn't enough. */
function pay(cost, label) {
  const c = me(), left = CTL.derived(c).willpower.v - c.wp.spent;
  if (cost.g > c.glamour) { toast(`That needs ${cost.g} Glamour. You have ${c.glamour}.`); return false; }
  if (cost.wp > left) { toast(`That needs ${cost.wp} Willpower. You have ${left}.`); return false; }
  if (cost.g || cost.wp) ed(label, d => { d.glamour -= cost.g; d.wp.spent += cost.wp; });
  return true;
}
const costText = cost => [cost.g && `${cost.g} Glamour`, cost.wp && `${cost.wp} Willpower`].filter(Boolean).join(' and ');

function rollPool() {
  const c = me(), p = ui.pool, q = CTL.pool(c, p);
  if (q.empty || !pay(q.cost, `Pay for ${poolName(p)}`)) return;
  const r = CTL.roll({ dice: q.dice, chance: q.chance, again: q.again, rote: p.rote });
  const ext = p.ext ? { ...p.ext, got: p.ext.got + r.wins, rolls: p.ext.rolls + 1 } : null;
  const result = { ...r, name: poolName(p), pool: q.dice, paid: costText(q.cost), ext, deal: p.deal, gain: p.gain ? r.wins : 0, at: Date.now() };
  // Willpower, Glamour and a Contract's price are paid once
  set({ result, more: false, pool: { ...p, wp: false, glam: 0, cost: null, ext } });
  store.note({ at: result.at, who: c.name, name: result.name, pool: q.chance ? 'chance die' : `${q.dice} dice`, wins: r.wins, outcome: r.outcome });
}
/* Glamour won by harvesting goes to the pool, up to what Wyrd can hold. */
function harvest() {
  const c = me(), n = Math.min(ui.result.gain, Math.max(0, CTL.derived(c).glamour.v - c.glamour));
  if (n) ed('Harvest Glamour', d => { d.glamour += n; });
  set({ result: { ...ui.result, gain: 0 } });
  toast(n ? `+${n} Glamour. You hold ${c.glamour + n}.` : 'You can’t hold any more Glamour.', !!n);
}
function rollInit() {
  const c = me(), mod = CTL.derived(c).init.v, die = CTL.d10();
  set({ result: { init: true, die, mod, name: 'Initiative', at: Date.now() }, pool: null, more: false });
  store.note({ at: Date.now(), who: c.name, name: 'Initiative', pool: `${die} + ${mod}`, wins: die + mod, outcome: 'init' });
}

/* A Contract clause, ready to roll. */
function useClause(from, x, free = false) {
  const cost = { g: x.g, wp: x.wp };
  if (!x.pool.length) { if (pay(free ? { g: 0, wp: x.wp } : cost, x.name)) { closeSheet(); toast(`${x.name}: ${free && !x.wp ? 'the catch is met, no cost' : `paid ${costText(free ? { g: 0, wp: x.wp } : cost)}`}`, true); } return; }
  load({ name: x.name, parts: [...new Set(x.pool)], contract: true, cost, free, less: x.less ? { label: `Target’s ${x.less}`, n: 0 } : null,
    ext: x.ext ? { need: x.ext === true ? 0 : x.ext, got: 0, rolls: 0 } : null, note: x.vs ? `The target rolls ${x.vs} against you.` : '' });
}
/* A paid gift from a seeming or a kith: a switch for the scene, or a roll. */
function usePower(p) {
  if (p.roll) return load({ name: p.name, parts: p.roll, cost: { g: p.g || 0, wp: 0 }, ext: p.ext ? { need: p.ext, got: 0, rolls: 0 } : null });
  if (me().scene[p.id]) { ed(`End ${p.name}`, c => { c.scene[p.id] = false; }); return; }
  const c = me();
  if (c.glamour < p.g) return toast(`That needs ${p.g} Glamour. You have ${c.glamour}.`);
  ed(p.name, d => { d.glamour -= p.g; d.scene[p.id] = true; }); toast(`${p.name} is on. Paid ${p.g} Glamour.`, true);
}

/* ---- small controls ---- */
const petals = Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180, x = 12 + Math.cos(a) * 5.4, y = 12 + Math.sin(a) * 5.4; return `M${x + 3.3} ${y}a3.300 3.300 0 1 1-6.600 0a3.300 3.300 0 1 1 6.600 0`; }).join('');
const ICONS = {
  play: 'M12 2.500 21.500 10v4L12 21.500 2.500 14v-4zM12 2.500 17.500 13 12 16.500 6.500 13zM2.500 10l4 3M21.500 10l-4 3M12 16.500v5',
  traits: 'M4 6h8M4 12h8M4 18h8M17 6h.01M17 12h.01M17 18h.01M21 6h.01M21 12h.01', magic: petals + 'M13.800 12a1.800 1.800 0 1 1-3.600 0a1.800 1.800 0 1 1 3.600 0',
  story: 'M7 3h12v18H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM5 18.500A2 2 0 0 1 7 17h12M9 7.500h6M9 11h6', rules: 'M12 6C10 4.500 7 4 3 4v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14',
  people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500M16 3.300a4 4 0 0 1 0 7.400M18.500 15c2.200.9 3.500 3 3.500 6',
  edit: 'M4 20l1-4.200L16.300 4.500a2.100 2.100 0 0 1 3 3L8 18.900zM14 6.800l3 3', undo: 'M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6 6 18',
  down: 'M6 9l6 6 6-6', right: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6', check: 'M5 12.500l4.500 4.500L19 7.500', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 20 20', more: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
};
const Icon = ({ n }) => html`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d=${ICONS[n]}/></svg>`;

/* Rating dots, drawn as haws on the hedge. Blossom marks what a mode adds for now. */
const Dots = ({ n, base = n, max = 5, of = '' }) => html`<span class="dots" role="img" aria-label=${`${of ? of + ' ' : ''}${n}${n !== base ? `, normally ${base}` : ''}`}>
  ${Array.from({ length: Math.max(max, n, base) }, (_, i) => html`<i key=${i} class=${i < Math.min(n, base) ? 'on' : i < n ? 'up' : i < base ? 'dn' : ''}/>`)}</span>`;

const Rater = ({ name, n, min = 0, max = 5, onSet, children }) => html`<span class="rater" role="group" aria-label=${name}>
  <button class="sq" aria-label=${`Lower ${name}`} disabled=${n <= min} onClick=${() => onSet(n - 1)}><${Icon} n="minus"/></button>
  ${children || html`<${Dots} n=${n} max=${max} of=${name}/>`}
  <button class="sq" aria-label=${`Raise ${name}`} disabled=${n >= max} onClick=${() => onSet(n + 1)}><${Icon} n="plus"/></button></span>`;
const Stepper = ({ name, n, min = 0, max = 999, onSet, show }) => html`<${Rater} name=${name} n=${n} min=${min} max=${max} onSet=${onSet}><output>${show ?? minus(n)}</output><//>`;

const Chip = ({ on, onClick, children, title }) => html`<button class="chip" aria-pressed=${!!on} onClick=${onClick} title=${title}>${on && html`<${Icon} n="check"/>`}${children}</button>`;
const Btn = ({ kind = '', icon, children, ...rest }) => html`<button class=${cx('btn', kind)} ...${rest}>${icon && html`<${Icon} n=${icon}/>`}${children}</button>`;

let fieldNo = 0;
/* A labelled text field for one property of the open character, or for any value with `onSet`. */
function Field({ label, value, onSet, area, hint, id, type = 'text', placeholder }) {
  const own = useRef(id || 'f' + ++fieldNo).current, ref = useRef();
  useLayoutEffect(() => { const e = ref.current; if (area && e) { e.style.height = 'auto'; e.style.height = Math.max(e.scrollHeight + 2, 92) + 'px'; } }, [value, area]);
  const props = { id: own, value: value ?? '', dir: 'auto', placeholder, onInput: e => onSet(e.target.value), ref, autocomplete: 'off' };
  return html`<div class="field"><label for=${own}>${label}</label>${area ? html`<textarea rows="3" ...${props}/>` : html`<input type=${type} ...${props}/>`}${hint && html`<small>${hint}</small>`}</div>`;
}
function Select({ label, value, options, onSet, id }) {
  const own = useRef(id || 'f' + ++fieldNo).current;
  return html`<div class="field"><label for=${own}>${label}</label><select id=${own} value=${value} onChange=${e => onSet(e.target.value)}>${options.map(([k, t]) => html`<option key=${k} value=${k} selected=${k === value}>${t}</option>`)}</select></div>`;
}

const Band = ({ id, title, aside, children, kind = '' }) => html`<section class=${cx('band', kind)} id=${id}>${title && html`<div class="head"><h2>${title}</h2>${aside}</div>`}${children}</section>`;

/* A sheet from the bottom on a phone, a window in the middle on a wide screen. */
function Sheet({ title, children, foot, wide }) {
  const ref = useRef();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.open && d.close(); }, []);
  return html`<dialog ref=${ref} class=${cx('sheet', wide && 'wide')} aria-label=${title} onCancel=${e => { e.preventDefault(); closeSheet(); }} onClick=${e => { if (e.target === ref.current) closeSheet(); }}>
    <div class="sheet-in"><header><h2 dir="auto">${title}</h2><button class="sq" aria-label="Close" onClick=${closeSheet}><${Icon} n="x"/></button></header>
    <div class="sheet-body">${children}</div>${foot && html`<footer>${foot}</footer>`}</div></dialog>`;
}

/* Choose something from a long list, or write your own. items: { k, name, sub, group, tag } */
function Picker({ title, items, onPick, own, hint }) {
  const [q, setQ] = useState(''), find = q.trim().toLowerCase();
  const list = items.filter(x => !find || `${x.name} ${x.sub || ''} ${x.group || ''}`.toLowerCase().includes(find));
  let group = null;
  return html`<${Sheet} title=${title}>
    <div class="find"><${Icon} n="search"/><input id="pick-q" type="search" placeholder="Search" aria-label="Search" value=${q} onInput=${e => setQ(e.target.value)} dir="auto" autocomplete="off"/></div>
    ${hint && html`<p class="dim">${hint}</p>`}
    <div class="rows">${list.map(x => { const h = x.group && x.group !== group ? html`<h3>${group = x.group}</h3>` : null; return html`${h}<button key=${x.k} class="row" onClick=${() => onPick(x)} disabled=${x.off}><span><b>${x.name}</b>${x.sub && html`<small>${x.sub}</small>`}</span>${x.tag && html`<em>${x.tag}</em>`}</button>`; })}</div>
    ${!list.length && html`<p class="dim">Nothing matches “${q}”.</p>`}
    ${own && html`<div class="own"><${Btn} icon="plus" onClick=${() => own(q.trim())}>${q.trim() ? `Add “${q.trim()}”` : 'Write your own'}<//></div>`}
  <//>`;
}

/* Lines of a rules text: "- " makes a list, "a | b" a two-column table. */
function Text({ lines }) {
  const out = []; let list = null, table = null;
  for (const l of lines) {
    if (l.startsWith('- ')) { table = null; if (!list) out.push(list = { ul: [] }); list.ul.push(l.slice(2)); }
    else if (l.includes(' | ')) { list = null; if (!table) out.push(table = { dl: [] }); table.dl.push(l.split(' | ')); }
    else { list = table = null; out.push(l); }
  }
  return out.map((x, i) => (x.ul ? html`<ul key=${i}>${x.ul.map(t => html`<li key=${t}>${t}</li>`)}</ul>` : x.dl ? html`<dl key=${i} class="pairs">${x.dl.map(([a, b]) => html`<div key=${a}><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>` : html`<p key=${i}>${x}</p>`));
}

return { html, render, useState, useEffect, useLayoutEffect, useRef, useMemo, cx, minus, signed, many, ui, set, use, me, ed, toast, undo, go, sheet, closeSheet, load, pick, tune, clearPool, poolName, pay, costText, rollPool, rollInit, harvest,
  useClause, usePower, Icon, Dots, Rater, Stepper, Chip, Btn, Field, Select, Band, Sheet, Picker, Text, get store() { return store; }, set draw(f) { draw = f; } };
})();
