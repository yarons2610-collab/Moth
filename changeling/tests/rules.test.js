/* Run from the changeling folder: node --test */
const test = require('node:test'), eq = require('node:assert/strict');
const CTL = require('./load.js');

/* An invented Wizened motorcyclist, with enough on the sheet to exercise every rule. */
const driver = over => CTL.normal(CTL.blank({
  name: 'Test Rider', seeming: 'wizened', kith: 'brewer', wyrd: 2, clarity: 5, glamour: 5, making: false,
  attrs: { int: 3, wits: 2, res: 3, str: 2, dex: 3, sta: 2, pre: 2, man: 3, com: 2 },
  skills: { crafts: 2, survival: 2, athletics: 1, drive: 3, weaponry: 2, intimidation: 1, empathy: 2 },
  specs: [{ id: 'a', skill: 'crafts', name: 'Engines' }, { id: 'b', skill: 'drive', name: 'Motorbikes' }],
  merits: [{ id: 'm', ref: 'crack-driver', name: 'Crack Driver', dots: 3 }],
  health: { b: 0, l: 1, a: 0 }, wp: { spent: 1 }, rules: { defense: 'athletics' },
  modes: [
    { id: 'gear', name: 'Riding gear', on: false, mods: [{ s: 'dex', op: '+', n: 1 }, { s: 'drive', op: '+', n: 1 }, { s: 'speed', op: '=', n: 14 }, { s: 'size', op: '=', n: 6 }] },
    { id: 'bike', name: 'On the bike', on: false, mods: [{ s: 'defense', op: '=', n: 6 }] },
  ],
  ...over,
}));
const P = (parts, over) => CTL.emptyPool({ parts, ...over });

test('derived traits come out as on paper', () => {
  const d = CTL.derived(driver());
  eq.deepEqual([d.health.v, d.willpower.v, d.defense.v, d.dodge.v, d.speed.v, d.init.v, d.size.v, d.glamour.v, d.perTurn.v], [7, 5, 3, 6, 10, 5, 5, 11, 2]);
  const classic = driver(); classic.rules.defense = 'classic';
  eq.equal(CTL.derived(classic).defense.v, 2);
});

test('modes change traits while they are on, and Health follows Size', () => {
  const c = driver(); c.modes[0].on = true; c.modes[1].on = true;
  const d = CTL.derived(c);
  eq.deepEqual([d.speed.v, d.size.v, d.defense.v, d.init.v, d.health.v], [14, 6, 6, 6, 8]);
  eq.equal(CTL.wounds(c).left, 7);
  eq.equal(CTL.pool(c, P(['dex', 'drive'])).total, 8);
});

test('being bigger brings Health with it, once', () => {
  const giant = driver({ merits: [{ id: 'g', ref: 'giant', name: 'Giant', dots: 4 }] });
  eq.deepEqual([CTL.derived(giant).size.v, CTL.derived(giant).health.v], [6, 8]);
  const ogre = driver({ seeming: 'ogre', kith: 'gargantuan', wyrd: 3 }); ogre.scene.gargantuan = true;
  eq.deepEqual([CTL.derived(ogre).size.v, CTL.derived(ogre).health.v], [8, 10]);
});

test('damage fills, spills over and heals in the right order', () => {
  eq.deepEqual(CTL.hurt({ b: 0, l: 0, a: 0 }, 8, 'b', 3), { b: 3, l: 0, a: 0 });
  eq.deepEqual(CTL.hurt({ b: 8, l: 0, a: 0 }, 8, 'b', 2), { b: 6, l: 2, a: 0 });
  eq.deepEqual(CTL.hurt({ b: 1, l: 7, a: 0 }, 8, 'l', 2), { b: 0, l: 7, a: 1 });
  eq.deepEqual(CTL.hurt({ b: 1, l: 7, a: 0 }, 8, 'a', 1), { b: 0, l: 7, a: 1 });
  eq.deepEqual(CTL.hurt({ b: 0, l: 0, a: 8 }, 8, 'a', 1), { b: 0, l: 0, a: 8 });
  eq.deepEqual(CTL.heal({ b: 1, l: 2, a: 1 }), { b: 0, l: 2, a: 1 });
  eq.deepEqual(CTL.heal({ b: 0, l: 2, a: 1 }), { b: 0, l: 1, a: 1 });
});

test('wound penalties start three boxes from the end', () => {
  const pen = (n, over) => CTL.wounds(driver({ health: { b: n, l: 0, a: 0 }, ...over })).pen;
  eq.deepEqual([4, 5, 6, 7].map(n => pen(n)), [0, 1, 2, 3]);
  eq.equal(pen(7, { merits: [{ id: 'x', ref: 'iron-stamina', name: 'Iron Stamina', dots: 2 }] }), 1);
});

test('unskilled penalties follow the seeming', () => {
  const total = (seeming, parts, over) => CTL.pool(driver({ seeming, kith: '', ...over }), P(parts)).total;
  eq.equal(total('wizened', ['pre', 'persuasion']), 2 - 2);
  eq.equal(total('fairest', ['pre', 'persuasion']), 2);
  eq.equal(total('ogre', ['pre', 'persuasion']), 2 - 1);
  eq.equal(total('wizened', ['int', 'occult']), 3 - 3);
  eq.equal(total('beast', ['int', 'occult']), 3 - 4);
  eq.equal(total('ogre', ['dex', 'stealth']), 3 - 1);
});

test('seeming gifts and curses change the again rule', () => {
  const c = driver();
  eq.equal(CTL.pool(c, P(['pre', 'intimidation'])).again, 0);
  eq.equal(CTL.pool(c, P(['dex', 'drive'])).again, 10);
  c.scene['wizened-hands'] = true;
  eq.equal(CTL.pool(c, P(['dex', 'drive'])).again, 9);
  eq.equal(CTL.pool(c, P(['pre', 'intimidation'], { again: 10 })).again, 10);
  const ogre = driver({ seeming: 'ogre', kith: '' });
  eq.equal(CTL.pool(ogre, P(['res', 'com'])).again, 0);
  eq.equal(CTL.pool(ogre, P(['wits', 'com'])).again, 10);
  eq.equal(CTL.pool(driver({ kith: 'artist' }), P(['int', 'crafts'])).again, 8);
});

test('options add dice only when they are on', () => {
  const c = driver();
  const q = CTL.pool(c, P(['dex', 'drive']));
  eq.deepEqual(q.options.map(o => [o.label, o.dice, o.on]), [['Motorbikes', 1, false], ['Crack Driver: only driving', 2, false]]);
  const on = Object.fromEntries(q.options.map(o => [o.key, true]));
  eq.equal(CTL.pool(c, P(['dex', 'drive'], { on })).total, 9);
  eq.equal(CTL.pool(c, P(['dex', 'drive'], { on, wp: true, mod: -2 })).total, 10);
});

test('Contracts cost Glamour, and the catch waives it', () => {
  const c = driver(), a = CTL.contractOf('artifice').clauses;
  const p = P(a[0].pool, { contract: true, cost: { g: a[0].g, wp: a[0].wp } });
  eq.deepEqual([CTL.pool(c, p).total, CTL.pool(c, p).cost], [4, { g: 1, wp: 0 }]);
  eq.deepEqual(CTL.pool(c, { ...p, free: true }).cost, { g: 0, wp: 0 });
  const p3 = CTL.pool(c, P(a[2].pool, { contract: true, cost: { g: 3, wp: 0 } }));
  eq.match(p3.warn[0], /2 turns/);
  eq.match(CTL.pool(driver({ glamour: 1 }), P(a[2].pool, { cost: { g: 3, wp: 0 } })).warn[0], /Needs 3 Glamour/);
  eq.equal(CTL.pool(c, P(a[3].pool, { contract: true })).again, 0);
});

test('Glamour adds dice only where the seeming allows it, up to the limit for a turn', () => {
  const c = driver({ seeming: 'ogre', kith: '' });
  eq.equal(CTL.pool(c, P(['str', 'brawl'], { glam: 9 })).glam, 2);
  eq.equal(CTL.pool(c, P(['dex', 'drive'], { glam: 9 })).glam, 0);
});

test('low Clarity dulls the senses, high Clarity sharpens them', () => {
  const at = clarity => CTL.derived(driver({ clarity })).notice.v;
  eq.deepEqual([9, 7, 6, 5, 4, 3, 1].map(at), [6, 4, 4, 3, 3, 2, 1]);
  eq.equal(CTL.pool(driver(), P(['wits', 'com'])).total, 3);
});

test('dice: successes, rerolls, rote and chance', () => {
  const from = list => { const q = [...list]; return () => q.shift(); };
  let r = CTL.roll({ dice: 3 }, from([10, 10, 8, 3, 7]));
  eq.deepEqual([r.wins, r.outcome, r.dice.length], [3, 'success', 5]);
  r = CTL.roll({ dice: 1, again: 9 }, from([9, 9, 2])); eq.equal(r.wins, 2);
  r = CTL.roll({ dice: 1, again: 0 }, from([10])); eq.equal(r.wins, 1);
  r = CTL.roll({ dice: 5 }, from([8, 8, 9, 8, 9])); eq.equal(r.outcome, 'exceptional');
  r = CTL.roll({ dice: 2, rote: true }, from([3, 8, 9])); eq.deepEqual([r.wins, r.dice[0].lost], [2, true]);
  r = CTL.roll({ dice: 1, chance: true }, from([9])); eq.equal(r.outcome, 'failure');
  r = CTL.roll({ dice: 1, chance: true }, from([1])); eq.equal(r.outcome, 'dramatic');
  r = CTL.roll({ dice: 1, chance: true }, from([10])); eq.deepEqual([r.wins, r.dice.length], [1, 1]);
});

test('the dice are fair', () => {
  const n = 200000, count = Array(11).fill(0);
  for (let i = 0; i < n; i++) count[CTL.d10()]++;
  const chi = count.slice(1).reduce((a, x) => a + (x - n / 10) ** 2 / (n / 10), 0);
  eq.equal(count[0], 0);
  eq.ok(chi < 33.7, `chi-square ${chi.toFixed(1)} with 9 degrees of freedom`); // fails about once in 10 000 runs
});

test('the average number of successes is right', () => {
  const mean = o => { let s = 0; for (let i = 0; i < 60000; i++) s += CTL.roll({ dice: 1, ...o }).wins; return s / 60000; };
  eq.ok(Math.abs(mean({ again: 10 }) - 0.3333) < 0.012);
  eq.ok(Math.abs(mean({ again: 9 }) - 0.375) < 0.013);
  eq.ok(Math.abs(mean({ again: 8 }) - 0.4286) < 0.014);
  eq.ok(Math.abs(mean({ again: 0 }) - 0.3) < 0.011);
});

test('Experience prices', () => {
  const c = driver();
  eq.deepEqual([CTL.price(c, 'attr', 2), CTL.price(c, 'skill', 5), CTL.price(c, 'spec', 1), CTL.price(c, 'affinity', 3, 'artifice'), CTL.price(c, 'other', 2), CTL.price(c, 'goblin', 2), CTL.price(c, 'merit', 4), CTL.price(c, 'wyrd', 3), CTL.price(c, 'clarity', 5)],
    [10, 15, 3, 12, 12, 6, 8, 24, 15]);
  eq.equal(CTL.price(driver({ seeming: 'elemental', kith: 'manikin' }), 'affinity', 2, 'artifice'), 10);
});

test('affinity: own seeming, own court and the universal Contracts', () => {
  const c = driver({ court: 'autumn' });
  eq.deepEqual(['artifice', 'dream', 'fleetingautumn', 'stone', 'eternalwinter'].map(k => CTL.affinity(c, k)), [true, true, true, false, false]);
});

test('creation: budgets, and the fifth dot costs two', () => {
  const c = CTL.blank({ seeming: 'wizened', name: 'New' });
  Object.assign(c.attrs, { int: 3, wits: 3, res: 2, str: 2, dex: 3, sta: 2, pre: 2, man: 2, com: 2 });
  let s = CTL.creation(c);
  eq.deepEqual(s.attrs.map(r => [r.n, r.of]), [[5, 5], [4, 4], [3, 3]]);
  c.attrs.int = 5; c.attrs.wits = 1; c.attrs.res = 1;
  s = CTL.creation(c); eq.deepEqual(s.attrs[0], { g: CTL.GROUPS[0], n: 5, of: 5 });
  c.contracts = [{ ref: 'dream', dots: 5 }];
  eq.match(CTL.creation(c).steps.find(x => x.k === 'contracts').extra, /At least 2/);
  c.contracts = [{ ref: 'artifice', dots: 2 }, { ref: 'dream', dots: 3 }];
  eq.equal(CTL.creation(c).steps.find(x => x.k === 'contracts').ok, true);
});

test('pledges must come to zero and keep Fealty complete', () => {
  const easy = { tasks: [{ k: 'endeavor', lv: 1 }], boons: [{ k: 'favor', lv: 1 }], sanctions: [{ k: 'curse', lv: 1 }], duration: 'season' };
  eq.deepEqual([CTL.pledge(easy).total, CTL.pledge(easy).ok], [0, true]);
  eq.equal(CTL.pledge({ ...easy, duration: 'day' }).total, -1);
  const lord = { tasks: [{ k: 'fealty', lv: 0 }], boons: [{ k: 'vassalage', lv: 0 }], sanctions: [{ k: 'curse', lv: 2 }], duration: 'year' };
  eq.match(CTL.pledge(lord).missing.join(), /Fealty needs Banishment/);
  lord.sanctions = [{ k: 'banishment', lv: 0 }]; eq.equal(CTL.pledge(lord).ok, true);
});

test('the data is whole', () => {
  eq.equal(CTL.ATTRS.length, 9); eq.equal(CTL.SKILLS.length, 24); eq.equal(CTL.CONTRACTS.length, 18);
  for (const c of CTL.CONTRACTS) {
    eq.equal(c.clauses.length, 5, c.name);
    for (const x of c.clauses) { eq.ok(x.name && x.text && Number.isInteger(x.g) && Number.isInteger(x.wp), `${c.name} ${x.n}`); for (const k of x.pool) eq.ok(CTL.TRAIT[k], `${x.name}: ${k}`); }
  }
  for (const x of CTL.GOBLIN.clauses) for (const k of x.pool) eq.ok(CTL.TRAIT[k], `${x.name}: ${k}`);
  for (const [k, s] of Object.entries(CTL.SEEMINGS)) { eq.ok(CTL.contractOf(s.contract), k); eq.equal(CTL.contractOf(s.contract).for, k); }
  for (const k of Object.values(CTL.KITHS)) eq.ok(CTL.SEEMINGS[k.of], k.name);
  for (const k of Object.values(CTL.COURTS)) for (const x of k.contracts) eq.ok(CTL.contractOf(x), x);
  eq.equal(new Set(CTL.MERITS.map(m => m.k)).size, CTL.MERITS.length);
  eq.equal(CTL.WYRD.length, 11); eq.deepEqual(CTL.CLARITY.map(x => x.n), [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test('odd or missing data never breaks a sheet', () => {
  for (const raw of [null, {}, { name: 5, attrs: { dex: '4' }, skills: null, health: { l: 'x' }, modes: [null, { on: true }], merits: [{ ref: 'nope', name: 'X', dots: 2 }], seeming: 'dragon', kith: 'dragon', court: 'moon', wyrd: 99 }]) {
    const c = CTL.normal(raw);
    eq.ok(CTL.derived(c).health.v >= 1); CTL.wounds(c); CTL.creation(c); CTL.pool(c, P(['dex', 'drive']));
  }
  eq.equal(CTL.normal({ attrs: { dex: '4' } }).attrs.dex, 4);
});
