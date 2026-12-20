// Persistence: a local copy (localStorage) for instant start and offline use,
// synced to the viewer's private Claude database (data/users/<id>/...) when the
// page runs as a Claude artifact. Every document carries updatedAt; the newer
// copy wins, so phone and laptop converge.
const LS_KEY = 'bfq:v1';
const blank = () => ({ profile: { updatedAt: 0, dayCounts: {}, milestones: [], daily: null, currentSid: null, prefs: {} }, stats: {}, sessions: {}, custom: {} });
const clone = o => JSON.parse(JSON.stringify(o));
const stable = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).filter(x => x !== 'updatedAt').sort().map(x => [x, v[x]])) : v);
const KINDS = { q_: 'stats', s_: 'sessions', x_: 'custom' };

function readLocal() {
  try { const s = JSON.parse(localStorage.getItem(LS_KEY)); if (s && s.profile) return { ...blank(), ...s }; } catch (e) {}
  return null;
}

export class Store {
  constructor() {
    this.state = readLocal() || blank();
    this.status = 'local';        // local | connecting | synced | syncing | readonly | offline
    this.dirty = new Set();        // doc keys waiting to be pushed
    this.inflight = new Set();
    this.listeners = new Set();
    this.col = null;
    this.ready = false;            // first definitive remote snapshot merged
    this._lt = this._rt = null;
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(remote) { for (const f of this.listeners) f(remote); }

  // ---- document addressing ------------------------------------------------
  key(kind, id) { return kind === 'profile' ? 'profile' : ({ stats: 'q_', sessions: 's_', custom: 'x_' })[kind] + id; }
  get(key) {
    if (key === 'profile') return this.state.profile;
    const p = key.slice(0, 2); return this.state[KINDS[p]]?.[key.slice(2)];
  }
  put(key, val) {
    if (key === 'profile') this.state.profile = val;
    else this.state[KINDS[key.slice(0, 2)]][key.slice(2)] = val;
  }

  // Mark a document changed: stamps it, saves locally, schedules a push.
  touch(kind, id) {
    const key = this.key(kind, id), doc = this.get(key);
    if (!doc) return;
    doc.updatedAt = Math.max(Date.now(), (doc.updatedAt || 0) + 1);
    this.dirty.add(key);
    this.saveLocal();
    this.schedulePush();
  }
  remove(kind, id) {
    const key = this.key(kind, id);
    if (key === 'profile') return;
    delete this.state[kind][id];
    this.dirty.delete(key);
    this.saveLocal();
    if (this.col && this.status !== 'readonly') this.col.doc(key).delete().catch(() => {});
  }
  saveLocal() {
    clearTimeout(this._lt);
    this._lt = setTimeout(() => { try { localStorage.setItem(LS_KEY, JSON.stringify(this.state)); } catch (e) {} }, 250);
  }
  flushLocal() { clearTimeout(this._lt); try { localStorage.setItem(LS_KEY, JSON.stringify(this.state)); } catch (e) {} }

  // ---- remote sync ------------------------------------------------------------
  async connect() {
    const cl = window.claude;
    if (!cl || typeof cl.use !== 'function') return; // standalone PWA: local only
    this.setStatus('connecting');
    let db = null, uid = null;
    try {
      db = await cl.use('db');
      const user = await cl.use('user');
      uid = user ? await user.id() : null;
    } catch (e) {}
    if (!db || !uid) { this.setStatus('local'); return; }
    try { this.col = db.collection('data/users/' + uid); } catch (e) { this.setStatus('local'); return; }
    const timer = setTimeout(() => { if (!this.ready) this.setStatus('offline'); }, 10000);
    this.col.onSnapshot(snap => {
      if (snap.metadata.fromCache) { this.mergeRemote(snap.docs, false); return; }
      clearTimeout(timer);
      const first = !this.ready;
      this.ready = true;
      this.mergeRemote(snap.docs, first);
      if (this.status !== 'readonly') this.setStatus(this.dirty.size ? 'syncing' : 'synced');
      this.schedulePush(0);
    }, err => {
      clearTimeout(timer);
      this.setStatus(err && err.code === 'revoked' ? 'local' : 'offline');
    });
  }

  mergeRemote(docs, first) {
    let changed = false;
    const seen = new Set();
    for (const d of docs) {
      if (!d.exists) continue;
      const key = d.id, remote = d.data();
      if (!remote || !(key === 'profile' || KINDS[key.slice(0, 2)])) continue;
      seen.add(key);
      const local = this.get(key);
      if (key === 'profile') { if (this.mergeProfile(remote)) changed = true; continue; }
      if (this.dirty.has(key) && local && (local.updatedAt || 0) >= (remote.updatedAt || 0)) continue;
      if (!local || (remote.updatedAt || 0) > (local.updatedAt || 0)) {
        this.put(key, JSON.parse(JSON.stringify(remote)));
        this.dirty.delete(key);
        changed = true;
      } else if ((local.updatedAt || 0) > (remote.updatedAt || 0)) this.dirty.add(key);
    }
    // Local-only documents (made offline or before first sync) get pushed.
    if (first) {
      for (const kind of ['stats', 'sessions', 'custom'])
        for (const id of Object.keys(this.state[kind])) { const k = this.key(kind, id); if (!seen.has(k)) this.dirty.add(k); }
      if (!seen.has('profile') && this.state.profile.updatedAt) this.dirty.add('profile');
    }
    if (changed) { this.saveLocal(); this.emit(true); }
  }

  // Profile merges field-wise so two devices never lose study days.
  mergeProfile(r) {
    const l = this.state.profile;
    const base = clone((r.updatedAt || 0) > (l.updatedAt || 0) ? r : l);
    const dc = { ...(l.dayCounts || {}) };
    for (const [d, n] of Object.entries(r.dayCounts || {})) dc[d] = Math.max(dc[d] || 0, n);
    base.dayCounts = dc;
    base.milestones = [...new Set([...(l.milestones || []), ...(r.milestones || [])])].sort();
    // Achievement counters only ever grow (except the current run), so take the larger of each.
    const sb = { ...(r.sb || {}) };
    for (const [k, v] of Object.entries(l.sb || {})) sb[k] = Math.max(sb[k] || 0, v);
    if (l.sb || r.sb) base.sb = sb;
    const at = { ...(r.achAt || {}) };
    for (const [k, v] of Object.entries(l.achAt || {})) at[k] = Math.min(at[k] || v, v);
    if (l.achAt || r.achAt) base.achAt = at;
    // Today's challenge: keep the one created first so both devices answer the same five.
    if (r.daily && l.daily && r.daily.date === l.daily.date) {
      const keep = (r.daily.createdAt || 0) <= (l.daily.createdAt || 0) ? r.daily : l.daily;
      const other = keep === r.daily ? l.daily : r.daily;
      base.daily = clone(keep);
      if (other.done && !keep.done) Object.assign(base.daily, { done: other.done, score: other.score, sid: other.sid });
    }
    base.updatedAt = Math.max(l.updatedAt || 0, r.updatedAt || 0);
    const changed = stable(base) !== stable(l);
    this.state.profile = base;
    if (stable(base) !== stable(r)) { base.updatedAt = Math.max(Date.now(), base.updatedAt + 1); this.dirty.add('profile'); }
    return changed;
  }

  schedulePush(ms = 800) {
    if (!this.col || !this.ready || this.status === 'readonly') return;
    clearTimeout(this._rt);
    this._rt = setTimeout(() => this.push(), ms);
  }
  async push() {
    const keys = [...this.dirty].filter(k => !this.inflight.has(k));
    if (!keys.length) return;
    this.setStatus('syncing');
    await Promise.all(keys.map(async key => {
      const doc = this.get(key);
      this.dirty.delete(key);
      if (!doc) return;
      this.inflight.add(key);
      try { await this.col.doc(key).set(JSON.parse(JSON.stringify(doc))); }
      catch (e) {
        if (e && e.code === 'invalid_argument') { this.setStatus('readonly'); }
        else if (e && e.code === 'quota_exceeded') { this.setStatus('offline'); }
        else this.dirty.add(key);
      } finally { this.inflight.delete(key); }
    }));
    if (this.status === 'readonly') return;
    if (this.dirty.size) this.schedulePush(3000); else this.setStatus('synced');
  }
  setStatus(s) { if (this.status !== s) { this.status = s; this.emit(false); } }

  reset() {
    const keys = ['profile', ...Object.keys(this.state.stats).map(k => 'q_' + k), ...Object.keys(this.state.sessions).map(k => 's_' + k)];
    const custom = this.state.custom;
    this.state = blank(); this.state.custom = custom;
    this.dirty.clear(); this.flushLocal();
    if (this.col && this.status !== 'readonly') for (const k of keys) this.col.doc(k).delete().catch(() => {});
  }
}
