/* Traits: Attributes, Skills, specialties, Merits and flaws. Tapping a trait puts it in the dice pool. */
{
const { html, cx, ui, ed, pick, sheet, Btn, Dots, Rater, Band, Field, signed } = UI;

const setTrait = (kind, t, n) => ed(t.name, c => { c[kind][t.k] = n; }, 't-' + t.k);
const cap = c => CTL.WYRD[c.wyrd][0];

function Trait({ c, t, kind, usual }) {
  const base = c[kind][t.k], n = CTL.val(c, t.k), specs = c.specs.filter(s => s.skill === t.k), on = !!ui.pool && !ui.pool.name && ui.pool.parts.includes(t.k);
  const inNamed = !!ui.pool?.name && ui.pool.parts.includes(t.k);
  if (ui.editing) return html`<div class="line trait"><span>${t.name}</span><${Rater} name=${t.name} n=${base} min=${kind === 'attrs' ? 1 : 0} max=${Math.max(cap(c), base)} onSet=${v => setTrait(kind, t, v)}/></div>`;
  const un = kind === 'skills' && !n ? CTL.untrained(c, t.k).n : 0;
  return html`<button class=${cx('trait', !n && 'none')} aria-pressed=${on || inNamed} onClick=${() => pick(t.k)}><span class="name">${t.name}</span><${Dots} n=${n} base=${base} max=${5}/>
    ${un && un !== usual ? html`<small>untrained ${signed(un)}</small>` : !un && specs.length > 0 && html`<small dir="auto">${specs.map(s => s.name).join(', ')}</small>`}</button>`;
}

/* The penalty most of a group shares goes in its heading, so only the exceptions need a line. */
const usual = list => [...list].sort((a, b) => list.filter(x => x === b).length - list.filter(x => x === a).length)[0];
const Budget = ({ r }) => (r ? html`<em class=${cx('budget', r.n === r.of && 'ok', r.n > r.of && 'over')}>${r.n} of ${r.of}</em>` : null);

function Attributes({ c, plan }) {
  return html`<${Band} id="attributes" title="Attributes" kind="deep" aside=${!ui.editing && html`<p class="dim">Tap traits to build a dice pool</p>`}>
    <div class=${cx('attrs', ui.editing && 'edit')}>${CTL.GROUPS.map((g, i) => html`<div key=${g.k} class="col"><h3>${g.name}<${Budget} r=${plan?.attrs[i]}/></h3>${CTL.ATTRS.filter(a => a.g === g.k).map(t => html`<${Trait} key=${t.k} c=${c} t=${t} kind="attrs"/>`)}</div>`)}</div><//>`;
}

function Skills({ c, plan }) {
  return html`<${Band} id="skills" title="Skills"><div class=${cx('skills', ui.editing && 'edit')}>${CTL.GROUPS.map((g, i) => { const list = CTL.SKILLS.filter(s => s.g === g.k), un = usual(list.map(s => CTL.untrained(c, s.k).n)); return html`<div key=${g.k} class="col"><h3>${g.name}${ui.editing ? html`<${Budget} r=${plan?.skills[i]}/>` : html`<small>untrained ${signed(un)}</small>`}</h3><div class="list">${list.map(t => html`<${Trait} key=${t.k} c=${c} t=${t} kind="skills" usual=${un}/>`)}</div></div>`; })}</div>
    ${ui.editing && html`<div class="sub" id="specialties"><div class="head"><h3>Specialties</h3>${plan && html`<${Budget} r=${{ n: c.specs.length, of: 4 }}/>`}</div>
      ${c.specs.map(s => html`<div class="editor" key=${s.id}><${Field} id=${'s-' + s.id} label=${CTL.TRAIT[s.skill]?.name || 'Skill'} value=${s.name} onSet=${v => ed('Specialty', d => { d.specs.find(x => x.id === s.id).name = v; }, 's' + s.id)}/><${Btn} kind="quiet" icon="x" onClick=${() => ed(`Remove ${s.name}`, d => { d.specs = d.specs.filter(x => x.id !== s.id); })}>Remove<//></div>`)}
      <${Btn} icon="plus" onClick=${() => sheet('spec')}>Add a specialty<//></div>`}<//>`;
}

function Merits({ c, plan }) {
  const change = (id, fn, join) => ed('Merit', d => fn(d.merits.find(m => m.id === id)), join);
  return html`<${Band} id="merits" title="Merits" kind="deep" aside=${plan && html`<${Budget} r=${plan.steps.find(s => s.k === 'merits')}/>`}>
    ${!c.merits.length && !ui.editing && html`<p class="dim">No Merits on this sheet.</p>`}
    <div class="rows">${c.merits.map(m => { const def = CTL.meritOf(m); return ui.editing
      ? html`<div class="editor merit" key=${m.id}><${Field} id=${'m-' + m.id} label="Merit" value=${m.name} onSet=${v => change(m.id, x => { x.name = v; }, 'm' + m.id)}/><${Rater} name=${m.name} n=${m.dots} min=${0} max=${5} onSet=${n => change(m.id, x => { x.dots = n; }, 'md' + m.id)}/><${Field} id=${'mn-' + m.id} label="Note" value=${m.note} onSet=${v => change(m.id, x => { x.note = v; }, 'mn' + m.id)}/><${Btn} kind="quiet" icon="x" onClick=${() => ed(`Remove ${m.name}`, d => { d.merits = d.merits.filter(x => x.id !== m.id); })}>Remove<//></div>`
      : html`<details class="row" key=${m.id}><summary><span><b dir="auto">${m.name}</b>${m.note && html`<small dir="auto">${m.note}</small>`}</span><${Dots} n=${m.dots}/></summary><p>${def ? def.text : 'Written by you. No rules text.'}</p></details>`; })}</div>
    ${ui.editing && html`<${Btn} icon="plus" onClick=${() => sheet('merit')}>Add a Merit<//>`}<//>`;
}

const Flaws = ({ c }) => ((ui.editing || c.flaws || c.conditions) ? html`<${Band} id="flaws" title="Flaws and conditions">
  ${ui.editing ? html`<${Field} id="flaws-text" label="Flaws" area value=${c.flaws} onSet=${v => ed('Flaws', d => { d.flaws = v; }, 'flaws')}/><${Field} id="cond-text" label="Derangements and conditions" area value=${c.conditions} onSet=${v => ed('Conditions', d => { d.conditions = v; }, 'cond')}/>`
    : html`${c.flaws && html`<p class="own-text" dir="auto">${c.flaws}</p>`}${c.conditions && html`<p class="own-text" dir="auto">${c.conditions}</p>`}`}<//>` : null);

UI.Budget = Budget;
UI.Traits = ({ c }) => { const plan = c.making ? CTL.creation(c) : null; return html`<${Attributes} c=${c} plan=${plan}/><${Skills} c=${c} plan=${plan}/><${Merits} c=${c} plan=${plan}/><${Flaws} c=${c}/>`; };
}
