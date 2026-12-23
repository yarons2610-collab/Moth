/* Play: everything that changes during a scene. */
{
const { html, cx, signed, many, ui, set, ed, toast, load, usePower, rollInit, sheet, Icon, Btn, Chip, Stepper, Band, Field } = UI;
const { useState } = UI;

/* ---- modes and gifts ---- */
const STAT = { defense: 'Defense', dodge: 'Dodge', speed: 'Speed', size: 'Size', init: 'Initiative', armor: 'Armor', ballistic: 'Bulletproof armor', health: 'Health', willpower: 'Willpower' };
UI.statName = k => STAT[k] || CTL.TRAIT[k]?.name || k;
const modText = m => (m.mods || []).map(x => `${UI.statName(x.s)}\u00a0${x.op === '=' ? x.n : signed(x.op === '-' ? -x.n : +x.n)}`).join(', ');

function Modes({ c }) {
  const flip = m => ed(`${m.on ? 'Leave' : 'Enter'} ${m.name}`, d => { const x = d.modes.find(y => y.id === m.id); x.on = !x.on; });
  if (!c.modes.length && !ui.editing) return null;
  return html`<div class="modes tiles">
    ${c.modes.map(m => html`<button key=${m.id} class="mode" aria-pressed=${!!m.on} onClick=${() => (ui.editing ? sheet('mode', { id: m.id }) : flip(m))}><b dir="auto">${m.name || 'Mode'}</b><small>${modText(m) || 'No changes yet'}</small></button>`)}
    ${ui.editing && html`<${Btn} icon="plus" onClick=${UI.addMode}>Add a mode<//>`}
  </div>`;
}

/* What the seeming and kith can do for Glamour. */
function Gifts({ c }) {
  const all = CTL.powers(c), live = all.filter(p => !p.roll && c.scene[p.id]);
  if (!all.length) return null;
  return html`<div class="tiles">${all.map(p => html`<button key=${p.id} class="mode gift" aria-pressed=${!p.roll && !!c.scene[p.id]} onClick=${() => usePower(p)}><b>${p.name}</b><small>${!p.roll && c.scene[p.id] ? 'On for this scene' : [p.g && `${p.g} Glamour`, p.roll && 'roll', p.limit].filter(Boolean).join(', ')}</small></button>`)}</div>
    ${live.length > 0 && html`<${Btn} onClick=${() => { ed('End the scene', d => { for (const p of live) d.scene[p.id] = false; }); toast('Scene over. Gifts are off.', true); }}>End the scene<//>`}`;
}

/* ---- tracks ---- */
const MARK = { b: 'M7 25 25 7', l: 'M7 25 25 7M7 7l18 18', a: 'M7 25 25 7M7 7l18 18M16 4v24M4 16h24' };
const WOUND = { b: 'bashing', l: 'lethal', a: 'aggravated' };
function Health({ c }) {
  const w = CTL.wounds(c), h = c.health, marks = ['a', 'l', 'b'].flatMap(k => Array(h[k]).fill(k)), slots = Math.max(w.max, marks.length);
  const hit = k => ed(`1 ${WOUND[k]}`, d => { d.health = CTL.hurt(d.health, w.max, k); });
  const tap = i => {
    const k = marks[i];
    if (!k) return hit('b');
    ed('Change a wound', d => { d.health[k]--; if (k === 'b') d.health.l++; if (k === 'l') d.health.a++; });
  };
  return html`<div class="track health"><div class="head"><h3>Health</h3><p>${w.state || html`<b>${w.left}</b> of ${w.max} left${w.pen ? `, wounds ${signed(-w.pen)}` : ''}`}</p></div>
    <div class=${cx('boxes', slots > 9 && 'two')} style=${`--n:${slots};--half:${Math.ceil(slots / 2)}`}>${Array.from({ length: slots }, (_, i) => { const k = marks[i], pen = 3 - (slots - 1 - i); return html`<button key=${i} class=${cx('box', k)} aria-label=${`Box ${i + 1}: ${k ? WOUND[k] : 'free'}`} onClick=${() => tap(i)}><svg viewBox="0 0 32 32" aria-hidden="true">${k && html`<path d=${MARK[k]}/>`}</svg>${pen > 0 && slots > 2 && html`<small>−${pen}</small>`}</button>`; })}</div>
    <div class="acts"><button class="btn" onClick=${() => hit('b')}>Bashing</button><button class="btn" onClick=${() => hit('l')}>Lethal</button><button class="btn" onClick=${() => hit('a')}>Aggravated</button>
      <button class="btn" disabled=${!marks.length} onClick=${() => ed('Heal', d => { d.health = CTL.heal(d.health); })}>Heal 1</button></div></div>`;
}

function Track({ name, n, max, kind, onSet, info, children }) {
  const long = max > 20;
  return html`<div class=${cx('track', kind)}><div class="head"><h3>${name}</h3><p>${info}</p><${Stepper} name=${name} n=${n} max=${max} show=${html`${n}<small> of ${max}</small>`} onSet=${onSet}/></div>
    ${long ? html`<div class="fill" role="img" aria-label=${`${n} of ${max}`}><i style=${`width:${Math.min(100, (n / max) * 100)}%`}/></div>`
      : html`<div class="pips">${Array.from({ length: max }, (_, i) => html`<button key=${i} class=${i < n ? 'on' : ''} aria-label=${`${name}: set to ${i + 1 === n ? i : i + 1}`} onClick=${() => onSet(i + 1 === n ? i : i + 1)}><i/></button>`)}</div>`}${children}</div>`;
}

function Tracks({ c }) {
  const d = CTL.derived(c), wp = Math.max(0, d.willpower.v - c.wp.spent);
  return html`<${Band} id="condition" kind="deep">
    <${Health} c=${c}/>
    <div class="duo">
      <${Track} name="Willpower" kind="will" n=${wp} max=${d.willpower.v} onSet=${n => ed('Willpower', x => { x.wp.spent = d.willpower.v - n; }, 'wp')}/>
      <${Track} name="Glamour" kind="glam" n=${Math.min(c.glamour, 100)} max=${d.glamour.v} info=${`${d.perTurn.v} a turn`} onSet=${n => ed('Glamour', x => { x.glamour = n; }, 'glamour')}/>
    </div>
    <div class="track clar"><span class="moon" dangerouslySetInnerHTML=${{ __html: CTL.moonIcon(c.clarity) }}/><div class="head"><h3>Clarity</h3>${!ui.editing && html`<p><b>${c.clarity}</b> of 10</p>`}</div>
      ${ui.editing ? html`<${Stepper} name="Clarity" n=${c.clarity} max=${10} show=${html`${c.clarity}<small> of 10</small>`} onSet=${n => ed('Clarity', x => { x.clarity = n; }, 'clarity')}/>` : html`<${Btn} onClick=${() => sheet('breaking')}>Breaking point<//>`}</div>
    <${Trackers} c=${c}/>
  <//>`;
}

/* Free counters for whatever a table invents. */
function Trackers({ c }) {
  const on = (id, fn, join) => ed('Tracker', d => fn(d.trackers.find(t => t.id === id)), join);
  if (!c.trackers.length && !ui.editing) return null;
  return html`<div class="trackers">${c.trackers.map(t => (ui.editing
    ? html`<div class="editor half" key=${t.id}><${Field} id=${'tn-' + t.id} label="Tracker" value=${t.name} onSet=${v => on(t.id, x => { x.name = v; }, 'tn' + t.id)}/><${Field} id=${'tv-' + t.id} label="Value" value=${String(t.value)} onSet=${v => on(t.id, x => { x.value = /^-?\d+$/.test(v) ? +v : v; }, 'tv' + t.id)}/><${Btn} kind="quiet" icon="x" onClick=${() => ed(`Remove ${t.name}`, d => { d.trackers = d.trackers.filter(x => x.id !== t.id); })}>Remove<//></div>`
    : html`<div class="track own" key=${t.id}><div class="head"><h3 dir="auto">${t.name}</h3>${typeof t.value === 'number' ? html`<${Stepper} name=${t.name} n=${t.value} min=${-999} max=${9999} onSet=${n => on(t.id, x => { x.value = n; }, 'tv' + t.id)}/>` : html`<p dir="auto"><b>${t.value}</b></p>`}</div></div>`))}
    ${ui.editing && html`<${Btn} icon="plus" onClick=${() => ed('Add a tracker', d => { d.trackers.push({ id: CTL.uid(), name: 'New tracker', value: 0 }); })}>Add a tracker<//>`}</div>`;
}

/* ---- numbers ---- */
function Numbers({ c }) {
  const d = CTL.derived(c), show = [['defense', 'Defense'], ['dodge', 'Dodge'], ['armor', 'Armor', d.ballistic.v || c.armor.b ? `${d.armor.v}/${d.ballistic.v}` : `${d.armor.v}/0`], ['speed', 'Speed'], ['init', 'Initiative'], ['size', 'Size']];
  const how = show.find(([k]) => k === ui.how);
  return html`<${Band} id="numbers" kind="flat"><div class="numbers">${show.map(([k, name, text]) => html`<button key=${k} aria-expanded=${ui.how === k} onClick=${() => set({ how: ui.how === k ? '' : k })}><b>${text ?? d[k].v}</b><span>${name}</span></button>`)}</div>
    ${how && html`<p class="how" role="status">${how[1]}: ${d[ui.how].how}${ui.how === 'armor' ? `. ${d.ballistic.how}` : ''}.</p>`}
    ${!ui.editing && html`<${Gifts} c=${c}/>`}
    ${ui.editing && html`<div class="grid2">
      <div class="line"><span>Size</span><${Stepper} name="Size" n=${c.size} min=${1} max=${30} onSet=${n => ed('Size', x => { x.size = n; }, 'size')}/></div>
      <div class="line"><span>Armor</span><${Stepper} name="Armor" n=${c.armor.g} max=${20} onSet=${n => ed('Armor', x => { x.armor.g = n; }, 'ag')}/></div>
      <div class="line"><span>Armor against bullets</span><${Stepper} name="Armor against bullets" n=${c.armor.b} max=${20} onSet=${n => ed('Armor', x => { x.armor.b = n; }, 'ab')}/></div>
      <div class="line"><span>Willpower dots given up</span><${Stepper} name="Willpower dots given up" n=${c.wp.lost} max=${20} onSet=${n => ed('Willpower', x => { x.wp.lost = n; }, 'wl')}/></div>
      <div class="line wide"><span>Defense<small>Which rule your table uses</small></span><div class="chips"><${Chip} on=${c.rules.defense === 'classic'} onClick=${() => ed('Defense rule', x => { x.rules.defense = 'classic'; })}>Lower of Dexterity and Wits<//><${Chip} on=${c.rules.defense === 'athletics'} onClick=${() => ed('Defense rule', x => { x.rules.defense = 'athletics'; })}>Add Athletics<//></div></div>
    </div>`}<//>`;
}

/* ---- rolls ---- */
const quickPool = q => CTL.emptyPool({ name: q.name, parts: q.parts || [], extra: q.extra || [], mod: q.mod || 0, on: q.on || {}, again: q.again ?? null, rote: !!q.rote, weaponAgain: q.weaponAgain });
const attack = w => CTL.emptyPool({ name: w.name || 'Attack', parts: w.pool || ['str', 'brawl'], extra: w.dmg ? [{ label: w.name, n: +w.dmg }] : [], weaponAgain: w.again, note: `${w.type === 'B' ? 'Bashing' : 'Lethal'} damage, one point per success.${w.range ? ` Range ${w.range}.` : ''}`,
  deal: w.type === 'B' ? 'bashing' : 'lethal', less: { label: (w.pool || []).includes('firearms') ? 'Target’s armor' : 'Target’s Defense and armor', n: 0 } });
const drive = v => CTL.emptyPool({ name: `Drive ${v.name}`, parts: ['dex', 'drive'], on: { ['car-' + v.id]: true } });
const Go = ({ name, n, onClick }) => html`<button class="go" onClick=${onClick}><span dir="auto">${name}</span><b>${n}</b></button>`;

function Rolls({ c }) {
  const [say, setSay] = useState(''), log = UI.store.log.filter(x => x.who === c.name).slice(0, 5);
  const change = (id, fn, join) => ed('Saved roll', d => fn(d.quick.find(q => q.id === id)), join);
  return html`<${Band} id="rolls" title="Rolls">
    ${ui.editing ? html`<p class="dim">Rename or remove your saved rolls. To add one, build a pool on the Traits page, open the pool and press Save roll.</p>${c.quick.map(q => html`<div class="editor" key=${q.id}><${Field} id=${'q-' + q.id} label=${q.parts.map(k => CTL.TRAIT[k]?.name || k).join(' + ')} value=${q.name} onSet=${v => change(q.id, x => { x.name = v; }, 'q' + q.id)}/><${Btn} kind="quiet" icon="x" onClick=${() => ed(`Remove ${q.name}`, d => { d.quick = d.quick.filter(x => x.id !== q.id); })}>Remove<//></div>`)}`
    : html`<div class="gos">
      <${Go} name="Initiative" n=${signed(CTL.derived(c).init.v)} onClick=${rollInit}/>
      ${c.quick.map(q => { const p = quickPool(q); return html`<${Go} key=${q.id} name=${q.name} n=${CTL.pool(c, p).dice} onClick=${() => load(p)}/>`; })}
      ${c.weapons.map(w => html`<${Go} key=${w.id} name=${w.name || 'Weapon'} n=${CTL.pool(c, attack(w)).dice} onClick=${() => load(attack(w))}/>`)}
      ${c.vehicles.map(v => html`<${Go} key=${v.id} name=${`Drive ${v.name}`} n=${CTL.pool(c, drive(v)).dice} onClick=${() => load(drive(v))}/>`)}
    </div>
    <form class="any" onSubmit=${e => { e.preventDefault(); const n = Math.max(0, Math.min(60, parseInt(say, 10) || 0)); load({ name: UI.many(n, 'die', 'dice'), extra: [{ label: 'Dice', n }] }); }}><label for="any-dice">Any number of dice</label><input id="any-dice" type="number" inputmode="numeric" min="0" max="60" value=${say} onInput=${e => setSay(e.target.value)}/><button class="btn">Load</button></form>`}
    ${!ui.editing && log.length > 0 && html`<div class="log"><div class="head"><h3>Last rolls</h3><button class="btn quiet" onClick=${UI.store.clearLog}>Clear</button></div><ul>${log.map(x => html`<li key=${x.at}><span dir="auto">${x.name}</span><small>${x.pool}</small><b>${x.outcome === 'init' ? x.wins : x.wins ? many(x.wins, 'success', 'successes') : x.outcome === 'dramatic' ? 'dramatic failure' : 'failure'}</b></li>`)}</ul></div>`}
  <//>`;
}

/* ---- weapons and vehicles ---- */
function Gear({ c }) {
  return html`<${Band} id="gear" title="Weapons and vehicles" kind="deep">
    ${!c.weapons.length && !c.vehicles.length && html`<p class="dim">Nothing here yet. Add a weapon to roll attacks, or a vehicle to add its Handling to your driving.</p>`}
    <div class="rows">
      ${c.weapons.map(w => html`<button class="row" key=${w.id} onClick=${() => sheet('weapon', { id: w.id })}><span><b dir="auto">${w.name || 'Weapon'}</b><small>${[`${signed(+w.dmg || 0)} ${w.type === 'B' ? 'bashing' : 'lethal'}`, w.range && `range ${w.range}`, w.clip && `clip ${w.clip}`, w.again && w.again < 10 && `${w.again}-again`].filter(Boolean).join(', ')}</small></span><${Icon} n="right"/></button>`)}
      ${c.vehicles.map(v => html`<button class="row" key=${v.id} onClick=${() => sheet('vehicle', { id: v.id })}><span><b dir="auto">${v.name || 'Vehicle'}</b><small>${[`Handling ${UI.minus(+v.handling || 0)}`, v.dur && `Durability ${v.dur}`, v.structure && `Structure ${v.structure - (v.damage || 0)} of ${v.structure}`, v.safe && `safe Speed ${v.safe}`].filter(Boolean).join(', ')}</small></span><${Icon} n="right"/></button>`)}
    </div>
    <div class="acts"><${Btn} icon="plus" onClick=${() => sheet('addweapon')}>Weapon<//><${Btn} icon="plus" onClick=${() => sheet('addvehicle')}>Vehicle<//></div><//>`;
}

UI.Play = ({ c }) => html`<${Modes} c=${c}/><${Tracks} c=${c}/><${Numbers} c=${c}/><${Rolls} c=${c}/><${Gear} c=${c}/>`;
}
