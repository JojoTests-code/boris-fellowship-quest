// Pure-ish study logic: selection, scoring, spaced repetition, daily challenge, stats.
import { SPEC, SPECIALTIES, RAPID_SECONDS } from './content.js';

export const SPEED = ['sudden', 'clock']; // speed modes: Sudden death, Beat the clock
export const CLOCK_MS = 180000;
export const INTERVALS = [1, 3, 7, 14, 30]; // days for Leitner boxes 1..5
const pad = n => String(n).padStart(2, '0');
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dateKey();
export function addDays(key, n) { const [y, m, d] = key.split('-').map(Number); return dateKey(new Date(y, m - 1, d + n)); }
export function dayDiff(a, b) { const p = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); }
export function weekStartKey() { const d = new Date(); const wd = (d.getDay() + 6) % 7; return addDays(today(), -wd); }

export function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function shuffle(arr, r = Math.random) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- question bank ----------------------------------------------------
export class Bank {
  constructor(list = []) { this.set(list); }
  set(list) { this.list = list; this.by = Object.fromEntries(list.map(q => [q.id, q])); }
  get(id) { return this.by[id]; }
}

export function matchesFormat(q, f) {
  if (f === 'mixed') return true;
  if (f === 'scq' || f === 'saq') return q.type === f;
  return (q.tags || []).includes(f);
}

// Pick questions for solo practice. Prefers unseen, then least-recently/worst answered.
export function selectPractice(bank, stats, cfg) {
  const specs = cfg.specs?.length ? cfg.specs : SPECIALTIES.map(s => s[0]);
  const diffs = cfg.diffs?.length ? cfg.diffs : ['intermediate', 'advanced', 'fellowship'];
  const pool = bank.list.filter(q => specs.includes(q.specialty) && matchesFormat(q, cfg.format));
  const strict = pool.filter(q => diffs.includes(q.difficulty));
  const rank = q => { const s = stats[q.id]; if (!s) return Math.random(); return 1 + (s.lastResult === 'correct' ? 2 : 0) + Math.random() + (s.lastAt ? 0 : 0) + Math.min(s.attempts, 5) * 0.3; };
  const order = list => list.map(q => [rank(q), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  let picked = order(strict).slice(0, cfg.count);
  let note = '';
  if (picked.length < cfg.count) {
    const extra = order(pool.filter(q => !diffs.includes(q.difficulty))).slice(0, cfg.count - picked.length);
    if (extra.length) note = `Only ${picked.length} matched that difficulty, so I added ${extra.length} from other levels.`;
    picked = picked.concat(extra);
  }
  if (picked.length < cfg.count && picked.length) note = `Only ${picked.length} question${picked.length > 1 ? 's' : ''} match those filters right now. Doing all of them.`;
  return { ids: shuffle(picked).map(q => q.id), note, available: pool.length, strictCount: strict.length };
}

export function newSession(bank, mode, ids, opts = {}) {
  const r = rng(opts.seed ?? hash(uid()));
  return {
    id: opts.id || 's' + uid(), mode, title: opts.title || '', createdAt: Date.now(), updatedAt: 0, finishedAt: null,
    status: 'active', timer: opts.timer || 0, cursor: 0, activeMs: 0, note: opts.note || '',
    items: ids.map(qid => {
      const q = bank.get(qid);
      return { qid, order: q && q.type === 'scq' ? shuffle(q.options.map((_, i) => i), r) : null, choice: null, text: '',
        submitted: false, confirmed: false, ticks: null, result: null, score: null, deadline: null, prev: null };
    }),
  };
}

// ---------- marking ------------------------------------------------------------
export function autoTicks(q, text) {
  const t = (text || '').toLowerCase();
  return q.marking.map(m => (m.keywords || []).some(k => t.includes(k.toLowerCase())));
}
export function saqScore(q, ticks) {
  const got = q.marking.reduce((a, m, i) => a + (ticks[i] ? m.marks : 0), 0);
  return { got, max: q.maxMarks, frac: q.maxMarks ? got / q.maxMarks : 0 };
}
export const classify = frac => frac >= 0.75 ? 'correct' : frac >= 0.4 ? 'partial' : 'wrong';

// Record a graded answer into per-question stats (+ spaced repetition) and the profile.
export function recordResult(state, q, item, mode) {
  const s = state.stats[q.id] || (state.stats[q.id] = { attempts: 0, correct: 0, partial: 0, wrong: 0, scoreSum: 0, box: 0, due: null, lastResult: null, lastAt: null, bookmarked: false, history: [] });
  item.prev = { attempts: s.attempts, acc: s.attempts ? s.scoreSum / s.attempts : null, wrong: s.wrong + s.partial, lastResult: s.lastResult };
  s.attempts++; s.scoreSum += item.score; s[item.result]++;
  const t = today();
  if (item.result === 'correct') {
    if (s.wrong + s.partial > 0 || s.bookmarked) { s.box = Math.min((s.box || 0) + 1, INTERVALS.length); s.due = addDays(t, INTERVALS[s.box - 1]); }
  } else { s.box = 1; s.due = addDays(t, 1); }
  s.lastResult = item.result; s.lastAt = Date.now();
  s.history = [...s.history, { d: t, r: item.result, s: Math.round(item.score * 100) / 100, m: mode }].slice(-15);
  const p = state.profile;
  p.dayCounts = { ...(p.dayCounts || {}), [t]: ((p.dayCounts || {})[t] || 0) + 1 };
}

export const statFor = (state, qid) => state.stats[qid] || (state.stats[qid] = { attempts: 0, correct: 0, partial: 0, wrong: 0, scoreSum: 0, box: 0, due: null, lastResult: null, lastAt: null, bookmarked: false, history: [] });
export function toggleBookmark(state, qid) {
  const s = statFor(state, qid);
  s.bookmarked = !s.bookmarked;
  if (s.bookmarked && !s.due) { s.due = today(); s.box = s.box || 1; }
  return s.bookmarked;
}

// ---------- mistakes / spaced repetition -------------------------------------------
export function mistakeQueue(bank, stats) {
  const t = today();
  return Object.entries(stats).filter(([id, s]) => bank.get(id) && (s.bookmarked || ((s.wrong + s.partial) > 0 && (s.box || 0) < INTERVALS.length)))
    .map(([id, s]) => {
      const overdue = s.due ? dayDiff(s.due, t) : 0; // >= 0 means due
      const prio = (overdue >= 0 ? 10 + Math.min(overdue, 14) : overdue) + s.wrong * 3 + s.partial * 1.5 + (s.lastResult && s.lastResult !== 'correct' ? 3 : 0) + (s.bookmarked ? 1 : 0);
      return { id, s, due: overdue >= 0, overdue, prio };
    }).sort((a, b) => b.prio - a.prio);
}

// ---------- daily challenge ---------------------------------------------------------
// ---------- exam date ---------------------------------------------------------------------------------
// Days from today to the exam (0 = exam day, negative = it has passed); null when no date is set.
export const examDays = p => p.examDate ? dayDiff(today(), p.examDate) : null;
// The daily challenge grows to ten questions in the last 30 days before the exam.
export function dailySize(p) { const d = examDays(p); return d != null && d >= 0 && d <= 30 ? 10 : 5; }

export function ensureDaily(state, bank) {
  const t = today(), p = state.profile;
  // Keep today's challenge, unless it hasn't been started and its size no longer matches (exam date just set or changed).
  if (p.daily && p.daily.date === t && p.daily.ids?.every(id => bank.get(id)) && (p.daily.sid || p.daily.done || p.daily.ids.length === dailySize(p))) return false;
  const r = rng(hash('daily:' + t));
  const stats = state.stats;
  const weak = specialtyStats(bank, stats).filter(x => x.n > 0).sort((a, b) => a.acc - b.acc).slice(0, 3).map(x => x.key);
  const chosen = [], used = new Set();
  const take = list => { const c = list.find(q => !chosen.includes(q.id) && !used.has(q.specialty)); if (c) { chosen.push(c.id); used.add(c.specialty); } };
  const fresh = q => !stats[q.id] || stats[q.id].lastResult !== 'correct';
  // Two from his weakest areas (struggled questions first), three from other specialties (unseen first).
  for (const w of shuffle(weak, r).slice(0, 2)) take(shuffle(bank.list.filter(q => q.specialty === w && fresh(q)), r));
  const rest = shuffle(bank.list, r).sort((a, b) => (stats[a.id] ? 1 : 0) - (stats[b.id] ? 1 : 0));
  const size = dailySize(p);
  while (chosen.length < size) { const before = chosen.length; take(rest); if (chosen.length === before) { used.clear(); take(rest); if (chosen.length === before) break; } }
  p.daily = { date: t, ids: chosen, createdAt: Date.now(), sid: null, done: false, score: null };
  return true;
}

// ---------- statistics ----------------------------------------------------------------
export function specialtyStats(bank, stats) {
  const agg = Object.fromEntries(SPECIALTIES.map(([k, name]) => [k, { key: k, name, n: 0, sum: 0 }]));
  for (const [id, s] of Object.entries(stats)) { const q = bank.get(id); if (!q || !s.attempts) continue; agg[q.specialty].n += s.attempts; agg[q.specialty].sum += s.scoreSum; }
  return Object.values(agg).map(a => ({ ...a, acc: a.n ? a.sum / a.n : null }));
}

export function streakInfo(profile) {
  const dc = profile.dayCounts || {}, t = today();
  let start = dc[t] ? t : addDays(t, -1), n = 0;
  while (dc[start]) { n++; start = addDays(start, -1); }
  return { streak: n, atRisk: !dc[t] && n > 0, studiedToday: !!dc[t] };
}

// Days since the last day with any answers (0 = studied today); null if never.
export function daysSinceStudy(profile) {
  const last = Object.keys(profile.dayCounts || {}).filter(d => profile.dayCounts[d] > 0).sort().pop();
  return last ? dayDiff(last, today()) : null;
}

export function dashboardStats(state, bank) {
  const st = Object.values(state.stats);
  const total = st.reduce((a, s) => a + s.attempts, 0);
  const acc = total ? st.reduce((a, s) => a + s.scoreSum, 0) / total : null;
  const ws = weekStartKey();
  const week = Object.entries(state.profile.dayCounts || {}).filter(([d]) => d >= ws).reduce((a, [, n]) => a + n, 0);
  const specs = specialtyStats(bank, state.stats);
  const weakList = specs.filter(s => s.n >= 2).sort((a, b) => a.acc - b.acc).slice(0, 3);
  const sessions = Object.values(state.sessions).sort((a, b) => b.createdAt - a.createdAt);
  const active = sessions.find(s => s.status === 'active' && !SPEED.includes(s.mode) && s.items.some(i => !isDone(i)));
  const unanswered = active ? active.items.filter(i => !isDone(i)).length : 0;
  const q = mistakeQueue(bank, state.stats);
  const daily = state.profile.daily;
  const paeds = specs.find(s => s.key === 'paeds');
  return { total, acc, week, weakList, weakest: weakList[0], sessions, active, unanswered,
    queue: q.length, due: q.filter(x => x.due).length, dailyDone: !!(daily && daily.date === today() && daily.done),
    paedsWeak: paeds && paeds.n >= 2 && paeds.acc < 0.6, examDate: state.profile.examDate, mastered: specs.filter(x => x.n >= 15 && x.acc >= 0.8).length, exam: examDays(state.profile), dailyN: daily && daily.date === today() ? daily.ids.length : dailySize(state.profile), gap: daysSinceStudy(state.profile), ...streakInfo(state.profile) };
}

export const isDone = i => i.submitted && (i.confirmed || i.result != null);

export function summarise(session, bank) {
  const items = session.items.map(i => ({ ...i, q: bank.get(i.qid) })).filter(i => i.q);
  const done = items.filter(isDone);
  const c = { correct: 0, partial: 0, wrong: 0 };
  for (const i of done) c[i.result]++;
  const pct = done.length ? done.reduce((a, i) => a + i.score, 0) / done.length : 0;
  const bySpec = {};
  for (const i of done) { const b = bySpec[i.q.specialty] || (bySpec[i.q.specialty] = { key: i.q.specialty, name: SPEC[i.q.specialty], n: 0, sum: 0 }); b.n++; b.sum += i.score; }
  const specs = Object.values(bySpec).map(b => ({ ...b, acc: b.sum / b.n })).sort((a, b) => a.acc - b.acc);
  const withPrev = done.filter(i => i.prev && i.prev.acc != null);
  const before = withPrev.length ? withPrev.reduce((a, i) => a + i.prev.acc, 0) / withPrev.length : null;
  const after = withPrev.length ? withPrev.reduce((a, i) => a + i.score, 0) / withPrev.length : null;
  return { total: items.length, attempted: done.length, skipped: items.length - done.length, ...c, pct, specs,
    weak: specs.filter(s => s.acc < 0.6), before, after, compared: withPrev.length,
    wrongIds: done.filter(i => i.result !== 'correct').map(i => i.qid) };
}

export function recommendations(sum, dash) {
  const r = [];
  if (sum.weak.length) r.push(`Do a 10-question set on ${sum.weak.slice(0, 2).map(w => w.name).join(' and ')}. You dropped the most marks there.`);
  if (sum.wrongIds.length) r.push(`Repeat the ${sum.wrongIds.length} question${sum.wrongIds.length > 1 ? 's' : ''} you missed now, while the explanations are fresh.`);
  if (dash.due) r.push(`${dash.due} question${dash.due > 1 ? 's are' : ' is'} due in Test me on my mistakes.`);
  if (!dash.dailyDone) r.push('Today\'s challenge isn\'t done. Five questions. Go.');
  if (sum.pct >= 0.8 && !sum.weak.length) r.push('Strong session. Push the difficulty to Fellowship level next time.');
  if (!r.length) r.push('Pick a specialty you haven\'t touched this week and do 10 SAQs.');
  return r.slice(0, 4);
}

export const timerFor = (session, q) => (q && (q.tags || []).includes('rapid') && session.timer === -1) ? RAPID_SECONDS : Math.max(session.timer, 0);

// ---------- achievements --------------------------------------------------------------------------
// Counters that live in profile.sb: surprise (Surprise me presses), overconf (certain but wrong),
// improved (right after being wrong before), run (current correct-in-a-row), best (longest run).
// sdBest / clockBest: best Sudden death streak and best Beat the clock score.
export const sbOf = p => ({ surprise: 0, overconf: 0, improved: 0, run: 0, best: 0, sdBest: 0, clockBest: 0, ...(p.sb || {}) });
// Christmas season: 20 December to 6 January.
export const festive = (d = new Date()) => { const m = d.getMonth() + 1, day = d.getDate(); return (m === 12 && day >= 20) || (m === 1 && day <= 6); };
export function achievementContext(state, bank, extra = {}) {
  const st = Object.values(state.stats), p = state.profile, now = new Date(), t = today();
  const spec = Object.fromEntries(specialtyStats(bank, state.stats).map(s => [s.key, { n: s.n, acc: s.acc || 0 }]));
  const before = Object.keys(p.dayCounts || {}).filter(d => d < t && p.dayCounts[d] > 0).sort().pop();
  return { total: st.reduce((a, s) => a + s.attempts, 0), bookmarks: st.filter(s => s.bookmarked).length, spec, sb: sbOf(p),
    streak: streakInfo(p).streak, month: now.getMonth() + 1, day: now.getDate(), festive: festive(now), year: now.getFullYear(), dayCounts: p.dayCounts || {},
    gap: before && !(p.dayCounts || {})[t] ? dayDiff(before, t) : 0, ...extra };
}
