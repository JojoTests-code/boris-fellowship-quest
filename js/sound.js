// Small synthesised sound effects (no audio files). Web Audio needs a user tap before it can play,
// which is fine: every sound here follows a tap (submit, confirm, finish, the sound toggle).
let ctx = null;
function ac() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  if (!ctx) ctx = new A();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// A soft bell: a sine with a quiet overtone, fast attack and a long gentle fade.
function bell(c, freq, at, vol = 0.16, len = 0.9) {
  for (const [mult, g] of [[1, 1], [2.01, 0.25], [3.02, 0.08]]) {
    const o = c.createOscillator(), v = c.createGain();
    o.type = 'sine'; o.frequency.value = freq * mult;
    v.gain.setValueAtTime(0.0001, at);
    v.gain.exponentialRampToValueAtTime(vol * g, at + 0.008);
    v.gain.exponentialRampToValueAtTime(0.0001, at + len / mult ** 0.3);
    o.connect(v).connect(c.destination);
    o.start(at); o.stop(at + len + 0.05);
  }
}

// Knife drawn across a blade: a burst of noise swept upward through a narrow filter, then a faint metallic ring.
function shhk(c, at) {
  const dur = 0.32, buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5;
  bp.frequency.setValueAtTime(2200, at); bp.frequency.exponentialRampToValueAtTime(7500, at + 0.24);
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
  const v = c.createGain();
  v.gain.setValueAtTime(0.0001, at);
  v.gain.exponentialRampToValueAtTime(0.5, at + 0.05);
  v.gain.exponentialRampToValueAtTime(0.25, at + 0.18);
  v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(bp).connect(hp).connect(v).connect(c.destination);
  src.start(at); src.stop(at + dur);
  for (const [f, g] of [[4180, 0.035], [6230, 0.02]]) {
    const o = c.createOscillator(), r = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    r.gain.setValueAtTime(0.0001, at + 0.2);
    r.gain.exponentialRampToValueAtTime(g, at + 0.21);
    r.gain.exponentialRampToValueAtTime(0.0001, at + 0.55);
    o.connect(r).connect(c.destination); o.start(at + 0.2); o.stop(at + 0.6);
  }
}

export function play(kind) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + 0.01;
  if (kind === 'correct') bell(c, 1318.5, t);                       // E6
  else if (kind === 'partial') bell(c, 880, t, 0.11, 0.6);          // A5, quieter: not quite a win
  else if (kind === 'wrong') shhk(c, t);
  else if (kind === 'perfect') [1318.5, 1661.2, 1975.5, 2637].forEach((f, i) => bell(c, f, t + i * 0.11, 0.12, 1.1));
}
