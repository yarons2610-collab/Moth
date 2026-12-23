/* The sheets that slide up: details, pickers and small tools. */
{
const { html, cx, signed, many, ui, set, ed, me, toast, go, sheet, closeSheet, load, useClause, costText, Icon, Btn, Chip, Dots, Rater, Stepper, Field, Select, Sheet, Picker } = UI;
const { useState } = UI;
const id = () => CTL.uid();
const S = {};

/* ---- Contracts ---- */
S.clause = ({ c, from, n, goblin }) => {
  const def = from === 'goblin' ? CTL.GOBLIN : CTL.contractOf(from), x = from === 'goblin' ? def.clauses.find(y => y.k === goblin) : def.clauses[n - 1];
  const have = c && (from === 'goblin' ? c.goblin.includes(goblin) : c.contracts.some(y => y.ref === from && y.dots >= n));
  const need = def.group === 'court' ? CTL.courtNeeds(x.n) : null, q = c && x.pool.length ? CTL.pool(c, CTL.emptyPool({ parts: [...new Set(x.pool)], contract: true })) : null;
  const all = !x.g && x.alt, verb = q ? `Roll ${q.chance ? 'a chance die' : many(q.dice, 'die', 'dice')}` : 'Use it';
  const add = () => {
    if (from === 'goblin') ed(`Add ${x.name}`, d => { d.goblin.push(x.k); });
    else ed(`Add ${x.name}`, d => { const y = d.contracts.find(z => z.ref === from); if (y) y.dots = n; else d.contracts.push({ id: id(), ref: from, name: def.name, dots: n, pick: '', note: '' }); });
    toast(`${x.name} is on the sheet.`, true);
  };
  const rows = [['Cost', costText(x) || x.alt || 'Free'], x.alt && !all && ['Or', x.alt], ['Pool', UI.clausePool(x) + (x.less ? ` − target’s ${x.less}` : '')], x.vs && ['Against', `the target’s ${x.vs}`], ['Action', x.act], typeof x.ext === 'number' && ['Needs', `${x.ext} successes`],
    x.catch && ['Catch', x.catch], x.back && ['Drawback', x.back], need && ['Requires', `Mantle ${need.mantle}${need.goodwill ? ` or Court Goodwill ${need.goodwill}` : ''}`]].filter(Boolean);
  return html`<${Sheet} title=${x.name} foot=${c && html`${have
      ? html`<${Btn} kind="main" onClick=${() => useClause(from, x)}>${verb}${x.g || x.wp ? ` for ${costText(x)}` : ''}<//>${x.g > 0 && x.catch && html`<${Btn} onClick=${() => useClause(from, x, true)}>Catch met: ${x.wp ? `${x.wp} Willpower` : 'free'}<//>`}`
      : html`<${Btn} kind="main" icon="plus" onClick=${add}>Add to the sheet<//>`}`}>
    <p class="lead">${x.text}</p><p class="dim">${def.name}${from === 'goblin' ? '' : ','} <${Dots} n=${x.n}/></p>
    <dl class="pairs">${rows.map(([a, b]) => html`<div key=${a}><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>${x.check && html`<p class="check">${x.check} Check the book.</p>`}<//>`;
};
S.contract = ({ c }) => {
  const free = CTL.CONTRACTS.filter(x => x.each || !c.contracts.some(y => y.ref === x.k));
  const items = [...free.filter(x => CTL.affinity(c, x.k)).map(x => ({ ...x, group: 'Affinity' })), ...free.filter(x => !CTL.affinity(c, x.k)).map(x => ({ ...x, group: 'No affinity' }))].map(x => ({ k: x.k, name: x.name, sub: x.about, group: x.group }));
  const put = (ref, name) => { ed(`Add ${name}`, d => { d.contracts.push({ id: id(), ref, name, dots: 1, pick: '', note: '' }); }); closeSheet(); toast(`${name} added at one dot. Raise it with Edit.`, true); };
  return html`<${Picker} title="Add a Contract" items=${items} onPick=${x => put(x.k, x.name)} own=${q => put('', q || 'New Contract')}/>`;
};
S.goblin = ({ c }) => html`<${Picker} title="Goblin Contracts" hint="Tap to add or remove." items=${CTL.GOBLIN.clauses.map(x => ({ k: x.k, name: x.name, sub: x.text, group: many(x.n, 'dot'), tag: c.goblin.includes(x.k) ? 'On the sheet' : '' }))}
  onPick=${x => ed(x.name, d => { d.goblin = d.goblin.includes(x.k) ? d.goblin.filter(k => k !== x.k) : [...d.goblin, x.k]; })}/>`;

/* ---- traits ---- */
S.merit = () => {
  const put = (ref, name, dots) => { ed(`Add ${name}`, d => { d.merits.push({ id: id(), ref, name, dots, note: '' }); }); closeSheet(); toast(`${name} added.`, true); };
  return html`<${Picker} title="Add a Merit" items=${CTL.MERITS.map(m => ({ k: m.k, name: m.name, sub: m.text, group: m.g, tag: m.dots.length > 2 ? `${m.dots[0]}–${m.dots[m.dots.length - 1]}` : m.dots.join(' or '), from: m.dots[0] }))} onPick=${x => put(x.k, x.name, x.from)} own=${q => put('', q || 'New Merit', 1)}/>`;
};
S.spec = ({ c, skill = '', paid = 0 }) => {
  const [k, setK] = useState(skill || CTL.SKILLS.reduce((a, s) => (c.skills[s.k] > c.skills[a.k] ? s : a)).k), [name, setName] = useState('');
  const save = () => { ed(`Specialty: ${name}`, d => { d.specs.push({ id: id(), skill: k, name: name.trim() }); if (paid) d.xp.push({ id: id(), n: -paid, label: `Specialty: ${name.trim()}`, at: Date.now() }); }); closeSheet(); toast(`${CTL.TRAIT[k].name}: ${name.trim()}`, true); };
  return html`<${Sheet} title="Add a specialty" foot=${html`<${Btn} kind="main" disabled=${!name.trim()} onClick=${save}>${paid ? `Add for ${paid} Experience` : 'Add'}<//>`}><${Select} id="spec-skill" label="Skill" value=${k} onSet=${setK} options=${CTL.SKILLS.map(s => [s.k, `${s.name} ${c.skills[s.k] || ''}`])}/><${Field} id="spec-name" label="Specialty" value=${name} onSet=${setName} placeholder="Such as Stunts, Handguns or Fairy tales"/><//>`;
};
S.seeming = ({ c }) => {
  const [s, setS] = useState(c.seeming), [own, setOwn] = useState(c.kithName);
  const done = (kith, kithName = '') => { ed('Seeming and kith', d => { d.seeming = s; d.kith = kith; d.kithName = kithName; }); closeSheet(); };
  if (!s) return html`<${Sheet} title="Choose a seeming"><div class="rows">${Object.entries(CTL.SEEMINGS).map(([k, x]) => html`<button class="row" key=${k} onClick=${() => setS(k)}><span><b>${x.name}</b><small>${x.of}</small><span class="snip">${x.bless}</span></span><${Icon} n="right"/></button>`)}</div><//>`;
  const x = CTL.SEEMINGS[s];
  return html`<${Sheet} title=${x ? x.name : 'Kith'}><button class="btn quiet back" onClick=${() => setS('')}><${Icon} n="left"/>All seemings</button>
    ${x && html`<dl class="gifts"><div><dt>Blessing</dt><dd>${x.bless}</dd></div><div><dt>Curse</dt><dd>${x.curse}</dd></div></dl>`}<h3>Kith</h3>
    <div class="rows">${Object.values(CTL.KITHS).filter(k => k.of === s).map(k => html`<button class="row" key=${k.k} onClick=${() => done(k.k)}><span><b>${k.name}</b><small>${k.text}</small></span>${c.kith === k.k && html`<${Icon} n="check"/>`}</button>`)}<button class="row" onClick=${() => done('')}><span><b>No kith</b></span></button></div>
    <div class="own"><${Field} id="kith-own" label="A kith from another book" value=${own} onSet=${setOwn}/><${Btn} disabled=${!own.trim()} onClick=${() => done('', own.trim())}>Use this<//></div><//>`;
};

/* ---- modes ---- */
const STATS = [...CTL.ATTRS, ...CTL.SKILLS].map(t => [t.k, t.name]), DERIVED = ['defense', 'dodge', 'speed', 'size', 'init', 'armor', 'ballistic', 'health', 'willpower'];
UI.addMode = () => { const n = id(); ed('Add a mode', d => { d.modes.push({ id: n, name: 'New mode', on: false, mods: [{ s: 'defense', op: '+', n: 1 }] }); }); sheet('mode', { id: n }); };
S.mode = ({ c, id: k }) => {
  const m = c.modes.find(x => x.id === k);
  if (!m) return null;
  const on = (fn, join) => ed(m.name || 'Mode', d => fn(d.modes.find(x => x.id === k)), join), opts = [...DERIVED.map(s => [s, UI.statName(s)]), ...STATS];
  return html`<${Sheet} title="Edit a mode" foot=${html`<${Btn} kind="main" onClick=${closeSheet}>Done<//><${Btn} kind="quiet" onClick=${() => { ed(`Remove ${m.name}`, d => { d.modes = d.modes.filter(x => x.id !== k); }); closeSheet(); toast(`${m.name} removed.`, true); }}>Remove<//>`}>
    <p class="dim">A mode is a switch for things like armor, a vehicle or another shape. While it is on, these changes apply.</p>
    <${Field} id="mode-name" label="Name" value=${m.name} onSet=${v => on(x => { x.name = v; }, 'mode' + k)}/>
    ${(m.mods || []).map((x, i) => html`<div class="mod" key=${i}><${Select} id=${'mod-s' + i} label="Changes" value=${x.s} options=${opts} onSet=${v => on(y => { y.mods[i].s = v; })}/><${Select} id=${'mod-o' + i} label="How" value=${x.op} options=${[['+', 'Add'], ['=', 'Set to']]} onSet=${v => on(y => { y.mods[i].op = v; })}/>
      <${Stepper} name=${UI.statName(x.s)} n=${+x.n || 0} min=${-20} max=${99} show=${x.op === '=' ? x.n : signed(+x.n || 0)} onSet=${v => on(y => { y.mods[i].n = v; }, 'mod' + k + i)}/><button class="sq" aria-label=${`Remove ${UI.statName(x.s)}`} onClick=${() => on(y => { y.mods.splice(i, 1); })}><${Icon} n="x"/></button></div>`)}
    <${Btn} icon="plus" onClick=${() => on(y => { y.mods = [...(y.mods || []), { s: 'defense', op: '+', n: 1 }]; })}>Another change<//>
    <div class="line"><span>Show the car in the picture</span><${Chip} on=${m.car} onClick=${() => on(y => { y.car = !y.car; })}>${m.car ? 'Shown' : 'Hidden'}<//></div><p class="dim">A change of Size here doesn’t change Health. Add a Health change if it should.</p><//>`;
};

/* ---- weapons and vehicles ---- */
S.addweapon = () => {
  const put = (w, edit) => { const n = id(); ed(`Add ${w.name}`, d => { d.weapons.push({ id: n, ...w }); }); if (edit) sheet('weapon', { id: n }); else { closeSheet(); toast(`${w.name} added. It is with your rolls.`, true); } };
  return html`<${Picker} title="Add a weapon" items=${CTL.WEAPONS.map(w => ({ k: w.name, name: w.name, w, sub: [`${signed(w.dmg)} ${w.type === 'B' ? 'bashing' : 'lethal'}`, w.range && `range ${w.range}`, w.clip && `clip ${w.clip}`, w.again < 10 && `${w.again}-again`].filter(Boolean).join(', ') }))}
    onPick=${x => put(x.w)} own=${q => put({ name: q || 'New weapon', dmg: 2, type: 'L', range: '', clip: '', pool: ['dex', 'firearms'], again: 10 }, true)}/>`;
};
const POOLS = [['str', 'brawl'], ['str', 'weaponry'], ['dex', 'weaponry'], ['dex', 'firearms'], ['dex', 'athletics']];
S.weapon = ({ c, id: k }) => {
  const w = c.weapons.find(x => x.id === k);
  if (!w) return null;
  const on = (fn, join) => ed(w.name || 'Weapon', d => fn(d.weapons.find(x => x.id === k)), join);
  return html`<${Sheet} title="Weapon" foot=${html`<${Btn} kind="main" onClick=${closeSheet}>Done<//><${Btn} kind="quiet" onClick=${() => { ed(`Remove ${w.name}`, d => { d.weapons = d.weapons.filter(x => x.id !== k); }); closeSheet(); toast(`${w.name} removed.`, true); }}>Remove<//>`}>
    <${Field} id="w-name" label="Name" value=${w.name} onSet=${v => on(x => { x.name = v; }, 'wn')}/>
    <div class="line"><span>Damage dice</span><${Stepper} name="Damage dice" n=${+w.dmg || 0} max=${20} onSet=${n => on(x => { x.dmg = n; }, 'wd')}/></div>
    <fieldset><legend>Damage</legend><div class="chips">${[['L', 'Lethal'], ['B', 'Bashing']].map(([t, name]) => html`<${Chip} key=${t} on=${w.type === t} onClick=${() => on(x => { x.type = t; })}>${name}<//>`)}</div></fieldset>
    <fieldset><legend>Roll</legend><div class="chips">${POOLS.map(p => html`<${Chip} key=${p.join()} on=${(w.pool || []).join() === p.join()} onClick=${() => on(x => { x.pool = p; })}>${p.map(t => CTL.TRAIT[t].name).join(' + ')}<//>`)}</div></fieldset>
    <fieldset><legend>Roll again on</legend><div class="chips">${[10, 9, 8].map(n => html`<${Chip} key=${n} on=${(w.again || 10) === n} onClick=${() => on(x => { x.again = n; })}>${n}-again<//>`)}</div></fieldset>
    <div class="grid2"><${Field} id="w-range" label="Range" value=${w.range} onSet=${v => on(x => { x.range = v; }, 'wr')}/><${Field} id="w-clip" label="Clip" value=${w.clip} onSet=${v => on(x => { x.clip = v; }, 'wc')}/></div><//>`;
};
S.addvehicle = () => {
  const put = (v, edit) => { const n = id(); ed(`Add ${v.name}`, d => { d.vehicles.push({ id: n, damage: 0, ...v }); }); if (edit) sheet('vehicle', { id: n }); else { closeSheet(); toast(`${v.name} added. Its Handling is with your driving rolls.`, true); } };
  return html`<${Picker} title="Add a vehicle" items=${CTL.VEHICLES.map(v => ({ k: v.name, name: v.name, v, sub: `Handling ${v.handling ?? 'not listed'}, Durability ${v.dur}, Structure ${v.structure}${v.safe ? `, safe Speed ${v.safe}` : ''}` }))} onPick=${x => put(CTL.clone(x.v))} own=${q => put({ name: q || 'New vehicle', dur: 3, size: 12, structure: 15, handling: 2, accel: null, safe: null, top: null }, true)}/>`;
};
S.vehicle = ({ c, id: k }) => {
  const v = c.vehicles.find(x => x.id === k);
  if (!v) return null;
  const on = (fn, join) => ed(v.name || 'Vehicle', d => fn(d.vehicles.find(x => x.id === k)), join);
  const num = (key, label, min = 0, max = 60) => html`<div class="line" key=${key}><span>${label}</span><${Stepper} name=${label} n=${+v[key] || 0} min=${min} max=${max} onSet=${n => on(x => { x[key] = n; }, 'v' + key)}/></div>`;
  const wide = (key, label) => html`<${Field} key=${key} id=${'v-' + key} label=${label} type="number" value=${v[key]} onSet=${t => on(x => { x[key] = t === '' ? null : +t; }, 'v' + key)}/>`;
  return html`<${Sheet} title="Vehicle" foot=${html`<${Btn} kind="main" onClick=${closeSheet}>Done<//><${Btn} kind="quiet" onClick=${() => { ed(`Remove ${v.name}`, d => { d.vehicles = d.vehicles.filter(x => x.id !== k); }); closeSheet(); toast(`${v.name} removed.`, true); }}>Remove<//>`}>
    <${Field} id="v-name" label="Name" value=${v.name} onSet=${t => on(x => { x.name = t; }, 'vn')}/>
    ${num('damage', `Damage taken, of ${v.structure || 0} Structure`)}${num('handling', 'Handling', -5, 10)}${num('dur', 'Durability', 0, 20)}${num('size', 'Size', 0, 60)}${num('structure', 'Structure', 0, 90)}
    <div class="grid3">${wide('accel', 'Acceleration')}${wide('safe', 'Safe Speed')}${wide('top', 'Top Speed')}</div><${Field} id="v-note" label="Modifications and notes" area value=${v.note} onSet=${t => on(x => { x.note = t; }, 'vt')}/><//>`;
};

/* ---- Clarity ---- */
S.breaking = ({ c }) => {
  const [lv, setLv] = useState(0), [first, setFirst] = useState(null), [second, setSecond] = useState(null), curse = CTL.seeming(c)?.clarity || 0;
  const [was] = useState(c.clarity), row = CTL.CLARITY.find(x => x.n === lv), dice = row ? row.dice + curse : 0;
  const Says = ({ r, yes, no }) => html`<p class=${cx('verdict', r.wins ? 'good' : 'bad')} role="status"><b>${r.wins ? yes : no}</b><span>${r.dice.map(d => d.n).join(', ')}</span></p>`;
  const roll1 = () => { const r = CTL.roll({ dice: Math.max(1, dice), chance: dice < 1 }); setFirst(r); UI.store.note({ at: Date.now(), who: c.name, name: 'Breaking point', pool: `${dice} dice`, wins: r.wins, outcome: r.outcome }); if (!r.wins) ed('Lose Clarity', d => { d.clarity = Math.max(0, d.clarity - 1); }); };
  const roll2 = () => { const r = CTL.roll({ dice: Math.max(1, c.clarity), chance: c.clarity < 1 }); setSecond(r); };
  return html`<${Sheet} title="Breaking point" foot=${!first ? html`<${Btn} kind="main" disabled=${!row} onClick=${roll1}>${row ? `Roll ${dice < 1 ? 'a chance die' : many(dice, 'die', 'dice')}` : 'Choose what happened'}<//>` : !first.wins && !second && c.clarity > 0 ? html`<${Btn} kind="main" onClick=${roll2}>Roll Clarity ${c.clarity} against a derangement<//>` : html`<${Btn} kind="main" onClick=${closeSheet}>Done<//>`}>
    ${first ? html`<${Says} r=${first} yes="You hold on. Clarity stays where it is." no=${`You lose a dot. Clarity goes from ${was} to ${c.clarity}.`}/>${second && html`<${Says} r=${second} yes="No derangement." no="You gain a derangement. Agree on it with your Storyteller, and note it with Flaws and conditions."/>`}${c.clarity === 0 && html`<p>At Clarity 0 the character is lost to their own visions.</p>`}`
      : html`<p>Clarity ${c.clarity}. Acts above it no longer trouble you. If one fits two levels, use the lower.${curse ? ` The ${CTL.seeming(c).name} curse takes 1 die.` : ''}</p>
      <div class="rows">${CTL.CLARITY.filter(x => x.n <= c.clarity).map(x => html`<button key=${x.n} class="row" aria-pressed=${lv === x.n} onClick=${() => setLv(x.n)}><span><b>Clarity ${x.n}</b><small>${x.sins.join('. ')}.</small></span><em>${x.dice} dice</em></button>`)}</div>`}<//>`;
};

/* ---- Experience ---- */
S.spend = ({ c }) => {
  const left = CTL.xpLeft(c), top = CTL.WYRD[c.wyrd][0], items = [];
  const add = (group, name, cost, fn, sub, then) => items.push({ k: group + name, group, name, tag: String(cost), off: cost > left, cost, fn, sub, then });
  const grow = (what, n, from = 0, k) => CTL.sum(Array.from({ length: n - from }, (_, i) => CTL.price(c, what, from + i + 1, k)));
  for (const a of CTL.ATTRS) { const n = c.attrs[a.k] + 1; if (n <= top) add('Attributes', `${a.name} ${n}`, CTL.price(c, 'attr', n), d => { d.attrs[a.k] = n; }); }
  for (const s of CTL.SKILLS) { const n = c.skills[s.k] + 1; if (n <= top) add('Skills', `${s.name} ${n}`, CTL.price(c, 'skill', n), d => { d.skills[s.k] = n; }); }
  add('Skills', 'New specialty', 3, null, 'You name it next', () => sheet('spec', { paid: 3 }));
  for (const x of c.contracts) if (x.dots < 5) { const n = x.dots + 1, own = !x.ref || CTL.affinity(c, x.ref); add('Contracts', `${x.name} ${n}`, CTL.price(c, own ? 'affinity' : 'other', n, x.ref), d => { d.contracts.find(y => y.id === x.id).dots = n; }, CTL.contractOf(x.ref)?.clauses[n - 1].name); }
  for (const x of CTL.CONTRACTS) if (!c.contracts.some(y => y.ref === x.k)) add('Contracts', `${x.name} 1`, CTL.price(c, CTL.affinity(c, x.k) ? 'affinity' : 'other', 1, x.k), d => { d.contracts.push({ id: id(), ref: x.k, name: x.name, dots: 1, pick: '', note: '' }); }, `New: ${x.clauses[0].name}`);
  for (const x of CTL.GOBLIN.clauses) if (!c.goblin.includes(x.k)) add('Goblin Contracts', x.name, CTL.price(c, 'goblin', x.n), d => { d.goblin.push(x.k); }, many(x.n, 'dot'));
  for (const m of c.merits) if (m.dots < 5) { const def = CTL.meritOf(m), n = def ? def.dots.find(y => y > m.dots) : m.dots + 1; if (n) add('Merits', `${m.name} ${n}`, grow('merit', n, m.dots), d => { d.merits.find(y => y.id === m.id).dots = n; }); }
  for (const m of CTL.MERITS) if (!c.merits.some(x => x.ref === m.k)) add('Merits', `${m.name} ${m.dots[0]}`, grow('merit', m.dots[0]), d => { d.merits.push({ id: id(), ref: m.k, name: m.name, dots: m.dots[0], note: '' }); }, 'New');
  if (c.wyrd < 10) add('Fae', `Wyrd ${c.wyrd + 1}`, CTL.price(c, 'wyrd', c.wyrd + 1), d => { d.wyrd++; });
  if (c.clarity < 10) add('Fae', `Clarity ${c.clarity + 1}`, CTL.price(c, 'clarity', c.clarity + 1), d => { d.clarity++; });
  if (c.wp.lost) add('Fae', 'Willpower dot, given up before', 8, d => { d.wp.lost--; });
  // What the points reach comes first
  const near = items.filter(x => !x.off), far = items.filter(x => x.off).map(x => ({ ...x, group: `${x.group}, not yet` }));
  const buy = x => { if (x.then) return x.then(); ed(`Buy ${x.name}`, d => { x.fn(d); d.xp.push({ id: id(), n: -x.cost, label: x.name, at: Date.now() }); }); toast(`${x.name} for ${x.cost}. ${left - x.cost} left.`, true); };
  return html`<${Picker} title="Spend Experience" hint=${`${left} to spend.`} items=${[...near, ...far]} onPick=${buy}/>`;
};

/* ---- pledges ---- */
S.pledge = ({ c, id: k }) => {
  const P = CTL.PLEDGE, [p, setP] = useState(() => CTL.clone(c.pledges.find(x => x.id === k) || { id: '', name: '', with: '', terms: '', tasks: [], boons: [], sanctions: [], duration: '' }));
  const r = CTL.pledge(p), put = x => setP({ ...p, ...x });
  const pickLv = (kind, d, lv) => { const has = p[kind].find(x => x.k === d.k); put({ [kind]: has?.lv === lv ? p[kind].filter(x => x !== has) : [...p[kind].filter(x => x !== has), { k: d.k, lv }] }); };
  const save = () => { const x = { ...p, id: p.id || id(), name: p.name.trim() || 'Pledge' }; ed(k ? 'Change a pledge' : 'Craft a pledge', d => { const i = d.pledges.findIndex(y => y.id === x.id); if (i < 0) d.pledges.push(x); else d.pledges[i] = x; }); closeSheet(); toast(`${x.name} saved.`, true); };
  const drop = () => { ed(`Remove ${p.name}`, d => { d.pledges = d.pledges.filter(x => x.id !== k); }); closeSheet(); toast(`${p.name} removed.`, true); };
  const part = (kind, name) => html`<section key=${kind}><h3>${name}</h3>${P[kind].map(d => { const has = p[kind].find(x => x.k === d.k); return html`<div class=${cx('part-row', has && 'have')} key=${d.k}><span><b>${d.name}</b><small>${d.text}</small></span><div class="chips">${d.v.map((v, lv) => html`<${Chip} key=${lv} on=${has?.lv === lv} title=${d.v.length > 1 ? P.levels[lv] : ''} onClick=${() => pickLv(kind, d, lv)}>${signed(v)}<//>`)}</div></div>`; })}</section>`;
  const tilt = CTL.clamp(r.total, -9, 9);
  return html`<${Sheet} wide title=${k ? 'Pledge' : 'Craft a pledge'} foot=${html`<${Btn} kind="main" onClick=${save}>${r.ok ? 'Swear it' : 'Save as a draft'}<//>${k && html`<${Btn} kind="quiet" onClick=${drop}>Remove<//>`}`}>
    <div class=${cx('scale', r.ok && 'ok')} role="status"><svg viewBox="0 0 200 64" aria-hidden="true"><path d="M100 12v44M78 58h44"/><g style=${`transform:rotate(${tilt * 2.4}deg)`}><path d="M36 14h128M36 14l-14 22h28zM164 14l-14 22h28z"/><path class="pan" d="M22 36h28a14 10 0 0 1-28 0zM150 36h28a14 10 0 0 1-28 0z"/></g></svg>
      <p><b>${r.total === 0 ? (r.all.length ? 'In balance' : 'Empty') : `Off by ${signed(r.total)}`}</b><small>${r.missing.length ? r.missing.join(' ') : r.total < 0 ? 'Add boons or a longer duration.' : r.total > 0 ? 'Add tasks or sanctions.' : 'Ready to swear.'}</small></p></div>
    <div class="grid2"><${Field} id="p-name" label="Name" value=${p.name} onSet=${v => put({ name: v })}/><${Field} id="p-with" label="Sworn with" value=${p.with} onSet=${v => put({ with: v })}/></div>
    ${part('tasks', 'Tasks')}${part('boons', 'Boons')}${part('sanctions', 'Sanctions')}
    <section><h3>Duration</h3><div class="chips">${P.durations.map(d => html`<${Chip} key=${d.k} on=${p.duration === d.k} onClick=${() => put({ duration: p.duration === d.k ? '' : d.k })}>${d.name} ${signed(d.v)}<//>`)}</div></section>
    <${Field} id="p-terms" label="The words of the pledge" area value=${p.terms} onSet=${v => put({ terms: v })}/>
    <p class="dim">Levels run from lesser to greater. Usually one party pays 1 Willpower to seal it.</p><//>`;
};

/* ---- characters ---- */
S.new = () => {
  const [name, setName] = useState(''), [s, setS] = useState(''), [k, setK] = useState('');
  const start = () => { const x = CTL.contractOf(CTL.SEEMINGS[s]?.contract); UI.store.add(CTL.blank({ name: name.trim(), seeming: s, kith: k, contracts: x ? [{ id: id(), ref: x.k, name: x.name, dots: 2, pick: '', note: '' }] : [] })); set({ sheet: null, editing: true, pool: null, result: null }); go('traits'); };
  return html`<${Sheet} title="New character" foot=${html`<${Btn} kind="main" onClick=${start}>Start with the dots<//>`}><${Field} id="new-name" label="Name" value=${name} onSet=${setName}/>
    <h3>Seeming</h3><div class="rows">${Object.entries(CTL.SEEMINGS).map(([key, x]) => html`<button class="row" key=${key} aria-pressed=${s === key} onClick=${() => { setS(s === key ? '' : key); setK(''); }}><span><b>${x.name}</b><small>${x.of}</small>${s === key && html`<span class="snip">${x.bless} ${x.curse}</span>`}</span></button>`)}</div>
    ${s && html`<h3>Kith</h3><div class="rows">${Object.values(CTL.KITHS).filter(x => x.of === s).map(x => html`<button class="row" key=${x.k} aria-pressed=${k === x.k} onClick=${() => setK(k === x.k ? '' : x.k)}><span><b>${x.name}</b><small>${x.text}</small></span></button>`)}</div>`}<//>`;
};
S.paste = () => {
  const [t, setT] = useState(''), [bad, setBad] = useState('');
  const bring = () => { let d; try { d = JSON.parse(t); } catch { return setBad('That isn’t a copied sheet. Copy the whole text, from the first bracket to the last.'); }
    if (!d || typeof d !== 'object' || !d.attrs) return setBad('That text has no character in it.');
    const { app, ...rest } = d; UI.store.add(CTL.normal(rest)); set({ sheet: null, editing: false }); go('play'); toast(`${rest.name || 'The character'} is here.`); };
  return html`<${Sheet} title="Paste a sheet" foot=${html`<${Btn} kind="main" disabled=${!t.trim()} onClick=${bring}>Bring it in<//>`}><${Field} id="paste-text" label="Text from Copy as text" area value=${t} onSet=${v => { setT(v); setBad(''); }}/>${bad && html`<p class="warn" role="alert">${bad}</p>`}<//>`;
};
S.text = ({ text }) => html`<${Sheet} title="Copy this text"><p>Copying wasn’t allowed here. Select the text and copy it by hand.</p><textarea id="copy-text" aria-label="The sheet as text" rows="12" readonly onFocus=${e => e.target.select()}>${text}</textarea><//>`;

UI.Sheets = ({ c }) => { const s = ui.sheet, V = s && S[s.k]; return V ? html`<${V} key=${s.k + (s.id || '') + (s.n || '') + (s.goblin || '')} c=${c} ...${{ ...s, k: undefined }}/>` : null; };
}
