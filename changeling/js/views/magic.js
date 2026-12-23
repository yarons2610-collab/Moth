/* Magic: Contracts, seeming and kith, court, harvesting, pledges, tokens. */
{
const { html, cx, signed, ui, ed, load, sheet, set, costText, Icon, Btn, Dots, Rater, Band, Field, Stepper } = UI;

const price = x => (x.alt && !x.g ? x.alt : costText(x) || 'free');
const dice = (c, x) => (x.pool.length ? CTL.pool(c, CTL.emptyPool({ parts: [...new Set(x.pool)], contract: true })) : null);
const poolText = x => (x.pool.length ? x.pool.map(k => CTL.TRAIT[k].name).join(' + ') : 'No roll');
Object.assign(UI, { clausePrice: price, clausePool: poolText });

/* One clause as a row. Opens the full text. */
UI.Clause = ({ c, from, x, known = true, compact }) => {
  const q = c && known ? dice(c, x) : null;
  return html`<button class=${cx('row clause', !known && 'none')} onClick=${() => sheet('clause', { from, n: x.n, goblin: from === 'goblin' ? x.k : null })}>
    <span class="lvl" aria-label=${`Dot ${x.n}`}>${Array.from({ length: x.n }, (_, i) => html`<i key=${i}/>`)}</span>
    <span><b>${x.name}</b><small>${price(x)}${compact ? `, ${poolText(x)}` : ''}</small></span>${q && html`<em>${q.chance ? 'chance' : `${q.dice} dice`}</em>`}<${Icon} n="right"/></button>`;
};

function Contracts({ c }) {
  const plan = c.making ? CTL.creation(c).steps.find(s => s.k === 'contracts') : null;
  const change = (id, fn, join) => ed('Contract', d => fn(d.contracts.find(x => x.id === id)), join);
  const each = x => {
    const def = CTL.contractOf(x.ref);
    return html`<article key=${x.id} class="contract"><div class="head"><h3 dir="auto">${x.name}${x.pick && html` <small dir="auto">${x.pick}</small>`}</h3>${ui.editing ? html`<${Rater} name=${x.name} n=${x.dots} min=${1} onSet=${n => change(x.id, y => { y.dots = n; }, 'c' + x.id)}/>` : html`<${Dots} n=${x.dots}/>`}</div>
      <p class="dim">${def ? (CTL.affinity(c, x.ref) ? 'Affinity, 4 Experience times the new dot' : 'No affinity, 6 Experience times the new dot') : 'Your own Contract'}</p>
      ${ui.editing && html`<div class="editor">${def?.each && html`<${Field} id=${'cp-' + x.id} label=${`Which ${def.each}`} value=${x.pick} onSet=${v => change(x.id, y => { y.pick = v; }, 'cp' + x.id)}/>`}<${Field} id=${'cn-' + x.id} label="Note" value=${x.note} onSet=${v => change(x.id, y => { y.note = v; }, 'cn' + x.id)}/><${Btn} kind="quiet" icon="x" onClick=${() => ed(`Remove ${x.name}`, d => { d.contracts = d.contracts.filter(y => y.id !== x.id); })}>Remove<//></div>`}
      ${!ui.editing && x.note && html`<p class="own-text" dir="auto">${x.note}</p>`}
      ${def && html`<div class="rows">${def.clauses.slice(0, Math.max(x.dots, 1)).map(y => html`<${UI.Clause} key=${y.n} c=${c} from=${def.k} x=${y}/>`)}</div>`}</article>`;
  };
  const gob = c.goblin.map(k => CTL.GOBLIN.clauses.find(x => x.k === k)).filter(Boolean);
  return html`<${Band} id="contracts" title="Contracts" kind="deep" aside=${plan && html`<${UI.Budget} r=${plan}/>`}>
    ${!c.contracts.length && !gob.length && html`<p class="dim">No Contracts yet. ${CTL.seeming(c) ? `${CTL.seeming(c).name} changelings have affinity with ${CTL.contractOf(CTL.seeming(c).contract).name}.` : ''}</p>`}
    <div class="contracts">${c.contracts.map(each)}
      ${gob.length > 0 && html`<article class="contract"><div class="head"><h3>Goblin Contracts</h3></div><div class="rows">${gob.map(x => html`<${UI.Clause} key=${x.k} c=${c} from="goblin" x=${x}/>`)}</div></article>`}</div>
    <div class="acts"><${Btn} icon="plus" onClick=${() => sheet('contract')}>Contract<//><${Btn} icon="plus" onClick=${() => sheet('goblin')}>Goblin Contract<//></div><//>`;
}

function Nature({ c }) {
  const s = CTL.seeming(c), k = CTL.kith(c);
  if (!s) return html`<${Band} id="nature" title="Seeming and kith"><p class="dim">No seeming chosen.</p><${Btn} onClick=${() => sheet('seeming')}>Choose a seeming<//><//>`;
  return html`<${Band} id="nature" title=${`${s.name}${k ? `, ${k.name}` : ''}`} aside=${ui.editing && html`<${Btn} onClick=${() => sheet('seeming')}>Change<//>`}>
    <dl class="gifts"><div><dt>Blessing</dt><dd>${s.bless}</dd></div><div><dt>Curse</dt><dd>${s.curse}</dd></div>
      ${k ? html`<div><dt>${k.gift}</dt><dd>${k.text}${k.check ? html` <span class="check">Check the book.</span>` : ''}</dd></div>` : c.kithName ? html`<div><dt dir="auto">${c.kithName}</dt><dd>Your own kith. Write its gift in the notes.</dd></div>` : ''}</dl><//>`;
}

function Court({ c }) {
  const k = CTL.court(c), m = CTL.mantle(c);
  if (!k) return html`<${Band} id="court" title="Court" kind="deep"><p>${c.court ? html`<span dir="auto">${c.court}</span>` : 'Courtless.'} ${ui.editing ? '' : 'The court is set on the Story page.'}</p><//>`;
  return html`<${Band} id="court" title=${`${k.name} court`} kind="deep"><p>Its emotion is ${k.of.toLowerCase()}. ${m ? `Mantle ${m}.` : 'No Mantle yet. Add it with the Merits.'}</p>
    <ul class="mantle">${k.mantle.map((t, i) => { const at = [1, 3, 5][i]; return html`<li key=${at} class=${m >= at ? 'have' : ''}><${Dots} n=${at}/><span>${t}</span></li>`; })}</ul><//>`;
}

const FEEL = [['empathy', 'Empathy: share what they feel'], ['persuasion', 'Persuasion: draw it out'], ['intimidation', 'Intimidation: frighten it out'], ['expression', 'Expression: move a crowd'], ['socialize', 'Socialize: work a party'], ['subterfuge', 'Subterfuge: play them'], ['streetwise', 'Streetwise: stir the street']];
function Harvest({ c }) {
  const d = CTL.derived(c), h = c.merits.find(m => m.ref === 'harvest');
  const start = (name, parts) => load({ name, parts, extra: h ? [{ label: 'Harvest', n: h.dots }] : [], gain: true, note: 'Each success is 1 Glamour. Faint feelings cost dice, strong ones add them.' });
  return html`<${Band} id="harvest" title="Harvest Glamour"><p>You hold <b>${c.glamour}</b> of ${d.glamour.v}. Each success brings 1 more.${h ? ` Your Harvest Merit adds ${UI.many(h.dots, 'die', 'dice')} to its own source.` : ''}</p>
    <div class="gos">${FEEL.map(([k, t]) => { const n = CTL.pool(c, CTL.emptyPool({ parts: [k, 'wyrd'] })); return html`<button class="go" key=${k} onClick=${() => start('Harvest', [k, 'wyrd'])}><span>${t}</span><b>${n.dice}</b></button>`; })}
      <button class="go" onClick=${() => start('Harvest a dream', ['wits', 'com', 'wyrd'])}><span>Dreams</span><b>${CTL.pool(c, CTL.emptyPool({ parts: ['wits', 'com', 'wyrd'] })).dice}</b></button></div><//>`;
}

function Pledges({ c }) {
  return html`<${Band} id="pledges" title="Pledges" kind="deep">${!c.pledges.length && html`<p class="dim">No pledges sworn. The balance is worked out for you while you put one together.</p>`}
    <div class="rows">${c.pledges.map(p => { const r = CTL.pledge(p); return html`<button class="row" key=${p.id} onClick=${() => sheet('pledge', { id: p.id })}><span><b dir="auto">${p.name || 'Pledge'}</b><small dir="auto">${[p.with && `with ${p.with}`, CTL.PLEDGE.durations.find(d => d.k === p.duration)?.name.toLowerCase(), r.total ? `out of balance by ${signed(r.total)}` : ''].filter(Boolean).join(', ')}</small></span><${Icon} n="right"/></button>`; })}</div>
    <${Btn} icon="plus" onClick=${() => sheet('pledge', { id: null })}>Craft a pledge<//><//>`;
}

function Tokens({ c }) {
  const change = (id, fn, join) => ed('Token', d => fn(d.tokens.find(t => t.id === id)), join);
  return html`<${Band} id="tokens" title="Tokens and goblin fruit">${!c.tokens.length && !ui.editing && html`<p class="dim">Nothing carried. Add tokens with Edit.</p>`}
    ${c.tokens.map(t => (ui.editing ? html`<div class="editor merit" key=${t.id}><${Field} id=${'t-' + t.id} label="Name" value=${t.name} onSet=${v => change(t.id, x => { x.name = v; }, 't' + t.id)}/><${Rater} name=${t.name} n=${t.dots} onSet=${n => change(t.id, x => { x.dots = n; }, 'td' + t.id)}/><${Field} id=${'tt-' + t.id} label="What it does, catch, drawback" area value=${t.text} onSet=${v => change(t.id, x => { x.text = v; }, 'tt' + t.id)}/><${Btn} kind="quiet" icon="x" onClick=${() => ed(`Remove ${t.name}`, d => { d.tokens = d.tokens.filter(x => x.id !== t.id); })}>Remove<//></div>`
      : html`<div class="token" key=${t.id}><div class="head"><h3 dir="auto">${t.name}</h3>${t.dots > 0 && html`<${Dots} n=${t.dots}/>`}</div>${t.text && html`<p class="own-text" dir="auto">${t.text}</p>`}<${Btn} onClick=${() => load({ name: `Wake ${t.name}`, parts: ['wyrd'] })}>Wake it with a Wyrd roll<//></div>`))}
    ${ui.editing && html`<${Btn} icon="plus" onClick=${() => ed('Add a token', d => { d.tokens.push({ id: CTL.uid(), name: 'New token', dots: 1, text: '' }); })}>Add a token<//>`}<//>`;
}

function Wyrd({ c }) {
  const w = CTL.WYRD[c.wyrd];
  return html`<${Band} id="wyrd" title="Wyrd"><div class="line big"><${Rater} name="Wyrd" n=${c.wyrd} min=${ui.editing ? 1 : c.wyrd} max=${ui.editing ? 10 : c.wyrd} onSet=${n => ed('Wyrd', d => { d.wyrd = n; }, 'wyrd')}><${Dots} n=${c.wyrd} max=${10}/><//></div>
    <p>Holds ${w[1]} Glamour, spends ${w[2]} a turn. Traits go up to ${w[0]}.${c.wyrd >= 6 ? ` Frailties apply, and you need fresh Glamour about every ${11 - c.wyrd} days.` : ''}</p><//>`;
}

UI.Magic = ({ c }) => html`<${Contracts} c=${c}/><${Nature} c=${c}/><${Court} c=${c}/><${Harvest} c=${c}/><${Pledges} c=${c}/><${Tokens} c=${c}/>${html`<${Wyrd} c=${c}/>`}`;
}
