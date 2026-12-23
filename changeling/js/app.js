/* The frame around the views, and the start of the app. */
{
const { html, render, useState, useEffect, useLayoutEffect, useRef, useMemo, cx, ui, set, go, sheet, undo, Icon, Btn, Band } = UI;

const TABS = [['play', 'Play'], ['traits', 'Traits'], ['magic', 'Magic'], ['story', 'Story'], ['rules', 'Rules']];
const VIEWS = { play: 'Play', traits: 'Traits', magic: 'Magic', story: 'Story', rules: 'Rules', characters: 'People' };

function Top({ id, c }) {
  const ref = useRef(), [aspect, setAspect] = useState(() => innerWidth / 230);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => { const b = ref.current.getBoundingClientRect(); if (b.height) setAspect(Math.round((b.width / b.height) * 10) / 10); });
    ro.observe(ref.current); return () => ro.disconnect();
  }, []);
  const art = useMemo(() => CTL.hedge({ seed: id || 'hedge', court: c?.court, wyrd: c?.wyrd || 3, clarity: c ? c.clarity : 9, aspect }), [id, c?.court, c?.wyrd, c?.clarity, aspect]);
  const drives = !!c?.modes.some(m => m.on && m.car);
  return html`<header class=${cx('top', drives && 'drives')} ref=${ref}><div class="art" dangerouslySetInnerHTML=${{ __html: art }}/>
    <div class="who"><h1 dir="auto">${c ? c.name || 'Unnamed' : 'Changeling character sheets'}</h1>${c && html`<p>${UI.kindOf(c)}, Wyrd ${c.wyrd}${CTL.court(c) ? `, ${CTL.court(c).name} court` : ''}</p>`}</div></header>`;
}

/* Undo, edit and the way to the other characters stay in reach while the page scrolls. */
function Tools({ c, stuck }) {
  return html`<div class=${cx('tools', stuck && 'stuck')}>
    <button class="tool" onClick=${() => go(ui.tab === 'characters' ? 'play' : 'characters')} aria-label="Characters"><${Icon} n="people"/></button>
    <b dir="auto">${stuck && c ? c.name || 'Unnamed' : ''}</b>
    ${c && html`<button class="tool" onClick=${undo} disabled=${!UI.store.lastUndo} aria-label=${UI.store.lastUndo ? `Undo: ${UI.store.lastUndo}` : 'Undo'}><${Icon} n="undo"/></button>
      <button class="tool text" aria-pressed=${ui.editing} onClick=${() => set({ editing: !ui.editing, pool: null, result: null })}><${Icon} n=${ui.editing ? 'check' : 'edit'}/>${ui.editing ? 'Done' : 'Edit'}</button>`}</div>`;
}

/* Open a page at one of its parts. */
const jump = (tab, id) => { go(tab); set({ tab }); requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); };
const WHERE = { seeming: () => sheet('seeming'), attrs: () => jump('traits', 'attributes'), skills: () => jump('traits', 'skills'), specs: () => jump('traits', 'specialties'), contracts: () => jump('magic', 'contracts'), merits: () => jump('traits', 'merits'), name: () => jump('story', 'who') };
function Guide({ c }) {
  const plan = CTL.creation(c), done = plan.steps.filter(s => s.ok).length;
  const finish = () => { UI.ed('Finish the character', d => { d.making = false; d.glamour = Math.floor(CTL.WYRD[d.wyrd][1] / 2); d.wp.spent = 0; }); set({ editing: false }); go('play'); UI.toast(`${c.name || 'The character'} is ready to play.`, true); };
  return html`<${Band} id="guide" kind="guide" title="Making a character" aside=${html`<p>${done} of ${plan.steps.length} done</p>`}>
    <div class="steps">${plan.steps.map(s => html`<button key=${s.k} class=${cx('step', s.ok && 'ok')} onClick=${WHERE[s.k]}><${Icon} n=${s.ok ? 'check' : 'right'}/><span><b>${s.name}</b><small>${s.rows ? s.rows.map(r => `${r.n}/${r.of}`).join(', ') : s.of ? `${s.n} of ${s.of}${s.extra ? `. ${s.extra}` : ''}` : s.extra || 'Done'}</small></span></button>`)}</div>
    <p class="dim">The group with the most dots gets the biggest share, and a fifth dot counts double. You can finish early and keep editing later.</p><${Btn} kind="main" onClick=${finish}>Finish<//><//>`;
}

function Empty() {
  const st = UI.store.status();
  if (!UI.store.ready) return html`<${Band} id="wait" kind="deep"><p class="big">${st.text}…</p>${UI.store.late && html`<p class="dim">You can start a new one meanwhile. It joins the others when they arrive.</p><${Btn} onClick=${() => sheet('new')}>New character<//>`}<//>`;
  return html`<${Band} id="empty" kind="deep"><p class="big">No characters yet</p><p>Make one step by step, with the dots counted for you, or bring in a sheet you copied from here before.</p>
    <div class="acts"><${Btn} kind="main" icon="plus" onClick=${() => sheet('new')}>New character<//><${Btn} onClick=${() => sheet('paste')}>Paste a sheet<//><${Btn} onClick=${() => go('rules')}>Read the rules<//></div><//>`;
}

function useWide() {
  const [wide, setWide] = useState(() => matchMedia('(min-width: 1040px)').matches);
  useEffect(() => { const m = matchMedia('(min-width: 1040px)'), on = () => setWide(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  return wide;
}

function App() {
  const id = UI.store.sel, c = id ? UI.store.get(id) : null, wide = useWide(), main = useRef(), [stuck, setStuck] = useState(false);
  const tab = VIEWS[ui.tab] ? ui.tab : 'play', two = wide && !!c, shown = two && tab === 'play' ? 'traits' : tab, View = UI[VIEWS[shown]], free = shown === 'rules' || shown === 'characters';
  // Changing pages keeps the picture out of the way if it already was
  useLayoutEffect(() => { const m = main.current, h = m.querySelector('.top').offsetHeight; m.scrollTop = Math.min(m.scrollTop, Math.max(0, h - 56)); }, [shown, ui.rule]);
  const nav = kind => html`<nav class=${kind} aria-label="Pages">${TABS.filter(([k]) => !(two && k === 'play')).map(([k, name]) => html`<a key=${k} href=${'#' + k} aria-current=${shown === k ? 'page' : undefined} onClick=${() => { if (ui.tab === k && k === 'rules') set({ rule: '', q: '' }); }}><${Icon} n=${k}/><span>${name}</span></a>`)}</nav>`;
  const page = html`<div class=${cx('view', !two && wide && 'solo')}>${c?.making && !free && html`<${Guide} c=${c}/>`}${c || free ? html`<${View} c=${c}/>` : html`<${Empty}/>`}</div>`;
  return html`<main ref=${main} onScroll=${e => { const s = e.currentTarget.scrollTop > main.current.querySelector('.top').offsetHeight - 64; if (s !== stuck) setStuck(s); }}>
      <${Tools} c=${c} stuck=${stuck}/><${Top} id=${id} c=${c}/>
      ${two ? html`<div class="two"><div class="view"><${UI.Play} c=${c}/></div><div>${nav('tabs')}${page}</div></div>` : html`${wide && nav('tabs')}${page}`}
    </main>
    <footer class="dock">${c && html`<${UI.Tray} c=${c}/>`}${!wide && nav('')}</footer>
    <${UI.Sheets} c=${c}/>
    <div class="toasts" role="status" aria-live="polite">${ui.toast && html`<div class="toast" key=${ui.toast.n}><span>${ui.toast.text}</span>${ui.toast.undo && html`<button onClick=${undo}>Undo</button>`}</div>`}</div>`;
}

/* ---- start ---- */
const place = () => { try { const s = window.localStorage; s.setItem('ctl-test', '1'); s.removeItem('ctl-test'); return s; } catch { return null; } };
const fromHash = () => { const k = location.hash.slice(1); return VIEWS[k] ? k : 'play'; };

function start(back = {}) {
  const claude = window.claude, store = CTL.makeStore({ storage: place(), shared: !!claude?.use });
  UI.use(store);
  if (!(back.store && store.load(back.store))) store.open();
  Object.assign(ui, back.ui || {}, { tab: fromHash(), sheet: null, toast: null });
  if (UI.store.sel && store.get(store.sel)?.making) ui.editing = true;
  const root = document.getElementById('app'), draw = () => render(html`<${App}/>`, root);
  root.textContent = '';
  UI.draw = draw; store.on(draw); draw();
  store.connect(claude?.use ? claude.use('db') : null, claude?.use ? claude.use('user') : null);
  addEventListener('hashchange', () => set({ tab: fromHash(), more: false, sheet: null }));
  addEventListener('pagehide', store.saveNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) store.saveNow(); });
  addEventListener('storage', e => { if (e.key === CTL.STORE_KEY && !claude?.use) { store.open(); draw(); } });
  claude?.hot?.snapshot?.(() => ({ store: store.dump(), ui: { editing: ui.editing, pool: ui.pool, result: ui.result, rule: ui.rule, q: ui.q, how: ui.how } }));
  if (!claude && window.top === window && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
