// Static content: specialties, formats and the chick's vocabulary.
export const SPECIALTIES = [
  ['resus', 'Resuscitation & critical care'], ['cardio', 'Cardiology'], ['resp', 'Respiratory medicine'],
  ['neuro', 'Neurology'], ['trauma', 'Trauma'], ['tox', 'Toxicology'], ['paeds', 'Paediatrics'],
  ['og', 'Obstetrics & gynaecology'], ['id', 'Infectious diseases & sepsis'], ['renal', 'Renal & metabolic'],
  ['endo', 'Endocrinology'], ['gi', 'Gastroenterology'], ['env', 'Environmental emergencies'],
  ['msk', 'Musculoskeletal'], ['entoph', 'ENT & ophthalmology'], ['psych', 'Psychiatry'],
  ['proc', 'Emergency procedures'], ['gov', 'Clinical governance & professionalism'],
];
export const SPEC = Object.fromEntries(SPECIALTIES);
export const FORMATS = [
  ['scq', 'Single correct answer'], ['saq', 'Short answer'], ['scenario', 'Clinical scenarios'],
  ['rapid', 'Rapid-fire'], ['mixed', 'Mixed'],
];
export const DIFFS = [['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['fellowship', 'Fellowship']];
export const DIFF = Object.fromEntries(DIFFS);
export const COUNTS = [5, 10, 15, 20, 30];
export const TIMERS = [[0, 'Off'], [60, '60 s'], [90, '90 s'], [120, '2 min'], [180, '3 min']];
export const RAPID_SECONDS = 45;

export const CHICK = {
  neutral: 'img/chick-neutral.webp', angry: 'img/chick-angry.webp',
  suspicious: 'img/chick-suspicious.webp', love: 'img/chick-love.webp',
};

export const pick = a => a[Math.floor(Math.random() * a.length)];

// Feedback lines
export const Q = {
  correct: [
    'Correct. Don\'t let it go to your head.',
    'Fine. That one was right.',
    'Look at that. A functioning frontal lobe.',
    'Correct. The chick lowers the knife. Slightly.',
    'Yes. One step closer to Japan.',
    'Right answer. I\'m clapping from across the ocean, well done.',
  ],
  wrong: [
    'Wrong. Read the explanation. All of it.',
    'No. That costs 7,000 USD in the real exam.',
    'Wrong. This isn\'t a gacha, you can\'t pull again for the right answer.',
    'Nope. The chick is sharpening the knife.',
    'Wrong. Too much pole, not enough pharmacology?',
    'Incorrect. Write it down. Then write it down again.',
    'Incorrect. The chick is disappointed.',
  ],
  partial: [
    'Half marks. Half a FACEM is not a thing.',
    'Partially right. The examiners are not partially impressed.',
    'Some points. Not enough points. Look at what you missed.',
  ],
  rewrong: [
    'Still wrong. We are going to be here all day, Boris.',
    'You got this wrong before. And now. Impressive consistency.',
    'Same question. Same mistake. The chick is not amused.',
  ],
  improved: [
    'Improvement! Even the chicken is mildly impressed.',
    'Got it this time. See? Repetition works.',
    'Correct now. Your past self is embarrassed, as they should be.',
  ],
  remember: [
    'Remember this one? Apparently your brain didn\'t.',
    'We\'ve met this question before. It did not go well for you.',
    'Mister, last time you lost. Again?',
  ],
  daily: [
    'Congratulations. You\'ve completed the bare minimum.',
    'Five questions down. The chicken approves. Temporarily.',
    'One day closer to FACEM.',
    'Daily done. Now go to bed at a normal hour. Ha.',
  ],
  paeds: [
    'Children. Your favourite. Do them anyway.',
    'Yes, paediatrics. The examiners love tiny humans even if you don\'t.',
    'Small patients, big marks. Deal with it.',
  ],
};

export const MILESTONES = [
  { key: 'q10', test: s => s.total >= 10, title: '10 questions', text: 'Ten questions. A start. A small, tiny start.' },
  { key: 'q50', test: s => s.total >= 50, title: '50 questions', text: 'Fifty questions. You may now pet one orange cat.' },
  { key: 'q100', test: s => s.total >= 100, title: '100 questions', text: 'One hundred questions. The chick is mildly proud. Do not tell anyone.' },
  { key: 'q250', test: s => s.total >= 250, title: '250 questions', text: 'Two hundred and fifty. That\'s more than your Genshin daily commissions. Probably.' },
  { key: 'q500', test: s => s.total >= 500, title: '500 questions', text: 'Five hundred. Japan is getting closer. Keep going.' },
  { key: 's3', test: s => s.streak >= 3, title: '3-day streak', text: 'Three days in a row. Don\'t get complacent.' },
  { key: 's7', test: s => s.streak >= 7, title: '7-day streak', text: 'A full week. Who are you, and what have you done with Boris?' },
  { key: 's14', test: s => s.streak >= 14, title: '14-day streak', text: 'Two weeks straight. The chick is putting the knife down. For now.' },
  { key: 's30', test: s => s.streak >= 30, title: '30-day streak', text: 'Thirty days. This is what 7,000 USD saved looks like.' },
];

// Context-sensitive dashboard message. ctx comes from engine.dashboardStats().
export function chickMessage(ctx) {
  const c = []; // [weight, text, mood]
  const h = new Date().getHours();
  if (ctx.total === 0) c.push([9, 'Zero questions answered. Zero. The exam costs 7,000 USD to retake. Time to call grandma or start studying.', 'angry']);
  if (ctx.unanswered > 0) c.push([8, `You have ${ctx.unanswered} unanswered question${ctx.unanswered > 1 ? 's' : ''} from your last session. Get your shit together.`, 'angry']);
  if (h >= 0 && h < 5) c.push([7, `It's ${h === 0 ? 'midnight' : h + 'am'}. Your sleep schedule is a crime. Do one set, then sleep.`, 'suspicious']);
  if (ctx.weakest && ctx.weakest.acc < 0.6) c.push([7, `Your ${ctx.weakest.name.toLowerCase()} scores are pathetic (${Math.round(ctx.weakest.acc * 100)}%). Let's fix that.`, 'angry']);
  if (ctx.due > 0) c.push([6, `${ctx.due} mistake${ctx.due > 1 ? 's are' : ' is'} due for revision. They won't fix themselves.`, 'suspicious']);
  if (!ctx.dailyDone) c.push([5, 'Today\'s challenge is waiting. Five questions. You\'ve done longer pole sessions than this.', 'suspicious']);
  if (ctx.streak >= 3) c.push([6, `You've been studying for ${ctx.streak} days straight. If you can do pole for 8 hours, you can do this.`, 'neutral']);
  if (ctx.streak === 0 && ctx.total > 0) c.push([6, 'Your streak is dead. The chick held a small funeral. Start a new one.', 'angry']);
  if (ctx.atRisk) c.push([7, 'Your streak dies at midnight unless you answer something. Chop chop.', 'suspicious']);
  if (ctx.acc >= 0.75 && ctx.total >= 20) c.push([5, 'Look at you. One step closer to living between Japan and Australia.', 'love']);
  if (ctx.paedsWeak) c.push([5, 'Paediatrics is weak. Yes, you dislike children. The examiners don\'t care.', 'angry']);
  c.push([2, 'Look at you. You\'re one step closer to your dream of living in Japan.', 'love']);
  c.push([2, 'Every question you skip is a Genshin pull you didn\'t earn.', 'suspicious']);
  c.push([2, 'An orange cat with one brain cell is watching you from above. Don\'t embarrass yourself.', 'suspicious']);
  c.push([2, 'Procrastination is not a hobby, Boris. You have enough hobbies.', 'angry']);
  c.push([1, '7,000 USD is a lot of bubble tea in Tokyo. Pass the first time.', 'neutral']);
  const top = Math.max(...c.map(x => x[0]));
  const pool = c.filter(x => x[0] >= top - 1);
  const [, text, mood] = pick(pool);
  return { text, mood };
}
