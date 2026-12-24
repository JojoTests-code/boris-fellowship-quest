import { SPECIALTIES, SPEC, FORMATS, DIFFS, DIFF, COUNTS, TIMERS, RAPID_SECONDS, CHICK, Q, MILESTONES, pick, forDaily, chickMessage, reaction, feedbackPick, art, moodArt, xmasWeek, xmasResult, ACHIEVEMENTS, ACH, ACH_GROUPS } from './content.js';
import { Store } from './store.js';
import * as E from './engine.js';
import { parseImport } from './importer.js';
import { play } from './sound.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pct = x => x == null ? '–' : Math.round(x * 100) + '%';
const store = new Store();
const S = () => store.state;
const bank = new E.Bank();
let view = { name: 'welcome' };
let builtIn = [];
let ticker = null, lastTick = 0;
const LETTERS = 'ABCDEFGH';
const MODE_NAME = { practice: 'Solo practice', mistakes: 'Mistakes revision', daily: 'Today\'s challenge', repeat: 'Repeat incorrect', sudden: 'Sudden death', clock: 'Beat the clock' };
const speed = s => E.SPEED.includes(s?.mode);
const RLABEL = { correct: 'correct', partial: 'partial', wrong: 'incorrect' };

// ---------- icons -------------------------------------------------------------
const I = {
  back: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  play: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  redo: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  star: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 6.9H22l-6 4.6 2.3 7.1L12 16.3 5.7 20.6 8 13.5 2 8.9h7.6z"/></svg>',
  book: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
  sound: on => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/>${on ? '<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.2 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`,
  mark: f => `<svg class="icon" viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>`,
  cal: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  bolt: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  moon: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M40 6a26 26 0 1 0 18 44A22 22 0 0 1 40 6z"/></svg>',
};
const chickImg = (mood, alt = 'The chick, holding a knife') => `<img src="${CHICK[mood] || CHICK.neutral}" alt="${esc(alt)}" class="chick" draggable="false">`;
// Reaction stickers: used everywhere except the welcome screen, which keeps the original plush chick.
const sticker = (n, alt = 'The chick, holding a knife') => `<img src="img/react-${n}.webp" alt="${esc(alt)}" class="chick sticker" draggable="false">`;

// ---------- boot -------------------------------------------------------------------
function drawSky() {
  const r = E.rng(7), sky = document.createElement('div'); sky.id = 'sky';
  sky.innerHTML = Array.from({ length: 28 }, (_, i) => {
    const glyph = i % 3 ? '✦' : '✧', cls = i % 5 === 0 ? 'r' : i % 4 === 0 ? 'l' : '';
    return `<i class="${cls}" style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;font-size:${(8 + r() * 14).toFixed(0)}px;animation-delay:${(r() * 4).toFixed(1)}s">${glyph}</i>`;
  }).join('');
  document.body.prepend(sky);
}
function refreshBank() { bank.set([...builtIn, ...Object.values(S().custom)]); }

async function boot() {
  drawSky();
  try {
    const res = await fetch('data/questions.json');
    builtIn = (await res.json()).questions;
  } catch (e) {
    app.innerHTML = `<div class="card empty">${sticker('fire-sulk')}<h2>The question bank didn't load.</h2><p class="muted">Check your connection and reload. Offline use works once the app has loaded once.</p></div>`;
    return;
  }
  refreshBank();
  const hot = window.claude?.hot;
  const restore = d => { if (d && d.view && d.view.name !== 'welcome') view = d.view; render(); };
  if (hot && hot.ready) { hot.snapshot(() => ({ view })); hot.ready(restore); } else restore(null);
  store.on(remote => {
    if (remote) { refreshBank(); if (!['quiz', 'setup'].includes(view.name)) render(); }
    syncPill();
  });
  store.connect();
  if (!window.claude) navigator.storage?.persist?.().catch(() => {}); // ask the browser not to evict progress
  addEventListener('visibilitychange', () => { if (document.hidden) store.flushLocal(); });
  addEventListener('pagehide', () => store.flushLocal());
  if ('serviceWorker' in navigator && window.self === window.top && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// ---------- navigation ---------------------------------------------------------------
function go(name, extra = {}) {
  view = { name, ...extra };
  stopTicker();
  render();
  scrollTo(0, 0);
}
function render() {
  stopTicker();
  const fn = { welcome: vWelcome, dash: vDash, setup: vSetup, quiz: vQuiz, results: vResults, mistakes: vMistakes, daily: vDaily, bank: vBank, achievements: vAch, modes: vModes }[view.name] || vDash;
  fn();
  syncPill();
}
const SYNC = { local: ['This device', ''], connecting: ['Connecting…', ''], synced: ['Synced', 'ok'], syncing: ['Saving…', 'ok'], readonly: ['This device only', 'warn'], offline: ['Offline', 'warn'] };
function syncPill() { const el = $('#sync'); if (!el) return; const [t, c] = SYNC[store.status] || SYNC.local; el.className = 'sync ' + c; el.innerHTML = `<b></b><span>${t}</span>`; el.title = t; }
const topbar = (title, back = 'dash', right = '') => `<div class="top">${back ? `<button class="btn ghost" data-act="go" data-to="${back}" aria-label="Back">${I.back}</button>` : ''}<span class="title grow">${title}</span>${right}</div>`;

function toast(msg, img = art(msg)) { document.querySelector('.toast')?.remove(); const t = document.createElement('div'); t.className = 'toast' + (img ? ' with-img' : ''); t.setAttribute('role', 'status'); t.textContent = msg; if (img) { const i = document.createElement('img'); i.src = img; i.alt = ''; t.prepend(i); } document.body.append(t); setTimeout(() => t.remove(), 3200); }
function modal(html, onAct, onClose) {
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="card stack">${html}</div>`;
  m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (e.target === m || b) { const v = b?.dataset.m; m.remove(); if (v && onAct) onAct(v); if (onClose) onClose(); } });
  document.body.append(m); m.querySelector('button')?.focus();
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'confetti';
  const cols = ['#E8A8C4', '#C9B9E8', '#C8D9EE', '#F6C9DC', '#987A9B'];
  c.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;color:${cols[i % 5]};font-size:${12 + Math.random() * 16}px;animation-delay:${Math.random() * .8}s">${i % 2 ? '✦' : '★'}</i>`).join('');
  document.body.append(c); setTimeout(() => c.remove(), 3600);
}

// Pink and lilac petal shower for a perfect session.
function petals() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = [['#FBDDE9', '#E8A8C4'], ['#E8DEF7', '#C9B9E8'], ['#FFF1F6', '#E8A8C4'], ['#DCCFF2', '#B8A3DE'], ['#F6C9DC', '#D98FB2']];
  const c = document.createElement('div'); c.className = 'petals'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 48 }, (_, i) => {
    const [a, b] = cols[i % cols.length], sz = 10 + Math.random() * 12;
    return `<i style="left:${Math.random() * 100}%;--s:${sz.toFixed(1)}px;--dur:${(3.6 + Math.random() * 2.4).toFixed(2)}s;--del:${(Math.random() * 1.6).toFixed(2)}s;--dx:${Math.round(Math.random() * 160 - 80)}px"><b style="background:linear-gradient(135deg,${a},${b});animation-duration:${(1.1 + Math.random() * .9).toFixed(2)}s"></b></i>`;
  }).join('');
  document.body.append(c); setTimeout(() => c.remove(), 8500);
}
const soundOn = () => !!S().profile.prefs?.sound;
const sfx = k => { if (soundOn()) play(k); };

// ---------- welcome -------------------------------------------------------------------------
function vWelcome() {
  app.innerHTML = `<section class="welcome"><div class="inner">
    <div class="halo"><span class="moon">${I.moon}</span>${chickImg('neutral', 'The chick, holding a small knife, watching you')}</div>
    <h1>Hi, mister.</h1>
    <p class="lead">Are you ready to become a proper doctor, or what?</p>
    <p class="muted">The chick is watching you. Let's get to work.</p>
    <button class="btn" data-act="enter">LET'S GO.</button>
    <p class="tiny muted" style="margin-top:12px">No excuses today 🔪</p>
  </div></section>`;
}

// ---------- dashboard ------------------------------------------------------------------------
function vDash() {
  if (E.ensureDaily(S(), bank)) store.touch('profile');
  const d = E.dashboardStats(S(), bank);
  if (!view.msg) {
    let recent = []; try { recent = JSON.parse(localStorage.getItem('bfq:recentLines')) || []; } catch (e) {}
    view.msg = chickMessage({ ...d, recent });
    try { localStorage.setItem('bfq:recentLines', JSON.stringify([view.msg.text, ...recent.filter(t => t !== view.msg.text)].slice(0, 12))); } catch (e) {}
  }
  const m = view.msg;
  const got = ACHIEVEMENTS.filter(a => has(a.key)).length;
  const date = new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  const recent = d.sessions.filter(s => s.status === 'done').slice(0, 5);
  const modeName = s => MODE_NAME[s.mode] || 'Session';
  app.innerHTML = `${topbar('Fellowship Quest', '', `<button class="countdown${d.exam != null && d.exam >= 0 && d.exam <= 30 ? ' soon' : ''}" data-act="exam" aria-label="Exam date">${I.cal}<span>${d.exam == null ? 'Exam date' : d.exam > 1 ? `${d.exam} days` : d.exam === 1 ? 'Tomorrow' : d.exam === 0 ? 'Exam day' : 'Set next exam'}</span></button><span id="sync" class="sync"></span><button class="btn ghost" data-act="go" data-to="bank" aria-label="Question bank">${I.book}</button>`)}
  <div class="dash enter">
    <div class="col">
      <section class="card hero">
        <div class="say"><p class="small muted">${esc(date)}</p><h1>Welcome back, Boris.</h1></div>
        <div class="bubble"><span class="who">The chick says</span>${esc(m.text)}</div>
        <div class="pic"><img src="${art(m.text) || moodArt(m.mood)}" alt="The chick, holding a knife" class="chick sticker" draggable="false"></div>
      </section>
      ${d.active ? `<section class="card resume"><div><b>Unfinished session</b><div class="small muted">${d.unanswered} of ${d.active.items.length} questions still unanswered.</div></div>
        <div class="row"><button class="btn" data-act="resume" data-sid="${d.active.id}">${I.play}Resume</button><button class="btn ghost" data-act="end" data-sid="${d.active.id}">End it</button></div></section>` : ''}
      <section class="actions" aria-label="Main actions">
        <button class="action a1" data-act="go" data-to="setup"><span class="ic">${I.play}</span><span><div class="t">START PRACTISING</div><div class="d">Pick specialties, format and difficulty. Go.</div></span><span></span></button>
        <button class="action a2" data-act="go" data-to="mistakes"><span class="ic">${I.redo}</span><span><div class="t">TEST ME ON MY MISTAKES</div><div class="d">${d.queue ? `${d.queue} on file, ${d.due} due today.` : 'Nothing on file yet. Suspicious.'}</div></span>${d.due ? `<span class="badge">${d.due}</span>` : '<span></span>'}</button>
        <button class="action a3" data-act="go" data-to="daily"><span class="ic">${I.star}</span><span><div class="t">TODAY'S CHALLENGE</div><div class="d">${d.dailyDone ? `Done. Score ${pct(S().profile.daily.score)}. Back tomorrow.` : `${d.dailyN === 10 ? 'Ten' : 'Five'} fresh questions, picked from your weak spots.`}</div></span><span class="badge">${d.dailyDone ? '✓' : d.dailyN}</span></button>
        <button class="action a4" data-act="go" data-to="modes"><span class="ic">${I.bolt}</span><span><div class="t">CHALLENGE MODES</div><div class="d">Sudden death and Beat the clock.${E.sbOf(S().profile).sdBest || E.sbOf(S().profile).clockBest ? ` Bests: ${E.sbOf(S().profile).sdBest} in a row · ${E.sbOf(S().profile).clockBest} in 3 min.` : ''}</div></span><span></span></button>
      </section>
    </div>
    <div class="col">
      <section class="card stack"><h3>Your numbers</h3>
        <div class="stats">
          <div class="stat"><div class="n">${d.streak}</div><div class="l">day streak${d.atRisk ? ' · at risk today' : ''}</div></div>
          <div class="stat"><div class="n">${d.total}</div><div class="l">questions completed</div></div>
          <div class="stat"><div class="n">${pct(d.acc)}</div><div class="l">overall accuracy</div></div>
          <div class="stat"><div class="n">${d.week}</div><div class="l">this week</div></div>
        </div></section>
      <section class="card stack"><h3>Achievements</h3>
        <p class="small muted">${got ? `${got} of ${ACHIEVEMENTS.length} stickers collected.` : 'Not a single sticker yet. The book is empty. The chick is judging.'}</p>
        <div class="bar"><span class="small">Sticker book</span><b class="small">${got} / ${ACHIEVEMENTS.length}</b><div class="track"><div class="fill" style="width:${Math.max(2, Math.round(got / ACHIEVEMENTS.length * 100))}%"></div></div></div>
        <button class="btn soft block" data-act="go" data-to="achievements">Open the achievements book</button></section>
      <section class="card stack"><h3>Weakest specialties</h3>
        ${d.weakList.length ? `<div class="bars">${d.weakList.map(bar).join('')}</div><button class="btn soft block" data-act="drill" data-spec="${d.weakList[0].key}">Drill ${esc(d.weakList[0].name)}</button>` : '<p class="muted small">Answer at least two questions in a specialty and your weak spots show up here. The chick will not be gentle about them.</p>'}
      </section>
      <section class="card stack"><h3>Recent sessions</h3>
        ${recent.length ? `<ul class="list">${recent.map(s => { const sm = E.summarise(s, bank); return `<li><span><b>${modeName(s)}</b><br><span class="small muted">${new Date(s.finishedAt || s.createdAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })} · ${sm.attempted} questions</span></span><button class="btn ghost" data-act="results" data-sid="${s.id}">${scorePill(sm.pct)}</button></li>`; }).join('')}</ul>`
          : `<div class="empty">${sticker('sharpen')}<p class="muted small">No sessions yet. The chick is waiting. The knife is waiting.</p></div>`}
      </section>
    </div>
  </div>
  <p class="footer">Examiner mode (another person quizzing you from their own phone) arrives in phase 2.</p>`;
  if (!view.checked) { view.checked = true; checkAchievements({ open: true }); }
}
const bar = s => `<div class="bar"><span>${esc(s.name)}</span><b>${pct(s.acc)}</b><div class="track"><div class="fill ${s.acc < .6 ? 'low' : ''}" style="width:${Math.max(4, Math.round((s.acc || 0) * 100))}%"></div></div></div>`;
const scorePill = p => `<span class="pill ${p >= .75 ? 'ok' : p >= .5 ? 'mid' : 'bad'}">${pct(p)}</span>`;

// ---------- setup ------------------------------------------------------------------------------
const defaultSetup = () => ({ specs: [], format: 'mixed', diffs: ['intermediate', 'advanced', 'fellowship'], count: 10, timer: 0 });
function getSetup() { if (!view.cfg) view.cfg = { ...defaultSetup(), ...(S().profile.prefs?.setup || {}) }; return view.cfg; }
function vSetup() {
  const c = getSetup();
  const all = !c.specs.length;
  const sel = E.selectPractice(bank, S().stats, { ...c, count: 999 });
  const chip = (act, val, on, label, cls = '') => `<button class="chip ${cls}" data-act="${act}" data-v="${val}" aria-pressed="${on}">${label}</button>`;
  app.innerHTML = `${topbar('Solo practice')}
  <div class="stack enter">
    <section class="card"><fieldset><legend>Specialty</legend><div class="chips">
      ${chip('specAll', '', all, 'All specialties')}
      ${SPECIALTIES.map(([k, n]) => chip('spec', k, c.specs.includes(k), esc(n), 'small')).join('')}</div></fieldset></section>
    <section class="card"><fieldset><legend>Question format</legend><div class="seg">${FORMATS.map(([k, n]) => chip('format', k, c.format === k, n)).join('')}</div>
      ${c.format === 'rapid' ? `<p class="small muted" style="margin-top:8px">Rapid-fire uses a ${RAPID_SECONDS}-second clock per question unless you pick a timer below.</p>` : ''}</fieldset></section>
    <section class="card"><fieldset><legend>Difficulty</legend><div class="seg">${DIFFS.map(([k, n]) => chip('diff', k, c.diffs.includes(k), n)).join('')}</div></fieldset></section>
    <section class="card"><fieldset><legend>Number of questions</legend><div class="seg">${COUNTS.map(n => chip('count', n, c.count === n, n)).join('')}</div></fieldset></section>
    <section class="card"><fieldset><legend>Countdown per question</legend><div class="seg">${TIMERS.map(([v, n]) => chip('timer', v, c.timer === v, n)).join('')}</div></fieldset></section>
  </div>
  <div class="sticky-go"><div class="card"><span class="grow small"><b>${sel.strictCount}</b> questions match${sel.strictCount < c.count ? `, <span class="muted">${sel.available} in these specialties/format at any level</span>` : ''}</span>
    <button class="btn ghost" data-act="surprise">Surprise me</button><button class="btn" data-act="start" ${sel.available ? '' : 'disabled'}>${I.play}Start</button></div></div>`;
}

// ---------- sessions ----------------------------------------------------------------------------
function closeActive(exceptId) {
  for (const s of Object.values(S().sessions)) {
    if (s.status !== 'active' || s.id === exceptId) continue;
    if (s.mode === 'daily') continue; // daily stays resumable all day
    if (!s.items.some(i => i.submitted)) { store.remove('sessions', s.id); continue; }
    if (E.SPEED.includes(s.mode)) s.items = s.items.filter(E.isDone);
    s.status = 'done'; s.finishedAt = Date.now(); store.touch('sessions', s.id);
  }
}
function startSession(mode, ids, opts = {}) {
  if (!ids.length) { toast('Nothing to practise there. Pick something else.'); return; }
  const s = E.newSession(bank, mode, ids, opts);
  closeActive(s.id);
  S().sessions[s.id] = s; store.touch('sessions', s.id);
  S().profile.currentSid = s.id; store.touch('profile');
  if (opts.note) toast(opts.note);
  go('quiz', { sid: s.id });
}
function startPractice(cfg) {
  const sel = E.selectPractice(bank, S().stats, cfg);
  const timer = cfg.timer || (cfg.format === 'rapid' ? RAPID_SECONDS : 0);
  S().profile.prefs = { ...(S().profile.prefs || {}), setup: cfg };
  startSession('practice', sel.ids, { timer, note: sel.note, title: 'Solo practice' });
}

// ---------- quiz --------------------------------------------------------------------------------
const sess = () => S().sessions[view.sid];
const qLines = new Map(); // chick lines picked per question, so they don't change on every re-render
function vQuiz() {
  const s = sess();
  if (!s) return go('dash');
  s.cursor = Math.min(Math.max(0, s.cursor || 0), s.items.length - 1);
  const it = s.items[s.cursor], q = bank.get(it.qid);
  const n = s.items.length, done = s.items.filter(E.isDone).length;
  const st = S().stats[it.qid];
  const title = MODE_NAME[s.mode] || 'Practice';
  if (s.mode === 'clock' && s.status === 'active' && s.endsAt && Date.now() >= s.endsAt) return finish();
  const showTimer = (s.timer > 0 && !it.submitted || s.mode === 'clock') && s.status === 'active';
  if (showTimer && !it.deadline && s.mode !== 'clock') { it.deadline = Date.now() + s.timer * 1000; store.touch('sessions', s.id); }
  const right = `${showTimer ? '<span id="timer" class="timer" aria-live="off"></span>' : ''}<button class="bm snd" data-act="sound" aria-pressed="${soundOn()}" aria-label="Sound effects">${I.sound(soundOn())}</button><button class="bm" data-act="bookmark" aria-pressed="${!!st?.bookmarked}" aria-label="Bookmark for revision">${I.mark(st?.bookmarked)}<span class="small">${st?.bookmarked ? 'Saved' : 'Save'}</span></button>`;
  const dot = (i, k) => { const cls = k === s.cursor ? 'cur ' : ''; const r = i.result ? { correct: 'ok', wrong: 'bad', partial: 'mid' }[i.result] : i.submitted ? 'pend' : ''; return `<button class="dot ${cls}${r}" data-act="jump" data-i="${k}" aria-label="Question ${k + 1}">${k + 1}</button>`; };
  if (!q) { app.innerHTML = `${topbar(title, 'dash')}<div class="card empty">${sticker('cat-halo')}<p>This question no longer exists in the bank.</p><button class="btn" data-act="next">Skip</button></div>`; return; }
  const key = s.id + ':' + s.cursor, said = qLines.get(key) || qLines.set(key, { rem: pick(Q.remember), paeds: pick(Q.paeds) }).get(key);
  const remember = !it.submitted && st && (st.wrong + st.partial) > 0 ? `<div class="remember"><img src="${art(said.rem) || 'img/react-devil-paper.webp'}" alt="">${esc(said.rem)} <span class="muted">(${st.wrong + st.partial} miss${st.wrong + st.partial > 1 ? 'es' : ''} on record)</span></div>` : '';
  const paeds = q.specialty === 'paeds' && !it.submitted ? `<div class="remember paeds"><img src="${art(said.paeds) || 'img/react-toddler.webp'}" alt="">${esc(said.paeds)}</div>` : '';
  app.innerHTML = `${topbar(title, '', right)}
  <div class="qhead"><button class="btn ghost" data-act="exit" aria-label="Exit to dashboard">${I.back}<span class="small">Exit</span></button>${speed(s) ? `<b class="grow">${s.mode === 'sudden' ? `Streak: ${s.items.filter(i => i.result === 'correct').length}` : `${s.items.filter(i => i.result === 'correct').length} correct`}</b><span class="small muted">Best: ${E.sbOf(S().profile)[s.mode === 'sudden' ? 'sdBest' : 'clockBest']}</span></div>`
    : `<b class="grow">Question ${s.cursor + 1} of ${n}</b><span class="small muted">${done}/${n} answered</span></div>
  <div class="progress" aria-hidden="true"><div style="width:${Math.round(done / n * 100)}%"></div></div>
  <div class="dots">${s.items.map(dot).join('')}</div>`}
  <article class="card stack" style="margin-top:12px">
    ${remember}
    <div class="meta"><span class="pill">${esc(SPEC[q.specialty] || q.specialty)}</span><span class="pill">${esc(q.topic)}</span><span class="pill">${esc(DIFF[q.difficulty] || q.difficulty)}</span><span class="pill">${q.type === 'scq' ? 'SCQ' : 'SAQ' + (q.maxMarks ? ' · ' + q.maxMarks + ' marks' : '')}</span></div>
    ${paeds}
    <div class="stem">${esc(q.stem)}</div>
    ${q.type === 'scq' ? scqBlock(q, it) : saqBlock(q, it)}
  </article>
  ${it.submitted && (q.type === 'scq' || it.confirmed) ? feedback(q, it, s) : ''}
  <div class="navrow">
    ${speed(s) ? '' : `<button class="btn soft" data-act="prev" ${s.cursor === 0 ? 'disabled' : ''}>Previous</button>`}
    ${s.mode === 'clock' && s.status === 'active' ? '' : primaryBtn(s, it, q)}
  </div>`;
  if (showTimer) startTicker();
  else if (s.status === 'active') startTicker(true);
}
function primaryBtn(s, it, q) {
  if (!it.submitted) {
    if (q.type === 'scq') return `<button class="btn" data-act="submit" ${it.choice == null ? 'disabled' : ''}>Submit</button>`;
    return `<button class="btn" data-act="submit" id="saqSubmit" ${(it.text || '').trim() ? '' : 'disabled'}>Submit answer</button>`;
  }
  if (q.type === 'saq' && !it.confirmed) return `<button class="btn" data-act="confirm">Confirm my marks</button>`;
  if (s.mode === 'sudden' && s.status === 'active') return it.result === 'correct' ? `<button class="btn" data-act="next">Next</button>` : `<button class="btn rose" data-act="finish">See results</button>`;
  const last = s.cursor === s.items.length - 1;
  if (s.status !== 'active') return last ? `<button class="btn" data-act="results" data-sid="${s.id}">Back to results</button>` : `<button class="btn" data-act="next">Next</button>`;
  if (last || s.items.every(E.isDone)) return s.items.every(E.isDone) ? `<button class="btn rose" data-act="finish">See results</button>` : `<button class="btn" data-act="next">Next unanswered</button>`;
  return `<button class="btn" data-act="next">Next</button>`;
}
function scqBlock(q, it) {
  const order = it.order || q.options.map((_, i) => i);
  return `<div class="opts" role="radiogroup" aria-label="Answer options">${order.map((oi, k) => {
    let cls = '', why = '';
    if (it.submitted) {
      if (oi === q.answer) cls = 'ok'; else if (oi === it.choice) cls = 'bad';
      why = q.whyWrong?.[oi] ? `<div class="why">${esc(q.whyWrong[oi])}</div>` : (oi === q.answer ? '<div class="why"><b>Correct answer.</b></div>' : '');
    }
    return `<button class="opt ${cls}" role="radio" aria-checked="${it.choice === oi}" data-act="choose" data-o="${oi}" ${it.submitted ? 'disabled' : ''}><span class="k">${LETTERS[k]}</span><span>${esc(q.options[oi])}</span>${why}</button>`;
  }).join('')}</div>${it.submitted || sess()?.mode === 'clock' ? '' : `<div class="conf" role="group" aria-label="How sure are you?"><span class="small muted">How sure are you?</span>${[['guess', 'Guess'], ['think', 'Think so'], ['certain', 'Certain']].map(([v, l]) => `<button class="chip small" data-act="conf" data-v="${v}" aria-pressed="${it.conf === v}">${l}</button>`).join('')}</div>`}`;
}
function saqBlock(q, it) {
  if (!it.submitted) return `<label class="vh" for="saq">Your answer</label><textarea id="saq" placeholder="Write your answer as you would in the exam. Bullet points are fine.">${esc(it.text)}</textarea>
    <p class="tiny muted">The marking guide stays hidden until you submit. Then you mark yourself against it, HONESTLY. The chick will know 🔪.</p><img class="eye" src="img/react-third-eye.webp" alt="">`;
  const ticks = it.ticks || q.marking.map(() => false);
  const sc = E.saqScore(q, ticks);
  return `<div class="sect"><h4>YOUR ANSWER</h4><div class="yours">${esc(it.text || '(blank)')}</div></div>
  <div class="sect"><h4>MARKING GUIDE · ${it.confirmed ? 'FINAL MARK' : 'TICK EACH POINT YOU COVERED'}</h4>
    ${q.marking.map((m, i) => `<label class="mark ${ticks[i] ? 'on' : ''}"><input type="checkbox" data-act="tick" data-i="${i}" ${ticks[i] ? 'checked' : ''} ${it.confirmed ? 'disabled' : ''}><span>${esc(m.point)}</span><span class="mk">${m.marks} mark${m.marks > 1 ? 's' : ''}</span></label>`).join('')}
    <p style="margin-top:10px"><b id="saqScore">${sc.got} / ${sc.max}</b> <span class="muted small">${it.confirmed ? '' : 'Points pre-ticked where your answer used the key terms. Check every one; untick anything you only hinted at.'}</span></p></div>`;
}
function feedback(q, it, s) {
  const r = it.result, cls = { correct: 'ok', wrong: 'bad', partial: 'mid' }[r];
  const prevBad = it.prev && it.prev.wrong > 0;
  const kind = r === 'correct' ? (prevBad ? 'improved' : 'correct') : r === 'partial' ? 'partial' : (prevBad ? 'rewrong' : 'wrong');
  if (!it.quip) { const f = feedbackPick(kind, Q[kind], q); it.quip = f.line; it.react = f.react; }
  if (!/toddler|laptop-nap|xmas-/.test(it.react || '')) it.react = reaction(kind, it.quip);
  const line = it.quip;
  const head = { correct: 'Correct', wrong: it.choice == null && q.type === 'scq' ? 'No answer (time ran out)' : 'Incorrect', partial: 'Partially correct' }[r];
  const ans = q.type === 'scq' ? `<p><b>Correct answer:</b> ${LETTERS[(it.order || []).indexOf(q.answer)] || ''}. ${esc(q.options[q.answer])}</p>` : `<p><b>Score:</b> ${Math.round(it.score * q.maxMarks * 10) / 10} / ${q.maxMarks} (${pct(it.score)})</p>`;
  const src = q.source === 'past-exam-verified' ? 'Verified past examination question' : q.source === 'imported' ? 'Imported question' : 'Original practice question';
  if (s.mode === 'clock' && s.status === 'active') return `<section style="margin-top:14px" id="fb"><div class="verdict ${cls}" role="status"><img src="${esc(it.react)}" alt=""><div><h3>${head}</h3><p>${esc(line)}</p></div></div></section>`;
  const rep = S().stats[q.id]?.report;
  return `<section class="stack" style="margin-top:14px" id="fb">
    <div class="verdict ${cls}" role="status"><img src="${esc(it.react)}" alt=""><div><h3>${head}</h3><p>${esc(line)}</p></div></div>
    <div class="card stack">
      ${ans}
      <div class="sect"><h4>EXPLANATION</h4><p>${esc(q.explanation)}</p></div>
      ${q.type === 'scq' ? `<div class="sect"><h4>WHY THE OTHERS ARE WRONG</h4><ul>${(it.order || []).filter(oi => oi !== q.answer).map(oi => `<li><b>${LETTERS[it.order.indexOf(oi)]}.</b> ${esc(q.whyWrong?.[oi] || '')}</li>`).join('')}</ul></div>` : ''}
      ${q.pearls?.length ? `<div class="sect"><h4>CLINICAL PEARLS</h4><ul>${q.pearls.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}
      ${q.references?.length ? `<div class="sect"><h4>REFERENCES</h4><ul class="small">${q.references.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}
      <p class="prov">${src}. ${q.source === 'original' ? 'Written for this app and referenced to the guidelines listed; not an ACEM or Rosen\'s question. Not yet peer-reviewed by a FACEM. ' : ''}${q.verified ? 'Content checked ' + esc(new Date(q.verified).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })) + '. ' : ''}Always verify doses against current local guidelines.</p>
      ${rep ? `<p class="small reported"><b>Your report:</b> ${esc(rep.text)}</p>` : ''}
      <button class="btn ghost small" style="align-self:flex-start" data-act="report">${rep ? 'Edit your report' : 'Report a problem with this question'}</button>
    </div></section>`;
}

function submit() {
  const s = sess(), it = s.items[s.cursor], q = bank.get(it.qid);
  if (it.submitted) return;
  if (q.type === 'scq') {
    it.submitted = true;
    it.result = it.choice === q.answer ? 'correct' : 'wrong'; it.score = it.result === 'correct' ? 1 : 0;
    E.recordResult(S(), q, it, s.mode);
    afterRecord(s, q);
  } else {
    const ta = $('#saq'); if (ta) it.text = ta.value;
    it.submitted = true; it.ticks = E.autoTicks(q, it.text);
    store.touch('sessions', s.id); render();
  }
}
function confirmMarks() {
  const s = sess(), it = s.items[s.cursor], q = bank.get(it.qid);
  const sc = E.saqScore(q, it.ticks);
  it.confirmed = true; it.score = sc.frac; it.result = E.classify(sc.frac);
  E.recordResult(S(), q, it, s.mode);
  afterRecord(s, q);
}
function afterRecord(s, q) {
  const it = s.items[s.cursor], p = S().profile, sb = E.sbOf(p);
  if (it.result === 'correct') { sb.run++; sb.best = Math.max(sb.best, sb.run); if (it.prev && it.prev.wrong > 0) sb.improved++; }
  else sb.run = 0;
  if (it.conf === 'certain' && it.result === 'wrong') sb.overconf++;
  p.sb = sb;
  sfx(it.result);
  store.touch('stats', q.id); store.touch('sessions', s.id); store.touch('profile');
  render();
  const fb = $('#fb'); if (fb) fb.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  if (s.mode === 'clock') setTimeout(() => { const x = sess(); if (x === s && view.name === 'quiz' && x.status === 'active') next(); }, 650);
  checkMilestones();
  checkAchievements({ ses: { wrong: s.items.filter(i => i.result === 'wrong').length } });
}
function checkMilestones() {
  const d = E.dashboardStats(S(), bank), p = S().profile;
  const hit = MILESTONES.find(m => !(p.milestones || []).includes(m.key) && m.test(d));
  if (!hit) return;
  p.milestones = [...(p.milestones || []), hit.key]; store.touch('profile');
  celebrate(`${sticker(pick(xmasWeek() ? ['xmas-party', 'xmas-trophy'] : ['book-party', 'party-cat', 'slow-clap']))}<h2>${esc(hit.title)}</h2><p>${esc(hit.text)}</p><button class="btn" data-m="ok">Back to work</button>`);
}

// ---------- achievements --------------------------------------------------------------------------
// Unlocked keys live in profile.milestones as 'a:<key>', so they merge across devices like milestones do.
const has = k => (S().profile.milestones || []).includes('a:' + k);
// Per-specialty answered/correct counts for one session (festive stickers look at these).
const sessionSpecs = s => { const o = {}; for (const it of s.items) { const q = bank.get(it.qid); if (!q || !it.result) continue; const x = o[q.specialty] ||= { n: 0, correct: 0 }; x.n++; if (it.result === 'correct') x.correct++; } return o; };
const achImg = (a, cls = '') => a.art === false ? `<div class="ach-none ${cls}" aria-hidden="true">✦</div>` : `<img src="img/ach-${a.key}.webp" alt="" class="${cls}" draggable="false">`;
// Popups (milestones and new stickers) wait their turn, so two never stack on top of each other.
const queue = [];
function celebrate(html) { queue.push(html); if (queue.length === 1) showNext(); }
function showNext() {
  if (!queue.length) return;
  confetti();
  modal(queue[0], v => { if (v === 'book') { queue.length = 0; go('achievements'); } }, () => { queue.shift(); setTimeout(showNext, 250); });
}
function checkAchievements(extra = {}) {
  const p = S().profile, c = E.achievementContext(S(), bank, extra);
  const fresh = ACHIEVEMENTS.filter(a => !has(a.key) && a.test(c));
  if (!fresh.length) return;
  p.milestones = [...(p.milestones || []), ...fresh.map(a => 'a:' + a.key)];
  p.achAt = { ...(p.achAt || {}) }; for (const a of fresh) p.achAt[a.key] = Date.now();
  store.touch('profile');
  const buttons = '<div class="row"><button class="btn soft grow" data-m="ok">Back to work</button><button class="btn grow" data-m="book">See the book</button></div>';
  if (fresh.length > 3) return celebrate(`<p class="tiny muted" style="letter-spacing:.08em">NEW STICKERS UNLOCKED</p><h2>${fresh.length} at once</h2><p>You've been busy, mister. The chick has been keeping score.</p><div class="ach-few">${fresh.map(a => achImg(a)).join('')}</div>${buttons}`);
  for (const a of fresh) celebrate(`<p class="tiny muted" style="letter-spacing:.08em">NEW STICKER UNLOCKED</p>${achImg(a, 'ach-big')}<h2>${esc(a.name)}</h2><p>${esc(a.line)}</p>${buttons}`);
}
// Seasonal groups move to the top of the book while they can be unlocked: New Year (31 Dec to 31 Jan) above Festive.
function achOrder() {
  const d = new Date(), ny = (d.getMonth() === 11 && d.getDate() === 31) || d.getMonth() === 0;
  const rank = g => g === 'newyear' && ny ? 0 : g === 'festive' && E.festive() ? 1 : 2;
  return [...ACH_GROUPS].sort((a, b) => rank(a[0]) - rank(b[0]));
}
function vAch() {
  const c = E.achievementContext(S(), bank), at = S().profile.achAt || {};
  const got = ACHIEVEMENTS.filter(a => has(a.key)).length;
  const tile = a => {
    const on = has(a.key), secret = a.group === 'secret' && !on;
    const pr = !on && a.prog ? a.prog(c) : null;
    const when = at[a.key] ? 'Unlocked ' + new Date(at[a.key]).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unlocked';
    return `<button class="ach ${on ? 'on' : 'off'}" data-act="ach" data-k="${a.key}" aria-label="${secret ? 'Secret sticker, locked' : esc(a.name) + (on ? ', unlocked' : ', locked')}">
      <b>${secret ? '???' : esc(a.name)}</b>
      ${secret ? '<div class="ach-none" aria-hidden="true">?</div>' : achImg(a)}
      <span class="ach-foot"><span class="tiny muted">${secret ? 'Secret. The chick isn\'t telling.' : esc(a.how)}</span>
      ${pr ? `<span class="ach-prog" aria-hidden="true"><i style="width:${Math.round(pr[0] / pr[1] * 100)}%"></i></span><span class="tiny muted">${pr[0]} / ${pr[1]}</span>` : ''}${on ? `<span class="tiny ach-when">${when}</span>` : ''}</span>
    </button>`;
  };
  app.innerHTML = `${topbar('Achievements book')}
  <div class="stack enter">
    <section class="card"><h2>${got} of ${ACHIEVEMENTS.length} stickers</h2><p class="muted small">${got === ACHIEVEMENTS.length ? 'Every single one. The chick has nothing left to give you. Go pass the exam.' : got ? 'Keep going, mister. The empty spaces are watching you.' : 'Empty. Completely empty. Answer some questions and this fills up.'}</p></section>
    ${achOrder().map(([g, name]) => { const list = ACHIEVEMENTS.filter(a => a.group === g); return `<section class="card stack"><h3>${name} <span class="small muted" style="font-family:var(--sans)">${list.filter(a => has(a.key)).length} / ${list.length}</span></h3><div class="achs">${list.map(tile).join('')}</div></section>`; }).join('')}
  </div>`;
}
function finish() {
  const s = sess();
  if (!s || s.status !== 'active') return;
  s.status = 'done'; s.finishedAt = Date.now();
  const p = S().profile;
  let best = null;
  if (speed(s)) {
    s.items = s.items.filter(E.isDone); s.cursor = 0;
    const n = s.items.filter(i => i.result === 'correct').length, k = s.mode === 'sudden' ? 'sdBest' : 'clockBest', sb = E.sbOf(p);
    best = { n, prev: sb[k], record: n > sb[k] };
    if (n > sb[k]) { sb[k] = n; p.sb = sb; }
  }
  store.touch('sessions', s.id);
  if (p.currentSid === s.id) p.currentSid = null;
  if (s.mode === 'daily' && p.daily && p.daily.sid === s.id) { p.daily.done = true; p.daily.score = E.summarise(s, bank).pct; }
  store.touch('profile');
  go('results', { sid: s.id, fresh: true, best });
}
function moveTo(i) { const s = sess(); s.cursor = i; store.touch('sessions', s.id); render(); scrollTo(0, 0); }
function next() {
  const s = sess();
  if (s.cursor < s.items.length - 1) return moveTo(s.cursor + 1);
  if (speed(s)) return finish(); // ran out of questions
  const k = s.items.findIndex(i => !E.isDone(i));
  if (k >= 0) return moveTo(k);
}

// Timer + time-on-task. One ticker at a time.
function startTicker(timeOnly = false) {
  stopTicker(); lastTick = Date.now();
  ticker = setInterval(() => {
    const s = sess(); if (!s || view.name !== 'quiz') return stopTicker();
    const now = Date.now();
    if (!document.hidden) s.activeMs = (s.activeMs || 0) + (now - lastTick);
    lastTick = now;
    if (timeOnly) return;
    const it = s.items[s.cursor], el = $('#timer');
    if (s.mode === 'clock' && s.endsAt) {
      const left = Math.max(0, Math.ceil((s.endsAt - now) / 1000));
      if (el) { el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; el.classList.toggle('low', left <= 15); }
      if (left <= 0) { stopTicker(); toast('Time\'s up. The chick does not negotiate.'); finish(); }
      return;
    }
    if (!it.deadline || it.submitted) return;
    const left = Math.max(0, Math.ceil((it.deadline - now) / 1000));
    if (el) { el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; el.classList.toggle('low', left <= 10); }
    if (left <= 0) { stopTicker(); toast('Time\'s up. The chick does not negotiate.'); submit(); }
  }, 250);
}
function stopTicker() { if (ticker) { clearInterval(ticker); ticker = null; const s = sess(); if (s && view.name === 'quiz') store.saveLocal(); } }

// ---------- results ------------------------------------------------------------------------------
function vResults() {
  const s = S().sessions[view.sid]; if (!s) return go('dash');
  const sm = E.summarise(s, bank), d = E.dashboardStats(S(), bank);
  const line = s.mode === 'daily' ? pick(forDaily(Q.daily, s.items.length)) : sm.pct >= .75 ? pick(Q.resHigh) : sm.pct >= .5 ? pick(Q.resMid) : pick(Q.resLow);
  if (!view.line && view.best && s.mode === 'sudden') view.line = view.best.record && view.best.n ? `New record: ${view.best.n} in a row. The chick is shaken. Pleasantly.` : !view.best.n ? 'First question. FIRST. Mister.' : `${view.best.n} in a row, then death. Your best is ${view.best.prev}. Again?`;
  if (!view.line && view.best && s.mode === 'clock') view.line = view.best.record && view.best.n ? `${view.best.n} correct in three minutes. New record. Fast AND right. Who knew.` : !view.best.n ? 'Three minutes. Zero correct. The clock won, mister.' : `${view.best.n} correct in three minutes. Your best is ${view.best.prev}. The clock is laughing.`;
  if (!view.line) view.line = line;
  const perfectRun = sm.total > 0 && sm.correct === sm.total;
  if (!view.sticker && xmasWeek() && !speed(s) && (Q.resHigh.includes(view.line) || Q.resMid.includes(view.line) || Q.resLow.includes(view.line))) view.sticker = xmasResult(sm.pct);
  if (!view.sticker) view.sticker = (art(view.line) || '').replace(/^img\/react-|\.webp$/g, '') || (perfectRun ? 'book-party' : pick(sm.pct >= .75 ? ['halo-tick', 'party-cat', 'heart', 'angel'] : sm.pct >= .5 ? ['tired-tea', 'fire-flower', 'cat-halo', 'book-nap'] : ['fire-sulk', 'rage-aura', 'devil-fail']));
  const perfect = sm.total > 0 && sm.correct === sm.total;
  const fin = view.fresh ? { hour: new Date(s.finishedAt || Date.now()).getHours(), total: sm.total, correct: sm.correct, mode: s.mode, spec: sessionSpecs(s),
    firstOfYear: !speed(s) && !Object.values(S().sessions).some(x => x.id !== s.id && x.status === 'done' && x.finishedAt && new Date(x.finishedAt).getFullYear() === new Date().getFullYear()) } : null;
  if (view.fresh) { if (perfect || view.best?.record && view.best.n) { petals(); sfx('perfect'); } view.fresh = false; }
  const mins = Math.round((s.activeMs || 0) / 1000);
  const time = mins >= 60 ? `${Math.floor(mins / 60)} min ${mins % 60} s` : `${mins} s`;
  const R = 62, C = 2 * Math.PI * R;
  const title = MODE_NAME[s.mode] || 'Session';
  const compare = sm.compared ? `<section class="card stack"><h3>Compared with your history</h3>
     <div class="compare"><span>Before<br><span class="big">${pct(sm.before)}</span></span><span aria-hidden="true">→</span><span>Today<br><span class="big">${pct(sm.after)}</span></span>
     <span class="grow small">${sm.after > sm.before ? esc(pick(Q.improved)) : sm.after === sm.before ? `<img class="inline-sticker" src="img/react-two-papers.webp" alt="">No change. Consistency is not always a compliment.` : esc(pick(Q.rewrong))}</span></div>
     <p class="small muted">On the ${sm.compared} question${sm.compared > 1 ? 's' : ''} you had answered before, comparing your average score then with today.</p></section>` : '';
  app.innerHTML = `${topbar(title + ' · results')}
  <div class="stack enter">
    <section class="card ringwrap">
      <svg class="ring" viewBox="0 0 150 150" role="img" aria-label="Score ${pct(sm.pct)}"><circle cx="75" cy="75" r="${R}" fill="none" stroke="#F3E6EF" stroke-width="14"/>
        <circle cx="75" cy="75" r="${R}" fill="none" stroke="url(#g)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(C * sm.pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 75 75)"/>
        <defs><linearGradient id="g"><stop offset="0" stop-color="#E8A8C4"/><stop offset="1" stop-color="#987A9B"/></linearGradient></defs>
        <text x="75" y="84" text-anchor="middle" font-size="36">${pct(sm.pct)}</text></svg>
      <div class="stack"><div class="row">${sticker(view.sticker)}<p class="grow" style="font-family:var(--serif);font-size:24px;color:var(--plum);line-height:1.2">${esc(view.line)}</p></div>
        <p class="small muted">${sm.attempted} of ${sm.total} attempted${sm.skipped ? ` (${sm.skipped} left unanswered)` : ''} · time on task ${time}</p></div>
    </section>
    <section class="tiles"><div class="tile ok"><div class="n">${sm.correct}</div><div class="l">correct</div></div><div class="tile mid"><div class="n">${sm.partial}</div><div class="l">partial</div></div><div class="tile bad"><div class="n">${sm.wrong}</div><div class="l">incorrect</div></div></section>
    ${compare}
    <section class="card stack"><h3>Performance by topic</h3><div class="bars">${sm.specs.map(bar).join('') || '<p class="muted small">Nothing answered.</p>'}</div>
      ${sm.weak.length ? `<p class="small"><b>Weak areas:</b> ${sm.weak.map(w => esc(w.name)).join(', ')}.</p>` : ''}</section>
    <section class="card stack"><h3>What to do next</h3><ul>${E.recommendations(sm, d).map(r => `<li>${esc(r)}</li>`).join('')}</ul></section>
    <section class="card stack"><h3>Question by question</h3>
      ${s.items.map((it, k) => { const q = bank.get(it.qid); if (!q) return ''; const p = it.result ? `<span class="pill ${{ correct: 'ok', wrong: 'bad', partial: 'mid' }[it.result]}">${RLABEL[it.result]}</span>` : '<span class="pill">unanswered</span>'; return `<div class="qrow"><span>${k + 1}. ${esc(q.topic)} <span class="muted small">· ${esc(SPEC[q.specialty])}</span></span><span class="row">${p}<button class="btn ghost small" data-act="review" data-i="${k}">Review</button></span></div>`; }).join('')}
    </section>
    <div class="btnrow">${speed(s) ? `<button class="btn rose" data-act="${s.mode === 'sudden' ? 'startSudden' : 'startClock'}">${I.bolt}Play again</button>` : ''}${sm.wrongIds.length ? `<button class="btn rose" data-act="repeat">${I.redo}Repeat incorrect (${sm.wrongIds.length})</button>` : ''}<button class="btn soft" data-act="go" data-to="dash">Back to dashboard</button></div>
  </div>`;
  if (fin) checkAchievements({ fin });
}

// ---------- mistakes ---------------------------------------------------------------------------------
function vMistakes() {
  const q = E.mistakeQueue(bank, S().stats), due = q.filter(x => x.due), bm = q.filter(x => x.s.bookmarked);
  const n = view.n || 10;
  if (!q.length) {
    app.innerHTML = `${topbar('Test me on my mistakes')}<div class="card empty enter">${sticker('detective')}<h2>No mistakes on file.</h2><p class="muted">${esc(pick(Q.mistakesEmpty))}</p><button class="btn" data-act="go" data-to="setup">Start practising</button></div>`;
    return;
  }
  const rows = q.slice(0, 8).map(x => { const qq = bank.get(x.id); return `<li><span>${esc(qq.topic)}<br><span class="small muted">${esc(SPEC[qq.specialty])} · wrong ${x.s.wrong}×${x.s.partial ? `, partial ${x.s.partial}×` : ''}${x.s.bookmarked ? ' · bookmarked' : ''}</span></span><span class="pill ${x.due ? 'bad' : ''}">${x.due ? (x.overdue > 0 ? `${x.overdue}d overdue` : 'due today') : `in ${-x.overdue}d`}</span></li>`; }).join('');
  app.innerHTML = `${topbar('Test me on my mistakes')}
  <div class="stack enter">
    <section class="card hero"><div class="say"><h2>Your personal hall of shame.</h2>
      <div class="bubble"><span class="who">The chick says</span>${esc(view.mline ||= due.length ? pick(Q.mistakesDue(due.length)) : pick(Q.mistakesNone))}</div></div><div>${sticker(due.length ? 'shame-wall' : 'checklist')}</div></section>
    <section class="stats"><div class="stat"><div class="n">${due.length}</div><div class="l">due now</div></div><div class="stat"><div class="n">${q.length}</div><div class="l">in revision queue</div></div><div class="stat"><div class="n">${bm.length}</div><div class="l">bookmarked</div></div><div class="stat"><div class="n">${Object.values(S().stats).filter(s => (s.wrong + s.partial) > 0 && s.box >= E.INTERVALS.length).length}</div><div class="l">mastered</div></div></section>
    <section class="card stack"><h3>How many?</h3><div class="seg">${[5, 10, 15, 20].map(v => `<button class="chip" data-act="mn" data-v="${v}" aria-pressed="${n === v}">${v}</button>`).join('')}</div>
      <button class="btn block" data-act="startMistakes">${I.redo}Start revision</button>
      <p class="small muted">Most-missed and overdue questions come first. Get one right and it comes back in 3, then 7, then 14 days; get it wrong and it's back tomorrow.</p></section>
    <section class="card stack"><h3>Top of the queue</h3><ul class="list">${rows}</ul></section>
  </div>`;
}
function startMistakes() {
  const n = view.n || 10, q = E.mistakeQueue(bank, S().stats);
  const ids = q.slice(0, n).map(x => x.id);
  startSession('mistakes', E.shuffle(ids), { title: 'Mistakes revision' });
}

// ---------- daily -------------------------------------------------------------------------------------
function vDaily() {
  if (E.ensureDaily(S(), bank)) store.touch('profile');
  const d = S().profile.daily, s = d.sid ? S().sessions[d.sid] : null;
  const answered = s ? s.items.filter(E.isDone).length : 0;
  const N = d.ids.length;
  const dline = view.dline ||= d.done ? `${pick(forDaily(Q.dailyDone, N))} Score: ${pct(d.score)}.` : answered ? `You're ${answered}/${N} in. Finish what you started, mister.` : pick(N === 10 ? Q.dailyStart10 : Q.dailyStart);
  const dimg = d.done ? (/bubble tea/.test(dline) ? 'boba-rage' : 'cat-hug') : answered ? 'watch' : /pole/.test(dline) ? 'pole' : 'cards';
  const nextMidnight = new Date(); nextMidnight.setHours(24, 0, 0, 0);
  const hrs = Math.ceil((nextMidnight - Date.now()) / 36e5);
  const list = d.ids.map((id, k) => { const q = bank.get(id); const it = s?.items[k]; const r = it?.result; return `<li><span>${k + 1}. ${esc(SPEC[q?.specialty] || '')}<br><span class="small muted">${q?.type === 'saq' ? 'Short answer' : 'Single correct answer'} · ${esc(DIFF[q?.difficulty] || '')}</span></span>${r ? `<span class="pill ${{ correct: 'ok', wrong: 'bad', partial: 'mid' }[r]}">${RLABEL[r]}</span>` : '<span class="pill">to do</span>'}</li>`; }).join('');
  app.innerHTML = `${topbar('Today\'s challenge')}
  <div class="stack enter">
    <section class="card hero"><div class="say"><p class="small muted">${new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h2>${N === 10 ? 'Ten' : 'Five'} questions. No excuses.</h2>
      <div class="bubble"><span class="who">The chick says</span>${esc(dline)}</div></div>
      <div>${sticker(dimg)}</div></section>
    <section class="card stack"><div class="row"><h3 class="grow">Progress</h3><b>${d.done ? N : answered}/${N}</b></div>
      <div class="progress"><div style="width:${Math.round((d.done ? N : answered) / N * 100)}%"></div></div><ul class="list">${list}</ul>
      ${d.done ? `<p class="small muted">A new challenge appears in about ${hrs} hour${hrs > 1 ? 's' : ''} (local midnight).</p><button class="btn soft block" data-act="results" data-sid="${d.sid}">Review today's answers</button>`
        : `<button class="btn block" data-act="startDaily">${I.star}${answered ? 'Continue' : 'Start the challenge'}</button>`}</section>
  </div>`;
}
function startDaily() {
  const p = S().profile, d = p.daily;
  if (d.sid && S().sessions[d.sid]) return go('quiz', { sid: d.sid });
  const s = E.newSession(bank, 'daily', d.ids, { id: 'd' + d.date, seed: E.hash('order:' + d.date), title: 'Today\'s challenge' });
  if (S().sessions[s.id]) { d.sid = s.id; store.touch('profile'); return go('quiz', { sid: s.id }); }
  S().sessions[s.id] = s; store.touch('sessions', s.id);
  d.sid = s.id; store.touch('profile');
  go('quiz', { sid: s.id });
}

// ---------- challenge modes ---------------------------------------------------------------------------
function vModes() {
  const sb = E.sbOf(S().profile), scq = bank.list.filter(q => q.type === 'scq').length;
  const card = (key, title, line, rules, best, act) => `<section class="card mode">
      <img src="img/react-${key}.webp" alt="" class="mode-img" draggable="false">
      <div class="mode-head"><h2>${title}</h2><span class="pill">Best: ${best}</span></div>
      <div class="bubble"><span class="who">The chick says</span>${esc(line)}</div>
      <p class="small muted">${rules}</p>
      <button class="btn block" data-act="${act}">${I.bolt}Start</button>
    </section>`;
  app.innerHTML = `${topbar('Challenge modes')}
  <div class="modes enter">
    ${card('boxing', 'Sudden death', 'One wrong answer and it\'s over. Like a real resus, but with less paperwork.', `Every specialty. Your score is your streak.`, `${sb.sdBest} in a row`, 'startSudden')}
    ${card('alarm', 'Beat the clock', 'Three minutes. As many right answers as you can. Tap an answer and it\'s locked in. No dawdling, mister.', `Wrong answers only cost time. Explanations wait in the results.`, `${sb.clockBest} in 3 min`, 'startClock')}
  </div>
  <p class="small muted modes-note">Both modes count towards your stats, mistakes queue and achievements. ${scq} single-answer questions in the bank.</p>`;
}
function startSpeed(mode) {
  const ids = E.selectPractice(bank, S().stats, { ...defaultSetup(), format: 'scq', count: 250 }).ids;
  startSession(mode, ids, { title: MODE_NAME[mode] });
  const s = sess();
  if (s && mode === 'clock') { s.endsAt = Date.now() + E.CLOCK_MS; store.touch('sessions', s.id); render(); }
}

// ---------- question bank / settings --------------------------------------------------------------------
function vBank() {
  const counts = SPECIALTIES.map(([k, n]) => [n, bank.list.filter(q => q.specialty === k).length]);
  const custom = Object.values(S().custom);
  const bms = Object.entries(S().stats).filter(([id, s]) => s.bookmarked && bank.get(id));
  const reps = Object.entries(S().stats).filter(([id, s]) => s.report && bank.get(id)).sort((a, b) => b[1].report.at - a[1].report.at);
  const st = { local: 'Progress is saved on this device only. Add the app to your home screen so the browser keeps it, and copy a backup now and then.', readonly: 'You can view this app but your account can\'t save to it, so progress stays in this browser. Ask the owner to give you Contributor access.', offline: 'Can\'t reach your account right now; progress is saved in this browser and syncs when the connection returns.' }[store.status] || 'Progress is saved to your Claude account and syncs across your devices.';
  app.innerHTML = `${topbar('Question bank & data')}
  <div class="stack enter">
    <section class="card stack"><h3>${bank.list.length} questions</h3>
      <p class="small">${builtIn.length} original practice questions written for this app (SCQ and SAQ), each with an explanation, why the other options are wrong, pearls and references to Australian and international guidelines. They are not past ACEM questions and are not taken from Rosen's. They have not yet been peer-reviewed by a FACEM, so treat doses as "check against your local guideline".${custom.length ? ` Plus ${custom.length} imported.` : ''}</p>
      <div class="bars">${counts.map(([n, c]) => `<div class="bar"><span>${esc(n)}</span><b>${c}</b><div class="track"><div class="fill" style="width:${Math.round(c / Math.max(...counts.map(x => x[1])) * 100)}%"></div></div></div>`).join('')}</div></section>
    <section class="card stack"><h3>Bookmarked (${bms.length})</h3>
      ${bms.length ? `<ul class="list">${bms.map(([id]) => `<li><span>${esc(bank.get(id).topic)} <span class="small muted">· ${esc(SPEC[bank.get(id).specialty])}</span></span><button class="btn ghost small" data-act="unbm" data-id="${esc(id)}">Remove</button></li>`).join('')}</ul><button class="btn soft" data-act="bmSession">Practise bookmarks</button>` : '<p class="small muted">Tap Save on any question to bookmark it. Bookmarks join your mistakes revision queue.</p>'}</section>
    <section class="card stack"><h3>Reported questions (${reps.length})</h3>
      ${reps.length ? `<ul class="list">${reps.map(([id, st]) => `<li><span><b>${esc(bank.get(id).topic)}</b> <span class="small muted">· ${esc(SPEC[bank.get(id).specialty])}</span><br><span class="small">${esc(st.report.text)}</span></span><button class="btn ghost small" data-act="unreport" data-id="${esc(id)}">Remove</button></li>`).join('')}</ul>
        <p class="small muted">Copy the reports and send them to whoever maintains the questions (or paste them to Claude) to get them fixed.</p><button class="btn soft" data-act="copyReports">Copy all reports</button>`
        : '<p class="small muted">After answering a question, tap "Report a problem with this question" if an answer, dose or explanation looks wrong. Reports collect here.</p>'}</section>
    <section class="card stack"><h3>Import questions</h3>
      <p class="small">Add questions from a <b>.json</b> file (an array of questions, or {"questions": [...]}) or a <b>.csv</b> file. CSV columns: <code>id, specialty, topic, type, difficulty, tags, stem, option_a … option_e, answer, explanation, why_a … why_e, pearls, references, marking, source</code>. Use <code>|</code> between pearls or references; for SAQs write the marking guide as <code>point ; marks ; keyword, keyword</code> entries separated by <code>||</code>. Set source to <code>past-exam-verified</code> only for genuinely verified past exam questions; they get their own label.</p>
      <p class="small muted">Specialty codes: ${SPECIALTIES.map(s => s[0]).join(', ')}. Type: scq or saq. Difficulty: intermediate, advanced or fellowship.</p>
      <label class="btn soft" style="position:relative;overflow:hidden">Choose file<input type="file" id="imp" accept=".json,.csv,application/json,text/csv" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
      ${custom.length ? `<button class="btn ghost" data-act="clearImported">Remove ${custom.length} imported question${custom.length > 1 ? 's' : ''}</button>` : ''}</section>
    <section class="card stack"><h3>Sound</h3><p class="small">A soft ding for a correct answer and a knife "shhk" for a wrong one. Off unless you turn it on. On iPhone, the silent switch mutes it.</p>
      <button class="bm" style="align-self:flex-start" data-act="sound" aria-pressed="${soundOn()}">${I.sound(soundOn())}<span>${soundOn() ? 'Sound is on' : 'Sound is off'}</span></button></section>
    <section class="card stack"><h3>Your data</h3><p class="row"><span id="sync" class="sync"></span></p><p class="small">${esc(st)}</p>
      <button class="btn soft" data-act="copyBackup">Copy progress backup</button>
      <button class="btn soft" data-act="restore">Restore from a backup</button>
      <button class="btn ghost" data-act="reset" style="color:var(--bad)">Reset all progress…</button></section>
  </div>`;
}

// ---------- events ----------------------------------------------------------------------------------------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const a = el.dataset.act, s = view.name === 'quiz' ? sess() : null;
  switch (a) {
    case 'enter': { const w = $('.welcome'); if (w && !matchMedia('(prefers-reduced-motion: reduce)').matches) { w.classList.add('leave'); setTimeout(() => go('dash'), 420); } else go('dash'); break; }
    case 'go': go(el.dataset.to); break;
    case 'resume': go('quiz', { sid: el.dataset.sid }); break;
    case 'end': { const x = S().sessions[el.dataset.sid]; if (!x) break; if (x.items.some(i => i.submitted)) { x.status = 'done'; x.finishedAt = Date.now(); store.touch('sessions', x.id); go('results', { sid: x.id }); } else { store.remove('sessions', x.id); if (x.mode === 'daily') { S().profile.daily.sid = null; store.touch('profile'); } view.msg = null; render(); } break; }
    case 'results': go('results', { sid: el.dataset.sid }); break;
    case 'drill': startPractice({ ...defaultSetup(), specs: [el.dataset.spec], count: 10 }); break;
    // setup
    case 'specAll': getSetup().specs = []; render(); break;
    case 'spec': { const c = getSetup(), k = el.dataset.v; c.specs = c.specs.includes(k) ? c.specs.filter(x => x !== k) : [...c.specs, k]; if (k === 'paeds' && c.specs.includes(k)) toast(pick(Q.paeds)); render(); break; }
    case 'format': getSetup().format = el.dataset.v; render(); break;
    case 'diff': { const c = getSetup(), k = el.dataset.v; const nd = c.diffs.includes(k) ? c.diffs.filter(x => x !== k) : [...c.diffs, k]; if (nd.length) c.diffs = nd; else toast('Pick at least one difficulty. Nice try, mister.'); render(); break; }
    case 'count': getSetup().count = +el.dataset.v; render(); break;
    case 'timer': getSetup().timer = +el.dataset.v; render(); break;
    case 'start': startPractice({ ...getSetup() }); break;
    case 'surprise': { const p = S().profile, sb = E.sbOf(p); sb.surprise++; p.sb = sb; store.touch('profile'); startPractice({ ...defaultSetup(), count: 10 }); checkAchievements(); break; }
    case 'conf': if (s && !s.items[s.cursor].submitted) { const it = s.items[s.cursor]; it.conf = it.conf === el.dataset.v ? null : el.dataset.v; store.touch('sessions', s.id); render(); } break;
    case 'ach': { const a = ACH[el.dataset.k]; if (!a) break;
      if (!has(a.key)) { toast(a.group === 'secret' ? 'Secret. Keep studying and maybe you\'ll find out.' : a.how); break; }
      modal(`${achImg(a, 'ach-big')}<h2>${esc(a.name)}</h2><p>${esc(a.line)}</p><p class="tiny muted">${esc(a.how)}</p><button class="btn" data-m="ok">Close</button>`); break; }
    // quiz
    case 'choose': if (s && !s.items[s.cursor].submitted) { s.items[s.cursor].choice = +el.dataset.o; store.touch('sessions', s.id); if (s.mode === 'clock') submit(); else render(); } break;
    case 'startSudden': startSpeed('sudden'); break;
    case 'startClock': startSpeed('clock'); break;
    case 'exam': { const cur = S().profile.examDate || '';
      modal(`${sticker('calendar')}<h3>When's the exam?</h3><p class="small">The chick counts down on the dashboard. In the last 30 days, today's challenge grows to ten questions.</p><label class="vh" for="exd">Exam date</label><input type="date" id="exd" value="${esc(cur)}" min="${E.addDays(E.today(), -30)}" style="min-height:48px;border-radius:12px;border:1.5px solid var(--line);padding:8px 12px;font-size:16px;width:100%"><div class="row">${cur ? '<button class="btn ghost grow" data-m="clear">Clear</button>' : ''}<button class="btn soft grow" data-m="no">Cancel</button><button class="btn grow" id="exgo">Save</button></div>`,
        v => { if (v === 'clear') { delete S().profile.examDate; store.touch('profile'); view.msg = null; render(); } });
      $('#exgo').onclick = () => { const v = $('#exd').value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { toast('Pick a date, mister.'); return; } S().profile.examDate = v; store.touch('profile'); document.querySelector('.modal')?.remove(); view.msg = null; render(); const n = E.examDays(S().profile); toast(n > 0 ? `${n} day${n > 1 ? 's' : ''} to go. The chick is counting. 🔪` : 'Saved.', 'img/react-calendar.webp'); };
      break; }
    case 'report': { const it = s?.items[s.cursor] || null; const qid = it?.qid; if (!qid) break; const cur = S().stats[qid]?.report?.text || '';
      modal(`<h3>Report a problem</h3><p class="small">What looks wrong? The answer, a dose, the explanation, a typo… Your note is saved with the question and listed under Question bank.</p><label class="vh" for="rpt">Your note</label><textarea id="rpt" style="min-height:120px" placeholder="e.g. Answer should be C; the 2024 guideline changed the dose.">${esc(cur)}</textarea><div class="row"><button class="btn soft grow" data-m="no">Cancel</button><button class="btn grow" id="rptgo">Save report</button></div>`);
      $('#rptgo').onclick = () => { const t = $('#rpt').value.trim(); const st = E.statFor(S(), qid); if (t) st.report = { text: t, at: Date.now() }; else delete st.report; store.touch('stats', qid); document.querySelector('.modal')?.remove(); render(); toast(t ? 'Reported. The chick will have words with the question writer. 🔪' : 'Report removed.'); };
      break; }
    case 'unreport': { const st = S().stats[el.dataset.id]; if (st) { delete st.report; store.touch('stats', el.dataset.id); } render(); break; }
    case 'copyReports': { const txt = Object.entries(S().stats).filter(([id, x]) => x.report && bank.get(id)).map(([id, x]) => { const q = bank.get(id); return `[${id}] ${SPEC[q.specialty]} · ${q.topic}\nQuestion: ${q.stem}\nReport: ${x.report.text}`; }).join('\n\n');
      navigator.clipboard?.writeText(txt).then(() => toast('Reports copied.'), () => toast('Copy was blocked by the browser.')); break; }
    case 'submit': submit(); break;
    case 'confirm': confirmMarks(); break;
    case 'prev': if (s && s.cursor > 0) moveTo(s.cursor - 1); break;
    case 'next': next(); break;
    case 'jump': moveTo(+el.dataset.i); break;
    case 'finish': finish(); break;
    case 'sound': { const p = S().profile; p.prefs = { ...(p.prefs || {}), sound: !soundOn() }; store.touch('profile'); if (soundOn()) play('correct'); toast(soundOn() ? 'Sound on.' : 'Sound off.'); render(); break; }
    case 'bookmark': { const it = s.items[s.cursor]; const on = E.toggleBookmark(S(), it.qid); store.touch('stats', it.qid); toast(on ? 'Saved for revision. It will haunt you.' : 'Fine. Your loss.'); render(); checkAchievements(); break; }
    case 'exit': {
      if (speed(s) && s.status === 'active') { if (s.items.some(i => i.submitted)) finish(); else { store.remove('sessions', s.id); go('modes'); } break; }
      const left = s.items.filter(i => !E.isDone(i)).length;
      if (s.status !== 'active' || !left) { if (s.status === 'active' && !left) finish(); else go('dash'); break; }
      modal(`${sticker('fuji-cross')}<h3>Leaving already, mister?</h3><p>${left} question${left > 1 ? 's' : ''} still unanswered. Bold strategy.</p><div class="row"><button class="btn grow" data-m="stay">Keep going</button><button class="btn soft grow" data-m="leave">Leave for now</button>${s.items.some(i => i.submitted) ? '<button class="btn ghost grow" data-m="end">End and see results</button>' : ''}</div>`,
        v => { if (v === 'leave') { view.msg = null; go('dash'); } if (v === 'end') finish(); });
      break;
    }
    // results
    case 'review': { const x = S().sessions[view.sid]; x.cursor = +el.dataset.i; go('quiz', { sid: x.id }); break; }
    case 'repeat': { const x = S().sessions[view.sid]; startSession('repeat', E.shuffle(E.summarise(x, bank).wrongIds), { timer: x.timer, title: 'Repeat incorrect' }); break; }
    // mistakes & daily
    case 'mn': view.n = +el.dataset.v; render(); break;
    case 'startMistakes': startMistakes(); break;
    case 'startDaily': startDaily(); break;
    // bank
    case 'unbm': E.toggleBookmark(S(), el.dataset.id); store.touch('stats', el.dataset.id); render(); break;
    case 'bmSession': startSession('mistakes', E.shuffle(Object.entries(S().stats).filter(([id, x]) => x.bookmarked && bank.get(id)).map(([id]) => id)).slice(0, 30), { title: 'Bookmarks' }); break;
    case 'clearImported': for (const id of Object.keys(S().custom)) store.remove('custom', id); refreshBank(); toast('Imported questions removed.'); render(); break;
    case 'copyBackup': navigator.clipboard?.writeText(JSON.stringify(S())).then(() => toast('Backup copied. Don\'t lose it, mister.'), () => toast('Copy was blocked by the browser.')); break;
    case 'restore': modal(`<h3>Restore progress</h3><p class="small">Paste a backup copied with "Copy progress backup". It replaces the progress on this device.</p><label class="vh" for="bk">Backup</label><textarea id="bk" style="min-height:120px"></textarea><div class="row"><button class="btn soft grow" data-m="no">Cancel</button><button class="btn grow" id="bkgo">Restore</button></div>`); $('#bkgo').onclick = () => { try { const d = JSON.parse($('#bk').value); if (!d || !d.profile || !d.stats || !d.sessions) throw 0; Object.assign(S(), { custom: {}, ...d }); for (const k of ['stats', 'sessions', 'custom']) for (const id of Object.keys(S()[k])) store.touch(k, id); store.touch('profile'); store.flushLocal(); refreshBank(); document.querySelector('.modal')?.remove(); view = { name: 'dash' }; render(); toast('Back to work. 🔪'); } catch (e) { toast('That doesn\'t look like a backup from this app.'); } }; break;
    case 'reset': modal(`${sticker('rage-aura')}<h3>Erase everything? Are you sure, mister?</h3><p>All answers, streaks, mistakes and bookmarks will be deleted. This cannot be undone.</p><div class="row"><button class="btn soft grow" data-m="no">Keep my progress</button><button class="btn grow" style="background:var(--bad)" data-m="yes">Erase it</button></div>`, v => { if (v === 'yes') { store.reset(); view = { name: 'dash' }; toast('Wiped. A fresh start. Don\'t waste it.'); render(); } }); break;
  }
});
document.addEventListener('change', e => {
  if (e.target.matches('[data-act=tick]')) {
    const s = sess(), it = s.items[s.cursor], q = bank.get(it.qid);
    it.ticks[+e.target.dataset.i] = e.target.checked; e.target.closest('.mark').classList.toggle('on', e.target.checked);
    const sc = E.saqScore(q, it.ticks); $('#saqScore').textContent = `${sc.got} / ${sc.max}`;
    store.touch('sessions', s.id);
  }
  if (e.target.id === 'imp' && e.target.files[0]) {
    const f = e.target.files[0];
    f.text().then(txt => {
      const { questions, errors } = parseImport(txt, f.name, new Set(builtIn.map(q => q.id)));
      for (const q of questions) { S().custom[q.id] = q; store.touch('custom', q.id); }
      refreshBank(); render();
      toast(`Imported ${questions.length} question${questions.length === 1 ? '' : 's'}${errors.length ? `, skipped ${errors.length}` : ''}.`);
      if (errors.length) modal(`<h3>Some rows were skipped</h3><ul class="small" style="text-align:left">${errors.slice(0, 12).map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn" data-m="ok">OK</button>`);
    });
  }
});
let saqT = null;
document.addEventListener('input', e => {
  if (e.target.id !== 'saq') return;
  const s = sess(), it = s.items[s.cursor]; it.text = e.target.value;
  const b = $('#saqSubmit'); if (b) b.disabled = !it.text.trim();
  clearTimeout(saqT); saqT = setTimeout(() => store.touch('sessions', s.id), 700);
});
document.addEventListener('keydown', e => {
  if (view.name !== 'quiz' || e.target.matches('textarea,input')) return;
  const s = sess(); if (!s) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
  if (e.key === 'ArrowLeft' && s.cursor > 0) { e.preventDefault(); moveTo(s.cursor - 1); }
});

boot();
