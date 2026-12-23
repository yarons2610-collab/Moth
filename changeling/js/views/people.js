/* Characters: open, make, copy, bring in, delete and bring back. */
{
const { html, ui, set, go, sheet, toast, Icon, Btn, Band } = UI;

const kind = c => [CTL.seeming(c)?.name, CTL.kith(c)?.name || c.kithName].filter(Boolean).join(' ') || 'No seeming yet';
UI.kindOf = kind;

const copy = (text, done) => navigator.clipboard.writeText(text).then(() => toast(done)).catch(() => sheet('text', { text }));
UI.exportText = c => { const { making, ...rest } = c; return JSON.stringify({ app: 'changeling-sheet', ...rest, making }, null, 1); };

UI.People = () => {
  const s = UI.store, list = s.all(), st = s.status();
  return html`<${Band} id="people" title="Characters" kind="deep">
    ${!list.length && html`<div class="empty"><p>No characters here yet.</p></div>`}
    <div class="cast">${list.map(({ id, c }) => html`<article key=${id} class=${id === s.sel ? 'here' : ''}>
      <button class="open" onClick=${() => { s.select(id); set({ pool: null, result: null, editing: !!c.making }); go('play'); }}><h3 dir="auto">${c.name || 'Unnamed'}</h3><p>${kind(c)}, Wyrd ${c.wyrd}${c.making ? ', still being made' : ''}</p></button>
      <div class="acts"><${Btn} kind="quiet" onClick=${() => copy(UI.exportText(c), 'Copied. Paste it anywhere to keep or send it.')}>Copy as text<//>
        <${Btn} kind="quiet" onClick=${() => { const d = CTL.clone(c); d.name = `${c.name || 'Unnamed'} (copy)`; s.add(d); toast('Duplicated.'); }}>Duplicate<//>
        <${Btn} kind="quiet" onClick=${() => { s.remove(id); toast(`${c.name || 'Character'} deleted.`, true); }}>Delete<//></div></article>`)}</div>
    <div class="acts"><${Btn} kind="main" icon="plus" onClick=${() => sheet('new')}>New character<//><${Btn} onClick=${() => sheet('paste')}>Paste a sheet<//></div>
    <p class=${'state ' + st.k} role="status">${st.text}${st.k === 'wait' ? '…' : ''}</p>
    <div class="with"><claude-share></claude-share><claude-comment></claude-comment></div>
    ${s.trash.length > 0 && html`<details class="fold"><summary><span><b>Deleted</b><small>${UI.many(s.trash.length, 'sheet')} kept on this device</small></span><${Icon} n="down"/></summary><div class="rows">${s.trash.map(t => html`<div key=${t.id + t.at} class="row"><span><b dir="auto">${t.doc.name || 'Unnamed'}</b><small>${new Date(t.at).toLocaleDateString()}</small></span><${Btn} onClick=${() => { s.bringBack(t.id); toast('Brought back.'); }}>Bring back<//></div>`)}</div></details>`}<//>`;
};
}
