/* Story: who the character is, Experience, belongings, notes. */
{
const { html, signed, ui, ed, sheet, Icon, Btn, Band, Field, Select, Stepper } = UI;
const { useState } = UI;

const text = (k, label, area) => ({ k, label, area });
const FACTS = [text('name', 'Name'), text('concept', 'Concept'), text('player', 'Player'), text('chronicle', 'Chronicle'), text('virtue', 'Virtue'), text('vice', 'Vice'), text('entitlement', 'Entitlement')];
const LONG = [text('mien', 'Mien: what other changelings see', 1), text('mask', 'Mask: what everyone else sees', 1), text('keeper', 'Keeper, durance and escape', 1), text('equipment', 'Equipment', 1), text('notes', 'Notes', 1)];
const bind = (c, f) => html`<${Field} key=${f.k} id=${'c-' + f.k} label=${f.label} area=${f.area} value=${c[f.k]} onSet=${v => ed(f.label.split(':')[0], d => { d[f.k] = v; }, 'c-' + f.k)}/>`;
const courts = c => [['', 'None'], ...Object.entries(CTL.COURTS).map(([k, x]) => [k, x.name]), ...(c.court && !CTL.COURTS[c.court] ? [[c.court, c.court]] : [])];

function Who({ c }) {
  const s = CTL.seeming(c), k = CTL.kith(c), kind = [s?.name, k?.name || c.kithName].filter(Boolean).join(', ');
  if (ui.editing) return html`<${Band} id="who" title="Who" kind="deep"><div class="grid2">${FACTS.map(f => bind(c, f))}
      <${Select} id="c-court" label="Court" value=${c.court} options=${courts(c)} onSet=${v => ed('Court', d => { d.court = v; })}/>
      <div class="field"><span class="label">Seeming and kith</span><${Btn} onClick=${() => sheet('seeming')}>${kind || 'Choose'}<//></div></div><//>`;
  const rows = [['Seeming and kith', kind], ['Court', CTL.court(c)?.name || c.court], ...FACTS.slice(1).map(f => [f.label, c[f.k]])].filter(([, v]) => v);
  return html`<${Band} id="who" title="Who" kind="deep">${rows.length ? html`<dl class="facts">${rows.map(([a, b]) => html`<div key=${a}><dt>${a}</dt><dd dir="auto">${b}</dd></div>`)}</dl>` : html`<p class="dim">Nothing written yet.</p>`}<//>`;
}

function Experience({ c }) {
  const [n, setN] = useState(1), [why, setWhy] = useState(''), left = CTL.xpLeft(c), all = CTL.xpEarned(c);
  return html`<${Band} id="xp" title="Experience"><p class="big"><b>${left}</b> to spend${all !== left ? `, ${all} earned` : ''}</p>
    <${Btn} kind="main" onClick=${() => sheet('spend')}>Spend Experience<//>
    <form class="add" onSubmit=${e => { e.preventDefault(); ed(`${signed(n)} Experience`, d => { d.xp.push({ id: CTL.uid(), n, label: why.trim(), at: Date.now() }); }); setWhy(''); setN(1); }}>
      <${Stepper} name="Experience" n=${n} min=${-50} max=${50} show=${signed(n)} onSet=${setN}/><input id="xp-why" aria-label="What for" placeholder="What for" value=${why} dir="auto" autocomplete="off" onInput=${e => setWhy(e.target.value)}/><button class="btn" disabled=${!n}>Add</button></form>
    ${c.xp.length > 0 && html`<ul class="ledger">${[...c.xp].reverse().map(x => html`<li key=${x.id}><b>${signed(x.n)}</b><span dir="auto">${x.label || (x.n > 0 ? 'Earned' : 'Spent')}</span>${x.at ? html`<small>${new Date(x.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small>` : ''}<button class="sq" aria-label="Remove this entry" onClick=${() => { ed('Remove an Experience entry', d => { d.xp = d.xp.filter(y => y.id !== x.id); }); UI.toast('Entry removed. The dots it bought stay.', true); }}><${Icon} n="x"/></button></li>`)}</ul>`}<//>`;
}

const Pages = ({ c }) => html`<${Band} id="pages" title="Notes" kind="deep">${LONG.map(f => bind(c, f))}<//>`;

UI.Story = ({ c }) => html`<${Who} c=${c}/><${Experience} c=${c}/><${Pages} c=${c}/>`;
}
