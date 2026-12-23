/* The dice tray: the pool being built, what can change it, and the last roll. */
{
const { html, cx, signed, ui, set, tune, clearPool, poolName, costText, rollPool, Icon, Btn, Chip, Stepper, ed, toast } = UI;

const Die = ({ d, i }) => html`<span class=${cx('die', d.hit && 'hit', d.extra && 'extra', d.lost && 'lost')} style=${`--i:${Math.min(i, 24)}`}>
  <svg viewBox="0 0 100 100" aria-hidden="true"><path class="d1" d="M50 3 95 41v19L50 97 5 60V41z"/><path class="d2" d="M50 3 78 60 50 76 22 60z"/></svg><b>${d.n}</b></span>`;

/* A die and everything rolled again because of it stay together on one string. */
const strings = dice => dice.reduce((all, d, i) => { if (d.extra && all.length) all[all.length - 1].push({ d, i }); else all.push([{ d, i }]); return all; }, []);

const WORDS = { exceptional: 'Exceptional success', success: 'Success', failure: 'Failure', dramatic: 'Dramatic failure' };
function Result({ r }) {
  if (r.init) return html`<div class="result" role="status"><div class="dice"><${Die} d=${{ n: r.die, hit: true }} i=${0}/></div><div class="says"><strong>Initiative ${r.die + r.mod}</strong><p>${r.die} on the die, ${signed(r.mod)}</p></div><button class="sq" aria-label="Close" onClick=${() => set({ result: null })}><${Icon} n="x"/></button></div>`;
  const e = r.ext, done = e && e.need > 0 && e.got >= e.need;
  return html`<div class=${cx('result', r.outcome)} role="status" key=${r.at}>
    <div class="says"><strong>${r.wins ? `${r.wins} ${r.wins === 1 ? 'success' : 'successes'}` : WORDS[r.outcome]}</strong>
      ${!!(r.outcome === 'exceptional' || r.paid || e || (r.deal && r.wins)) && html`<p>${[r.deal && r.wins && `${r.wins} ${r.deal} damage.`, r.outcome === 'exceptional' && 'Exceptional success.', r.paid && `Paid ${r.paid}.`, e && (e.need ? `${e.got} of ${e.need} after ${UI.many(e.rolls, 'roll')}${done ? '. Done!' : '.'}` : `${e.got} in total after ${UI.many(e.rolls, 'roll')}.`)].filter(Boolean).join(' ')}</p>`}
      ${r.gain > 0 && html`<${Btn} icon="plus" onClick=${UI.harvest}>Take ${r.gain} Glamour<//>`}</div>
    <div class="dice">${strings(r.dice).map((s, i) => html`<span key=${i} class=${cx('string', s.length > 1 && 'tied')}>${s.map(x => html`<${Die} key=${x.i} ...${x}/>`)}</span>`)}</div>
    <button class="sq" aria-label="Close the result" onClick=${() => set({ result: null })}><${Icon} n="x"/></button></div>`;
}

const AGAIN = [[10, '10-again'], [9, '9-again'], [8, '8-again'], [0, 'None']];
function More({ p, q }) {
  const flip = key => tune({ off: { ...p.off, [key]: !p.off[key] } });
  const save = () => {
    const name = poolName(p);
    ed(`Save ${name}`, c => { c.quick.push({ id: CTL.uid(), name, parts: p.parts, extra: p.extra, mod: p.mod, on: p.on, again: p.again, rote: p.rote, weaponAgain: p.weaponAgain }); });
    toast(`${name} is on the Play page. Rename it there with Edit.`, true);
  };
  return html`<div class="more" id="tray-more">
    ${q.lines.length > 0 && html`<fieldset><legend>Applied for you</legend><div class="chips">${q.lines.map(l => html`<${Chip} key=${l.key} on=${!l.off} onClick=${() => flip(l.key)}>${l.label} ${signed(l.n)}<//>`)}</div></fieldset>`}
    <fieldset><legend>Roll again on ${q.why && html`<span class="dim">(${q.why})</span>`}</legend><div class="chips">${AGAIN.map(([n, t]) => html`<${Chip} key=${n} on=${q.again === n} onClick=${() => tune({ again: p.again === n ? null : n })}>${t}<//>`)}
      <${Chip} on=${p.rote} onClick=${() => tune({ rote: !p.rote })}>Rote: reroll failures once<//></div></fieldset>
    ${q.boost && html`<div class="line"><span>Glamour for extra dice<small>${q.boost.from}${q.boost.note ? `, ${q.boost.note}` : ''}. Up to ${q.glamMax} now.</small></span><${Stepper} name="Glamour for dice" n=${q.glam} max=${q.glamMax} onSet=${n => tune({ glam: n })}/></div>`}
    ${!p.less && html`<div class="line"><span>Target’s trait, taken off</span><${Stepper} name="Target’s trait" n=${0} max=${20} onSet=${n => tune({ less: { label: 'Target’s trait', n } })}/></div>`}
    <div class="line"><span>Extended action<small>${p.ext ? 'Successes add up from roll to roll.' : 'Add up successes over several rolls.'}</small></span>
      ${p.ext ? html`<${Stepper} name="Successes needed" n=${p.ext.need} max=${50} show=${p.ext.need || 'any'} onSet=${n => tune({ ext: { ...p.ext, need: n } })}/>` : html`<${Btn} onClick=${() => tune({ ext: { need: 5, got: 0, rolls: 0 } })}>Start<//>`}</div>
    ${p.note && html`<p>${p.note}</p>`}
    <div class="line"><span class="dim">${Math.round(CTL.odds({ dice: q.dice, chance: q.chance, rote: p.rote }) * 100)}% to get at least one success</span>${!p.contract && html`<${Btn} icon="plus" onClick=${save}>Save roll<//>`}</div>
  </div>`;
}

UI.Tray = ({ c }) => {
  const p = ui.pool, r = ui.result;
  if (!p) return r ? html`<section class="tray" aria-label="Dice"><${Result} r=${r}/></section>` : null;
  const q = CTL.pool(c, p), name = poolName(p);
  const sums = [...q.parts.map(x => x.n), ...p.extra.map(x => +x.n || 0)];
  const rest = q.total - CTL.sum(sums);
  const line = [sums.join(' + ') + (rest ? ` ${rest > 0 ? '+' : '−'} ${Math.abs(rest)}` : ''), q.again !== 10 && (q.again ? `${q.again}-again` : 'no 10-again'), costText(q.cost) && `costs ${costText(q.cost)}`].filter(Boolean).join(', ');
  const chip = o => html`<${Chip} key=${o.key} on=${o.on} onClick=${() => tune({ on: { ...p.on, [o.key]: !p.on[o.key] } })}><bdi>${o.label}</bdi> ${[o.dice && signed(o.dice), o.again && `${o.again}-again`].filter(Boolean).join(', ')}<//>`;
  return html`<section class="tray" aria-label="Dice pool">
    ${r && !r.init && html`<${Result} r=${r}/>`}
    ${ui.more && html`<${More} p=${p} q=${q}/>`}
    ${q.warn.length > 0 && html`<p class="warn">${q.warn.join(' ')}</p>`}
    <div class="opts">
      <${Stepper} name="Dice, more or fewer" n=${p.mod} min=${-20} max=${30} show=${p.mod ? signed(p.mod) : '±0'} onSet=${n => tune({ mod: n })}/>
      ${p.less && html`<span class="less"><span>${p.less.label}</span><${Stepper} name=${p.less.label} n=${p.less.n} max=${20} show=${p.less.n ? `−${p.less.n}` : '0'} onSet=${n => tune({ less: { ...p.less, n } })}/></span>`}
      ${p.cost && p.cost.g > 0 && html`<${Chip} on=${p.free} onClick=${() => tune({ free: !p.free })}>${p.contract ? 'Catch met: no Glamour' : 'Already paid'}<//>`}
      ${q.options.map(chip)}
      <${Chip} on=${p.wp} onClick=${() => tune({ wp: !p.wp })}>Willpower +${q.wpDice || 3}<//>
      ${q.boost && q.glamMax > 0 && html`<${Chip} on=${q.glam > 0} onClick=${() => tune({ glam: q.glam ? 0 : 1 })}>Glamour +${q.glam || 1}<//>`}
    </div>
    <div class="bar">
      <button class="sum" aria-expanded=${ui.more} aria-controls="tray-more" onClick=${() => set({ more: !ui.more })}><b dir="auto">${name}</b><small>${line}</small><${Icon} n=${ui.more ? 'down' : 'more'}/></button>
      <button class="sq" aria-label="Clear the pool" onClick=${clearPool}><${Icon} n="x"/></button>
      <button class="btn main roll" onClick=${rollPool} disabled=${q.empty}>${q.chance ? 'Chance die' : html`Roll <b>${q.dice}</b>`}</button>
    </div>
  </section>`;
};
}
