/* The rules as plain functions: no page, no storage, so they can be tested on their own. */
{
const { ATTRS, SKILLS, GROUPS, SEEMINGS, KITHS, COURTS, WYRD } = CTL;
const byKey = {};
for (const a of ATTRS) byKey[a.k] = { ...a, kind: 'attr' };
for (const s of SKILLS) byKey[s.k] = { ...s, kind: 'skill' };
byKey.wyrd = { k: 'wyrd', name: 'Wyrd', kind: 'other' };
byKey.clarity = { k: 'clarity', name: 'Clarity', kind: 'other' };
byKey.mantle = { k: 'mantle', name: 'Mantle', kind: 'other' };
CTL.TRAIT = byKey;

const uid = () => Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 7);
const clone = v => JSON.parse(JSON.stringify(v));
const sum = list => list.reduce((a, b) => a + b, 0);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/* ---- a new character ---- */
function blank(over = {}) {
  const c = {
    v: 1, name: '', player: '', chronicle: '', concept: '', virtue: '', vice: '', seeming: '', kith: '', kithName: '', court: '', entitlement: '',
    attrs: {}, skills: {}, specs: [], merits: [], flaws: '', contracts: [], goblin: [],
    wyrd: 1, clarity: 7, size: 5, armor: { g: 0, b: 0 },
    health: { b: 0, l: 0, a: 0 }, wp: { spent: 0, lost: 0 }, glamour: 5,
    rules: { defense: 'classic' }, modes: [], scene: {}, trackers: [],
    quick: [
      { id: 'q-notice', name: 'Notice things', parts: ['wits', 'com'] },
      { id: 'q-resist', name: 'Keep your nerve', parts: ['res', 'com'] },
      { id: 'q-dodge', name: 'Stealth', parts: ['dex', 'stealth'] },
    ],
    weapons: [], vehicles: [], tokens: [], pledges: [], xp: [], equipment: '', conditions: '', mien: '', mask: '', keeper: '', notes: '',
    making: true, created: Date.now(), changed: Date.now(),
  };
  for (const a of ATTRS) c.attrs[a.k] = 1;
  for (const s of SKILLS) c.skills[s.k] = 0;
  return Object.assign(c, over);
}

/* Fill in whatever an older, shorter or hand-written sheet leaves out. */
function normal(raw) {
  const base = blank({ making: false, quick: [] });
  const c = { ...base, ...(raw && typeof raw === 'object' ? raw : {}) };
  for (const k of ['attrs', 'skills', 'armor', 'health', 'wp', 'rules', 'scene']) c[k] = { ...base[k], ...(c[k] && typeof c[k] === 'object' ? c[k] : {}) };
  for (const k of ['specs', 'merits', 'contracts', 'goblin', 'modes', 'trackers', 'quick', 'weapons', 'vehicles', 'tokens', 'pledges', 'xp']) c[k] = Array.isArray(c[k]) ? c[k].filter(x => x !== null && x !== undefined) : [];
  for (const k of ['name', 'player', 'chronicle', 'concept', 'virtue', 'vice', 'seeming', 'kith', 'kithName', 'court', 'entitlement', 'flaws', 'equipment', 'conditions', 'mien', 'mask', 'keeper', 'notes']) c[k] = c[k] === null || c[k] === undefined ? '' : String(c[k]);
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v !== null ? Math.trunc(+v) : d);
  for (const a of ATTRS) c.attrs[a.k] = clamp(num(c.attrs[a.k], 1), 0, 10);
  for (const s of SKILLS) c.skills[s.k] = clamp(num(c.skills[s.k], 0), 0, 10);
  c.wyrd = clamp(num(c.wyrd, 1), 1, 10); c.clarity = clamp(num(c.clarity, 7), 0, 10); c.size = clamp(num(c.size, 5), 1, 30);
  for (const k of ['g', 'b']) c.armor[k] = clamp(num(c.armor[k], 0), 0, 20);
  for (const k of ['b', 'l', 'a']) c.health[k] = clamp(num(c.health[k], 0), 0, 99);
  c.wp.spent = clamp(num(c.wp.spent, 0), 0, 20); c.wp.lost = clamp(num(c.wp.lost, 0), 0, 20); c.glamour = clamp(num(c.glamour, 0), 0, 100);
  return c;
}

/* ---- modifiers from modes, scene powers, kith, court and Merits ---- */
const seeming = c => SEEMINGS[c.seeming];
const kith = c => KITHS[c.kith];
const court = c => COURTS[c.court];
const meritOf = m => CTL.MERITS.find(x => x.k === m.ref) || null;
const mantle = c => { const m = c.merits.find(x => x.ref === 'mantle'); return m ? m.dots : 0; };
const powers = c => [...(seeming(c)?.powers || []), ...(kith(c)?.powers || [])];

function amount(c, n, dots = 0) {
  if (typeof n === 'number') return n;
  if (n === 'wyrd') return c.wyrd;
  if (n === 'halfwyrd') return Math.floor(c.wyrd / 2);
  if (n === 'dots') return dots;
  if (n === 'halfdots') return Math.floor(dots / 2);
  if (byKey[n]) return val(c, n);
  return 0;
}

function mods(c) {
  const out = [];
  const add = (list, from, dots) => { for (const m of list || []) if (!m.at || mantle(c) >= m.at) out.push({ s: m.s, op: m.op || '+', n: amount(c, m.n, dots), from }); };
  for (const m of c.modes) if (m && m.on) for (const x of m.mods || []) out.push({ s: x.s, op: x.op || '+', n: +x.n || 0, from: m.name || 'Mode' });
  for (const p of powers(c)) if (c.scene[p.id]) add(p.mods, p.name);
  add(kith(c)?.mods, kith(c)?.name);
  add(court(c)?.mods, (court(c)?.name || '') + ' Mantle');
  for (const m of c.merits) add(meritOf(m)?.mods, m.name, m.dots);
  return out;
}

/* A value after its modifiers: "=" replaces it, "+" and "-" then add up. */
function apply(c, stat, base) {
  let v = base; const why = [];
  const list = mods(c).filter(m => m.s === stat);
  for (const m of list) if (m.op === '=') { v = m.n; why.length = 0; why.push(`${m.from}: ${m.n}`); }
  for (const m of list) if (m.op !== '=' && m.n) { const n = m.op === '-' ? -m.n : m.n; v += n; why.push(`${m.from} ${n > 0 ? '+' : '−'}${Math.abs(n)}`); }
  return { v, why, set: list.some(m => m.op === '=') };
}

function rated(c, k) {
  if (k === 'wyrd') return c.wyrd;
  if (k === 'clarity') return c.clarity;
  if (k === 'mantle') return mantle(c);
  return byKey[k]?.kind === 'attr' ? c.attrs[k] || 0 : c.skills[k] || 0;
}
/* Attributes and Skills only listen to modes, which keeps `amount` from going round in circles. */
function val(c, k) {
  let v = rated(c, k);
  for (const m of c.modes) if (m && m.on) for (const x of m.mods || []) if (x.s === k) v = x.op === '=' ? +x.n || 0 : v + (x.op === '-' ? -1 : 1) * (+x.n || 0);
  return Math.max(0, v);
}

/* ---- derived traits, each with the sum that made it ---- */
function derived(c) {
  const v = k => val(c, k), out = {};
  const put = (k, base, how) => { const r = apply(c, k, base); out[k] = { v: Math.max(0, r.v), how: r.set ? r.why.join(', ') : [how, ...r.why].join(', ') }; };
  put('size', c.size, `Size ${c.size}`);
  put('health', v('sta') + out.size.v, `Stamina ${v('sta')} + Size ${out.size.v}`);
  const wpMax = v('res') + v('com') - c.wp.lost;
  put('willpower', wpMax, `Resolve ${v('res')} + Composure ${v('com')}${c.wp.lost ? ` − ${c.wp.lost} given up` : ''}`);
  const low = Math.min(v('dex'), v('wits')), ath = c.rules.defense === 'athletics' ? v('athletics') : 0;
  put('defense', low + ath, `Lower of Dexterity ${v('dex')} and Wits ${v('wits')}${c.rules.defense === 'athletics' ? ` + Athletics ${ath}` : ''}`);
  const special = c.merits.map(m => meritOf(m)?.dodge).filter(Boolean).map(k => ({ k, n: out.defense.v + v(k) })).sort((a, b) => b.n - a.n)[0];
  const times = kith(c)?.dodge || 2, plain = out.defense.v * times;
  if (special && special.n > plain) put('dodge', special.n, `Defense ${out.defense.v} + ${byKey[special.k].name} ${v(special.k)}`);
  else put('dodge', plain, `Defense ${out.defense.v} × ${times}`);
  put('speed', v('str') + v('dex') + 5, `Strength ${v('str')} + Dexterity ${v('dex')} + 5`);
  put('init', v('dex') + v('com'), `Dexterity ${v('dex')} + Composure ${v('com')}`);
  put('armor', c.armor.g, `General ${c.armor.g}`);
  // Armor from a power or a court protects against bullets as well
  const plus = out.armor.v - c.armor.g;
  put('ballistic', Math.max(0, c.armor.b + plus), `Against bullets ${c.armor.b}${plus ? ` ${plus > 0 ? '+' : '−'} ${Math.abs(plus)}` : ''}`);
  const w = WYRD[c.wyrd];
  out.glamour = { v: w[1], how: `Wyrd ${c.wyrd} holds ${w[1]}` };
  out.perTurn = { v: w[2], how: `Wyrd ${c.wyrd} spends ${w[2]} a turn` };
  out.cap = { v: w[0], how: `Wyrd ${c.wyrd}` };
  const look = clarityLook(c);
  out.notice = { v: Math.max(0, v('wits') + v('com') + look), how: `Wits ${v('wits')} + Composure ${v('com')}${look ? ` ${look > 0 ? '+' : '−'} ${Math.abs(look)} from Clarity` : ''}` };
  return out;
}
const clarityLook = c => (c.clarity >= 8 ? 2 : c.clarity < 7 ? -Math.floor((7 - c.clarity) / 2) : 0);

/* ---- Health ---- */
const maxHealth = c => derived(c).health.v;
const filled = h => h.b + h.l + h.a;
function hurt(h, max, type, n = 1) {
  const x = { b: h.b, l: h.l, a: h.a };
  for (let i = 0; i < n; i++) {
    if (filled(x) < max) x[type]++;
    else if (x.b > 0) { x.b--; if (type === 'a') x.a++; else x.l++; }
    else if (x.l > 0) { x.l--; x.a++; }
  }
  return x;
}
/* Healing takes the mildest wound first, unless a kind is named. */
function heal(h, type) {
  const x = { b: h.b, l: h.l, a: h.a }, t = type || (x.b ? 'b' : x.l ? 'l' : 'a');
  x[t] = Math.max(0, x[t] - 1);
  return x;
}
function wounds(c) {
  const max = maxHealth(c), left = max - filled(c.health);
  const raw = left <= 0 ? 3 : left === 1 ? 2 : left === 2 ? 1 : 0;
  const tough = sum(c.merits.filter(m => meritOf(m)?.wounds).map(m => m.dots));
  const pen = Math.max(0, raw - tough);
  let state = '';
  if (left <= 0) state = c.health.b ? 'Roll Stamina each turn or pass out.' : c.health.l ? 'Dying: one box turns aggravated every minute without help.' : 'Dead.';
  return { max, left: Math.max(0, left), raw, pen, state };
}

/* ---- dice pools ---- */
const matches = (fx, keys, isContract) => {
  if (fx.contract && !isContract) return false;
  if (fx.unless && fx.unless.some(k => keys.has(k))) return false;
  if (fx.both) return fx.both.every(k => keys.has(k));
  if (fx.group) return [...keys].some(k => byKey[k]?.g === fx.group);
  const any = [...(fx.attrs || []), ...(fx.skills || [])];
  return any.length ? any.some(k => keys.has(k)) : !!fx.contract;
};

function untrained(c, skill) {
  const s = byKey[skill], k = kith(c), base = GROUPS.find(g => g.k === s.g).un;
  const own = k?.un?.[skill] ?? seeming(c)?.un?.[s.g];
  return { n: own ?? base, from: k?.un?.[skill] !== undefined ? k.name : own !== undefined ? seeming(c).name : '' };
}

const emptyPool = (over = {}) => ({ name: '', parts: [], extra: [], mod: 0, less: null, on: {}, off: {}, again: null, rote: false, wp: false, glam: 0, cost: null, free: false, contract: false, ext: null, note: '', ...over });

/* Work out a pool: its dice, where they come from, what the player can switch on, and what it costs. */
function pool(c, p) {
  const keys = new Set(p.parts), d = derived(c), lines = [], options = [], warn = [];
  const parts = p.parts.map(k => ({ k, name: byKey[k]?.name || k, n: val(c, k) }));
  const auto = (key, label, n) => { const off = !!p.off[key]; lines.push({ key, label, n, off }); };
  const option = o => options.push({ ...o, on: !!p.on[o.key] });

  for (const k of keys) if (byKey[k]?.kind === 'skill' && val(c, k) === 0) {
    const u = untrained(c, k);
    if (u.n) auto('un-' + k, `No dots in ${byKey[k].name}${u.from ? ` (${u.from})` : ''}`, u.n);
  }
  const w = wounds(c);
  if (w.pen) auto('wounds', 'Wounds', -w.pen);

  for (const s of c.specs) if (keys.has(s.skill)) option({ key: 'spec-' + s.id, label: s.name || byKey[s.skill].name, dice: 1, kind: 'specialty' });
  if (keys.has('drive')) for (const v of c.vehicles) option({ key: 'car-' + v.id, label: `Handling: ${v.name || 'vehicle'}`, dice: +v.handling || 0 });

  let boost = null, agains = [];
  const take = (fx, from, dots, id) => {
    if (fx.at && mantle(c) < fx.at) return;
    if (!matches(fx, keys, p.contract)) return;
    if (fx.scene && !c.scene[fx.scene]) return;
    const key = `${id}-${fx.ask || (fx.again ?? 'd')}`, n = fx.dice === undefined ? 0 : amount(c, fx.dice, dots);
    if (fx.boost) { boost = boost || { from, note: fx.note || '' }; return; }
    if (fx.ask) {
      option({ key, label: fx.ask, dice: n, again: fx.again });
      if (p.on[key] && fx.again !== undefined) agains.push({ n: fx.again, from: fx.ask });
      return;
    }
    if (fx.again !== undefined) agains.push({ n: fx.again, from });
    if (n) auto(key, from, n);
  };
  const s = seeming(c), k = kith(c), ct = court(c);
  for (const fx of s?.fx || []) take(fx, s.name, 0, 'seeming');
  for (const fx of k?.fx || []) take(fx, k.name, 0, 'kith');
  for (const fx of ct?.fx || []) take(fx, `${ct.name} Mantle`, mantle(c), 'mantle');
  c.merits.forEach(m => { for (const fx of meritOf(m)?.fx || []) take(fx, m.name, m.dots, 'merit-' + m.id); });

  if (keys.has('wits') && keys.has('com') && keys.size === 2) { const look = clarityLook(c); if (look) auto('clarity', `Clarity ${c.clarity}, to notice things`, look); }

  // 10-again: a curse wins over a gift, and the player's own choice wins over both
  const curse = agains.find(a => a.n === 0), gift = agains.filter(a => a.n > 0).sort((a, b) => a.n - b.n)[0];
  if (p.weaponAgain && p.weaponAgain < 10) agains.push({ n: p.weaponAgain, from: 'Weapon' });
  const best = curse || [gift, p.weaponAgain && p.weaponAgain < 10 ? { n: p.weaponAgain, from: 'Weapon' } : null].filter(Boolean).sort((a, b) => a.n - b.n)[0];
  const again = p.again !== null && p.again !== undefined ? p.again : best ? best.n : 10;
  const why = p.again !== null && p.again !== undefined ? 'Your choice' : best ? best.from : '';

  const wpDice = p.wp ? (keys.has('str') && c.court === 'summer' && mantle(c) >= 1 ? 4 : 3) : 0;
  const wpLeft = Math.max(0, d.willpower.v - c.wp.spent);
  const glamMax = boost ? Math.min(c.glamour, d.perTurn.v) : 0, glam = boost ? clamp(p.glam || 0, 0, glamMax) : 0;
  const less = p.less ? +p.less.n || 0 : 0;

  const total = sum(parts.map(x => x.n)) + sum(p.extra.map(x => +x.n || 0)) + sum(lines.filter(l => !l.off).map(l => l.n))
    + sum(options.filter(o => o.on).map(o => o.dice || 0)) + (+p.mod || 0) + wpDice + glam - less;

  const cost = { g: (p.cost && !p.free ? p.cost.g || 0 : 0) + glam, wp: (p.cost ? p.cost.wp || 0 : 0) + (p.wp ? 1 : 0) };
  if (cost.g > c.glamour) warn.push(`Needs ${cost.g} Glamour, and you have ${c.glamour}.`);
  else if (cost.g > d.perTurn.v) warn.push(`${cost.g} Glamour takes ${Math.ceil(cost.g / d.perTurn.v)} turns to spend at Wyrd ${c.wyrd}.`);
  if (cost.wp > wpLeft) warn.push(wpLeft ? `Needs ${cost.wp} Willpower, and you have ${wpLeft}.` : 'No Willpower left.');

  return { parts, lines, options, boost, glam, glamMax, wpDice, wpLeft, total, chance: total < 1, dice: Math.max(1, total), again, why, cost, warn, empty: !p.parts.length && !p.extra.length };
}

/* ---- rolling ---- */
function d10() {
  // Even odds: throw away the few values that would favor low numbers
  const box = new Uint8Array(1);
  do crypto.getRandomValues(box); while (box[0] >= 250);
  return (box[0] % 10) + 1;
}
/* Each entry of `dice` is one die on the table; `extra` marks rerolls from 10-again, `lost` a die that a rote reroll replaced. */
function roll({ dice, chance = false, again = 10, rote = false }, die = d10) {
  const out = [], hit = n => (chance ? n === 10 : n >= 8);
  const more = n => !chance && again > 0 && n >= again;
  for (let i = 0; i < (chance ? 1 : dice); i++) {
    let n = die();
    if (rote && !hit(n)) { out.push({ n, hit: false, lost: true }); n = die(); }
    out.push({ n, hit: hit(n) });
    while (more(n)) { n = die(); out.push({ n, hit: hit(n), extra: true }); }
  }
  const live = out.filter(x => !x.lost), wins = live.filter(x => x.hit).length;
  const outcome = wins >= 5 ? 'exceptional' : wins ? 'success' : chance && live[0].n === 1 ? 'dramatic' : 'failure';
  return { dice: out, wins, outcome, chance };
}
/* Chance of at least one success. Extra rolls only follow a success, so 10-again never changes it. */
const odds = ({ dice, chance, rote }) => { const miss = chance ? 0.9 : 0.7; return 1 - Math.pow(rote ? miss * miss : miss, chance ? 1 : dice); };

/* ---- Contracts ---- */
const contractOf = k => CTL.CONTRACTS.find(x => x.k === k) || null;
function affinity(c, k) {
  const x = contractOf(k);
  if (!x) return false;
  return x.group === 'universal' || x.for === c.seeming || (x.group === 'court' && x.for === c.court);
}
const courtNeeds = n => (n < 2 ? null : { mantle: n - 1, goodwill: n < 5 ? n + 1 : null });

/* ---- Experience ---- */
function price(c, what, to, k) {
  const row = CTL.XP.find(x => x.k === what);
  if (!row) return 0;
  if (what === 'affinity' && kith(c)?.price?.[k]) return kith(c).price[k] * to;
  return row.flat ?? row.per * to;
}
const xpLeft = c => sum(c.xp.map(x => +x.n || 0));
const xpEarned = c => sum(c.xp.filter(x => x.n > 0).map(x => +x.n));

/* ---- character creation ---- */
/* The fifth dot costs two. */
const dotsCost = n => n + (n >= 5 ? 1 : 0);
function creation(c) {
  const spend = (list, budget) => {
    const rows = GROUPS.map(g => ({ g, n: sum(list.filter(t => t.g === g.k).map(t => t.cost)) }));
    const order = [...rows].sort((a, b) => b.n - a.n);
    order.forEach((r, i) => { r.of = budget[i]; });
    return rows;
  };
  const attrs = spend(ATTRS.map(a => ({ g: a.g, cost: dotsCost(c.attrs[a.k]) - 1 })), [5, 4, 3]);
  const skills = spend(SKILLS.map(s => ({ g: s.g, cost: dotsCost(c.skills[s.k]) })), [11, 7, 4]);
  const contracts = sum(c.contracts.map(x => x.dots)) + sum(c.goblin.map(k => CTL.GOBLIN.clauses.find(g => g.k === k)?.n || 0));
  const own = sum(c.contracts.filter(x => x.ref && affinity(c, x.ref) && contractOf(x.ref)?.group !== 'universal').map(x => x.dots));
  const merits = sum(c.merits.map(m => dotsCost(m.dots))) + (c.wyrd - 1) * 3;
  const freeOk = c.specs.some(s => ['athletics', 'brawl', 'stealth'].includes(s.skill));
  const row = (k, name, n, of, extra = '') => ({ k, name, n, of, ok: n === of && !extra, extra });
  return {
    attrs, skills,
    steps: [
      { k: 'seeming', name: 'Seeming and kith', ok: !!c.seeming, extra: c.seeming ? '' : 'Pick a seeming.' },
      { k: 'attrs', name: 'Attributes', ok: attrs.every(r => r.n === r.of), rows: attrs },
      { k: 'skills', name: 'Skills', ok: skills.every(r => r.n === r.of), rows: skills },
      row('specs', 'Specialties', c.specs.length, 4, c.specs.length === 4 && !freeOk ? 'One must be in Athletics, Brawl or Stealth.' : ''),
      row('contracts', 'Contracts', contracts, 5, contracts === 5 && own < 2 ? 'At least 2 dots must be in your seeming’s or court’s Contracts.' : ''),
      row('merits', 'Merits and Wyrd', merits, 7),
      { k: 'name', name: 'Name', ok: !!c.name.trim(), extra: c.name.trim() ? '' : 'Give the character a name.' },
    ],
  };
}

/* ---- pledges ---- */
function pledge(p) {
  const P = CTL.PLEDGE, all = [];
  for (const kind of ['tasks', 'boons', 'sanctions']) for (const x of p[kind] || []) {
    const def = P[kind].find(d => d.k === x.k);
    if (def) all.push({ kind, k: x.k, name: def.name, v: def.v[clamp(x.lv || 0, 0, def.v.length - 1)], needs: def.needs });
  }
  const dur = P.durations.find(d => d.k === p.duration);
  if (dur) all.push({ kind: 'duration', k: dur.k, name: dur.name, v: dur.v });
  const total = sum(all.map(x => x.v)), have = new Set(all.map(x => x.k)), missing = [];
  for (const x of all) for (const n of x.needs || []) if (!have.has(n)) missing.push(`${x.name} needs ${[...P.tasks, ...P.boons, ...P.sanctions].find(d => d.k === n).name}.`);
  for (const [kind, label] of [['tasks', 'a task'], ['boons', 'a boon'], ['sanctions', 'a sanction']]) if (!all.some(x => x.kind === kind)) missing.push(`Add ${label}.`);
  if (!dur) missing.push('Pick a duration.');
  return { all, total, missing, ok: total === 0 && !missing.length };
}

Object.assign(CTL, { uid, clone, sum, clamp, blank, normal, seeming, kith, court, mantle, powers, meritOf, amount, mods, val, rated, derived, clarityLook, filled, hurt, heal, wounds,
  untrained, emptyPool, pool, d10, roll, odds, contractOf, affinity, courtNeeds, price, xpLeft, xpEarned, dotsCost, creation, pledge });
}
