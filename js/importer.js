// Turns an uploaded JSON or CSV file into validated question objects.
import { SPEC } from './content.js';

const TYPES = ['scq', 'saq'], DIFFS = ['intermediate', 'advanced', 'fellowship'];
const SOURCES = ['original', 'imported', 'past-exam-verified'];
const cleanId = s => String(s || '').trim().replace(/[^A-Za-z0-9_\-.~:@+]/g, '-').slice(0, 80);
const split = (s, sep) => String(s || '').split(sep).map(x => x.trim()).filter(Boolean);

export function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

function fromCsvRow(r) {
  const L = ['a', 'b', 'c', 'd', 'e', 'f'];
  const options = L.map(l => r['option_' + l]).filter(Boolean);
  const ans = (r.answer || '').trim().toUpperCase();
  return {
    id: r.id, specialty: r.specialty, topic: r.topic, type: (r.type || '').toLowerCase(), difficulty: (r.difficulty || '').toLowerCase(),
    tags: split(r.tags, /[|,]/), stem: r.stem, options, answer: L.indexOf(ans.toLowerCase()),
    whyWrong: options.map((_, i) => r['why_' + L[i]] || null), explanation: r.explanation,
    pearls: split(r.pearls, '|'), references: split(r.references, '|'), source: r.source,
    marking: split(r.marking, '||').map(e => { const [point, marks, kw] = e.split(';').map(x => x.trim()); return { point, marks: +marks || 1, keywords: split(kw, ',').map(k => k.toLowerCase()) }; }),
  };
}

// Accepts the app's full schema or the compact authoring format (s, q, o, a...).
function normalise(o) {
  if (o.s && o.q && !o.stem) o = { id: o.id, specialty: o.s, topic: o.t, type: o.y, difficulty: o.d, tags: o.g, stem: o.q, options: o.o, answer: o.a, whyWrong: o.w, explanation: o.e, pearls: o.p, references: o.r, marking: (o.m || []).map(([point, marks, keywords]) => ({ point, marks, keywords })), source: o.source };
  const q = {
    id: cleanId(o.id), specialty: o.specialty, topic: String(o.topic || 'Imported question'), type: o.type, difficulty: o.difficulty,
    tags: Array.isArray(o.tags) ? o.tags.map(String) : [], stem: String(o.stem || ''), explanation: String(o.explanation || ''),
    pearls: (o.pearls || []).map(String), references: (o.references || []).map(String),
    source: SOURCES.includes(o.source) ? (o.source === 'original' ? 'imported' : o.source) : 'imported',
    verified: o.verified ? String(o.verified) : null, imported: true,
  };
  const err = [];
  if (!q.id) err.push('missing id');
  if (!SPEC[q.specialty]) err.push(`unknown specialty "${o.specialty}"`);
  if (!TYPES.includes(q.type)) err.push(`type must be scq or saq`);
  if (!DIFFS.includes(q.difficulty)) err.push(`unknown difficulty "${o.difficulty}"`);
  if (!q.stem) err.push('missing stem');
  if (!q.explanation) err.push('missing explanation');
  if (q.type === 'scq') {
    q.options = (o.options || []).map(String);
    q.answer = Number(o.answer);
    q.whyWrong = q.options.map((_, i) => i === q.answer ? null : (o.whyWrong?.[i] ? String(o.whyWrong[i]) : ''));
    if (q.options.length < 2) err.push('needs at least 2 options');
    if (!(q.answer >= 0 && q.answer < q.options.length)) err.push('answer must match one of the options');
  } else if (q.type === 'saq') {
    q.marking = (o.marking || []).filter(m => m && m.point).map(m => ({ point: String(m.point), marks: Math.max(1, Number(m.marks) || 1), keywords: (m.keywords || []).map(k => String(k).toLowerCase()) }));
    q.maxMarks = q.marking.reduce((a, m) => a + m.marks, 0);
    if (!q.marking.length) err.push('SAQ needs a marking guide');
  }
  return { q, err };
}

export function parseImport(text, name, reserved) {
  let raw = [];
  const errors = [];
  try {
    if (/\.csv$/i.test(name) || !/^\s*[[{]/.test(text)) raw = parseCSV(text).map(fromCsvRow);
    else { const j = JSON.parse(text); raw = Array.isArray(j) ? j : (j.questions || []); }
  } catch (e) { return { questions: [], errors: ['Could not read the file: ' + e.message] }; }
  const out = [], seen = new Set();
  raw.forEach((o, i) => {
    const { q, err } = normalise(o || {});
    if (reserved.has(q.id)) q.id = 'u-' + q.id;
    if (seen.has(q.id)) err.push('duplicate id in file');
    if (err.length) errors.push(`Row ${i + 1}${q.id ? ` (${q.id})` : ''}: ${err.join(', ')}`);
    else { seen.add(q.id); out.push(q); }
  });
  return { questions: out, errors };
}
