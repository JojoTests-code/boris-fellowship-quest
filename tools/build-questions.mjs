// Merges data/src/*.json (compact authoring format) into data/questions.json,
// validating every question. Run: node tools/build-questions.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const SPEC = ['resus','cardio','resp','neuro','trauma','tox','paeds','og','id','renal','endo','gi','env','msk','entoph','psych','proc','gov','haemonc','derm'];
const DIFF = ['intermediate','advanced','fellowship'];
const VERIFIED = '2026-12-20';
const dir = new URL('../data/src/', import.meta.url);
const out = [], ids = new Set(), errs = [];
for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  for (const c of JSON.parse(readFileSync(new URL(f, dir), 'utf8'))) {
    const e = m => errs.push(`${f} ${c.id}: ${m}`);
    if (ids.has(c.id)) e('duplicate id'); ids.add(c.id);
    if (!SPEC.includes(c.s)) e('bad specialty');
    if (!DIFF.includes(c.d)) e('bad difficulty');
    if (!c.q || !c.e || !c.r?.length) e('missing stem/explanation/refs');
    const q = { id: c.id, specialty: c.s, topic: c.t, type: c.y, difficulty: c.d, tags: c.g || [],
      stem: c.q, explanation: c.e, pearls: c.p || [], references: c.r,
      source: 'original', status: 'AI-drafted original practice question · referenced · awaiting FACEM peer review', verified: VERIFIED };
    if (c.y === 'scq') {
      if (!Array.isArray(c.o) || c.o.length < 4) e('needs ≥4 options');
      if (!(c.a >= 0 && c.a < c.o.length)) e('answer out of range');
      if (!Array.isArray(c.w) || c.w.length !== c.o.length || c.w[c.a] !== null) e('whyWrong must align with options and be null at answer');
      q.options = c.o; q.answer = c.a; q.whyWrong = c.w;
    } else if (c.y === 'saq') {
      if (!c.m?.length) e('SAQ needs marking guide');
      q.marking = c.m.map(([point, marks, keywords]) => ({ point, marks, keywords }));
      q.maxMarks = q.marking.reduce((a, m) => a + m.marks, 0);
    } else e('bad type');
    out.push(q);
  }
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
writeFileSync(new URL('../data/questions.json', import.meta.url), JSON.stringify({ version: VERIFIED, count: out.length, questions: out }));
const by = k => out.reduce((a, q) => (a[q[k]] = (a[q[k]] || 0) + 1, a), {});
console.log(out.length, 'questions', by('type'), by('difficulty'), by('specialty'));
