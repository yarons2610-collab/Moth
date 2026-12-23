/* Rules: a small reference with a search over everything the app knows. */
{
const { html, cx, signed, ui, set, sheet, Icon, Dots, Band, Text, Btn } = UI;
const { useMemo } = UI;

const LV = CTL.PLEDGE.levels;
const worth = d => (d.v.length > 1 ? d.v.map(signed).join(', ') : signed(d.v[0]));
/* Everything that can be found, as { t: title, s: text, in: where, open } */
function index() {
  const out = [], add = (t, s, at, open) => out.push({ t, s, at, open, hay: `${t} ${s} ${at}`.toLowerCase() });
  for (const r of CTL.RULES) for (const [t, lines] of r.text) add(t, lines.join(' ').replaceAll(' | ', ': ').replaceAll('- ', ''), r.name, () => set({ rule: r.k }));
  for (const x of CTL.CONTRACTS) for (const y of x.clauses) add(y.name, `${y.text} ${y.catch}`, `${x.name} ${y.n}`, () => sheet('clause', { from: x.k, n: y.n }));
  for (const y of CTL.GOBLIN.clauses) add(y.name, `${y.text} ${y.back || ''}`, `Goblin Contract ${y.n}`, () => sheet('clause', { from: 'goblin', goblin: y.k }));
  for (const s of Object.values(CTL.SEEMINGS)) add(s.name, `${s.of} ${s.bless} ${s.curse}`, 'Seeming', () => set({ rule: 'seemings' }));
  for (const k of Object.values(CTL.KITHS)) add(k.name, `${k.gift}. ${k.text}`, `${CTL.SEEMINGS[k.of].name} kith`, () => set({ rule: 'seemings' }));
  for (const [, k] of Object.entries(CTL.COURTS)) add(`${k.name} court`, `${k.of}. ${k.mantle.join(' ')}`, 'Court', () => set({ rule: 'courts' }));
  for (const m of CTL.MERITS) add(m.name, m.text, `${m.g} Merit`, () => set({ rule: 'merits' }));
  for (const [kind, name] of [['tasks', 'Pledge task'], ['boons', 'Pledge boon'], ['sanctions', 'Pledge sanction']]) for (const d of CTL.PLEDGE[kind]) add(d.name, `${d.text} (${worth(d)})`, name, () => set({ rule: 'pledges' }));
  for (const x of CTL.CLARITY) for (const s of x.sins) add(s, `Breaking point at Clarity ${x.n}, roll ${x.dice} dice.`, 'Clarity', () => set({ rule: 'clarity' }));
  for (const [t, s] of CTL.FRUITS) add(t, s, 'Goblin fruit', () => set({ rule: 'hedge' }));
  return out;
}

const TABLES = {
  wyrd: ({ c }) => html`<table><thead><tr><th>Wyrd</th><th>Trait limit</th><th>Glamour</th><th>A turn</th></tr></thead><tbody>${CTL.WYRD.slice(1).map((r, i) => html`<tr key=${i} class=${c?.wyrd === i + 1 ? 'here' : ''}><th>${i + 1}</th><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`)}</tbody></table>`,
  clarity: ({ c }) => html`<ol class="ladder">${CTL.CLARITY.map(x => html`<li key=${x.n} class=${c?.clarity === x.n ? 'here' : ''}><span class="moon" dangerouslySetInnerHTML=${{ __html: CTL.moonIcon(x.n) }}/><div><h4>Clarity ${x.n}<small>${x.dice} dice</small></h4><ul>${x.sins.map(s => html`<li key=${s}>${s}</li>`)}</ul></div></li>`)}</ol>`,
  seemings: ({ c }) => Object.entries(CTL.SEEMINGS).map(([k, s]) => html`<details key=${k} class="fold seem" open=${k === c?.seeming}><summary><span><b>${s.name}</b><small>${s.of}</small></span><${Icon} n="down"/></summary><dl class="gifts"><div><dt>Blessing</dt><dd>${s.bless}</dd></div><div><dt>Curse</dt><dd>${s.curse}</dd></div><div><dt>Contract</dt><dd>${CTL.contractOf(s.contract).name}</dd></div></dl>
    <h4>Kiths</h4><dl class="kiths">${Object.values(CTL.KITHS).filter(x => x.of === k).map(x => html`<div key=${x.k}><dt>${x.name}<small>${x.gift}</small></dt><dd>${x.text}${x.check ? html` <span class="check">Check the book.</span>` : ''}</dd></div>`)}</dl></details>`),
  courts: () => Object.entries(CTL.COURTS).map(([k, x]) => html`<section key=${k} class="part"><h3>${x.name}<small>${x.of}</small></h3><ul class="mantle">${x.mantle.map((t, i) => html`<li key=${i} class="have"><${Dots} n=${[1, 3, 5][i]}/><span>${t}</span></li>`)}</ul></section>`),
  contracts: ({ c }) => [['universal', 'Open to everyone'], ['seeming', 'Seeming Contracts'], ['court', 'Court Contracts']].map(([g, name]) => html`<section key=${g} class="part"><h3>${name}</h3>${CTL.CONTRACTS.filter(x => x.group === g).map(x => html`<details key=${x.k} class="fold"><summary><span><b>${x.name}</b><small>${x.for ? `${(CTL.SEEMINGS[x.for] || CTL.COURTS[x.for]).name}. ` : ''}${x.about}</small></span><${Icon} n="down"/></summary><div class="rows">${x.clauses.map(y => html`<${UI.Clause} key=${y.n} c=${c} from=${x.k} x=${y} compact/>`)}</div></details>`)}</section>`)
    .concat(html`<section key="goblin" class="part"><h3>Goblin Contracts</h3><details class="fold"><summary><span><b>All of them</b><small>${CTL.GOBLIN.about}</small></span><${Icon} n="down"/></summary><div class="rows">${CTL.GOBLIN.clauses.map(y => html`<${UI.Clause} key=${y.k} c=${c} from="goblin" x=${y} compact/>`)}</div></details></section>`),
  pledges: () => [['tasks', 'Tasks'], ['boons', 'Boons'], ['sanctions', 'Sanctions'], ['durations', 'Duration']].map(([k, name]) => html`<section key=${k} class="part"><h3>${name}</h3><dl class="worth">${CTL.PLEDGE[k].map(d => html`<div key=${d.k}><dt>${d.name}<b>${k === 'durations' ? signed(d.v) : worth(d)}</b></dt>${d.text && html`<dd>${d.text}</dd>`}</div>`)}</dl></section>`),
  fruits: () => html`<section class="part"><h3>Goblin fruit</h3><dl class="kiths">${CTL.FRUITS.map(([a, b]) => html`<div key=${a}><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></section>`,
  merits: () => ['Changeling', 'Mental', 'Physical', 'Social'].map(g => html`<section key=${g} class="part"><h3>${g}</h3><dl class="kiths">${CTL.MERITS.filter(m => m.g === g).map(m => html`<div key=${m.k}><dt>${m.name}<small>${m.dots.length > 2 ? `${m.dots[0]} to ${m.dots[m.dots.length - 1]} dots` : m.dots.join(' or ') + (m.dots.length === 1 && m.dots[0] === 1 ? ' dot' : ' dots')}</small></dt><dd>${m.text}</dd></div>`)}</dl></section>`),
  xp: () => html`<table><thead><tr><th>Trait</th><th>Experience</th></tr></thead><tbody>${CTL.XP.map(x => html`<tr key=${x.k}><td>${x.name}</td><td>${x.flat ?? `new dots × ${x.per}`}</td></tr>`)}</tbody></table>`,
};

function Page({ c, r }) {
  const T = TABLES[r.table], list = CTL.RULES, i = list.indexOf(r), next = list[i + 1];
  return html`<${Band} kind="rule"><button class="btn quiet back" onClick=${() => set({ rule: '' })}><${Icon} n="left"/>All rules</button><h2>${r.name}</h2>
    ${r.text.map(([h, lines]) => html`<section key=${h}><h3>${h}</h3><${Text} lines=${lines}/></section>`)}
    ${T && html`<${T} c=${c}/>`}
    ${r.k === 'clarity' && c && html`<${Btn} kind="main" onClick=${() => sheet('breaking')}>Roll a breaking point<//>`}
    ${next && html`<button class="btn quiet" onClick=${() => set({ rule: next.k })}>Next: ${next.name}<${Icon} n="right"/></button>`}<//>`;
}

UI.Rules = ({ c }) => {
  const all = useMemo(index, []), q = ui.q.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean), r = CTL.RULES.find(x => x.k === ui.rule);
  if (r && !q) return html`<${Page} c=${c} r=${r}/>`;
  const score = x => (x.t.toLowerCase().startsWith(q) ? 0 : x.t.toLowerCase().includes(q) ? 1 : 2);
  const hits = q ? all.filter(x => words.every(w => x.hay.includes(w))).sort((a, b) => score(a) - score(b)).slice(0, 40) : [];
  return html`<${Band} id="rules" title="Rules" kind="deep">
    <div class="find"><${Icon} n="search"/><input id="rules-q" type="search" placeholder="Search Contracts, kiths, Merits, conditions" aria-label="Search the rules" value=${ui.q} onInput=${e => set({ q: e.target.value })} autocomplete="off"/></div>
    ${q ? html`<p class="dim" role="status">${hits.length ? UI.many(hits.length, 'result') + (hits.length === 40 ? ' or more' : '') : `Nothing matches “${ui.q.trim()}”.`}</p><div class="rows">${hits.map((x, i) => html`<button key=${i} class="row hit" onClick=${() => { x.open(); if (ui.rule) set({ q: '' }); }}><span><b>${x.t}</b><small>${x.at}</small><span class="snip">${x.s}</span></span><${Icon} n="right"/></button>`)}</div>`
      : html`<div class="index">${CTL.RULES.map(x => html`<button key=${x.k} class="row" onClick=${() => set({ rule: x.k })}><span><b>${x.name}</b><small>${x.of}</small></span><${Icon} n="right"/></button>`)}</div>`}<//>`;
};
}
