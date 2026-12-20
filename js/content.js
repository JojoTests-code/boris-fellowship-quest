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

// Reaction stickers, shown only beside answer feedback (dashboard and home keep the original chick).
const R = n => `img/react-${n}.webp`;
export const REACT = {
  correct: [R('angel'), R('heart'), R('cat-hug'), R('devil-tick'), R('halo-tick'), R('book-party'), R('party-cat'), R('cat-tick'), R('wave-heart')],
  improved: [R('cat-hug'), R('angel'), R('heart'), R('cat-tick'), R('book-party'), R('wave-heart'), R('sunrise')],
  partial: [R('sleepy-tea'), R('tired-tea'), R('cat-halo'), R('fire-flower'), R('book-nap')],
  wrong: [R('cross'), R('devil-fail'), R('devil-paper'), R('fire-sulk'), R('boba-rage'), R('zap')],
  rewrong: [R('boba-rage'), R('rage-aura'), R('fire-sulk'), R('cross'), R('devil-fail'), R('zap')],
};
// Lines that have their own sticker.
const LINE_REACT = [
  [/pole/i, 'pole'], [/orange cat/i, 'cat-halo'], [/sharpening the knife/i, 'cross'], [/7,000 USD/, 'fuji-cross'],
  [/lowers the knife|closer to Japan/i, 'angel'], [/put the knife down/i, 'cat-hug'],
  [/^Hot\./, 'heart'], [/^Fine\. That one/, 'devil-tick'], [/go to your head/, 'halo-tick'],
  [/frontal lobe|Getting things right/, 'book-party'], [/almost impressed/, 'party-cat'],
  [/Rude\.|not amused/, 'rage-aura'], [/here all day/, 'fire-sulk'], [/^Mister\. Please\./, 'zap'], [/redemption arc/, 'sunrise'],
];
// A missed paediatrics question always gets the crying toddler.
export function reaction(kind, line, q) {
  if (q?.specialty === 'paeds' && kind !== 'correct' && kind !== 'improved') return R('toddler');
  const h = new Date().getHours();
  if (h < 5 && kind !== 'correct' && kind !== 'improved' && Math.random() < .5) return R('nightcap'); // 12–5am: go to bed
  const hit = LINE_REACT.find(([re]) => re.test(line));
  return hit ? R(hit[1]) : pick(REACT[kind]);
}

export const pick = a => a[Math.floor(Math.random() * a.length)];

// Feedback lines
export const Q = {
  correct: [
    'Correct. Don\'t let it go to your head.',
    'Fine. That one was right.',
    'Look at that. A functioning frontal lobe.',
    'Correct. The chick lowers the knife. Slightly.',
    'Yes. One step closer to Japan.',
    'Hot. Next.',
    'Look at you, mister. Getting things right.',
    'Not bad. I\'m almost impressed.',
    'Right answer. I\'m clapping from across the ocean, well done.',
  ],
  wrong: [
    'Wrong. Read the explanation. All of it 🔪.',
    'No. That\'s 7,000 USD down the drain in the real exam.',
    'Wrong. Mister, what are we doing here? 🔪',
    'Nope. The chick is sharpening the knife.',
    'Too much pole, not enough pharmacology?',
    'Boooo. Try again.',
    'Mister. Please.',
    'Wrong. That\'s embarrassing. For both of us.',
    'Incorrect. The chick is disappointed.',
  ],
  partial: [
    'Half marks. Half a FACEM is not a thing.',
    'Partially right. The examiners are not partially impressed.',
    'Some points. Not enough points. Look at what you missed.',
    'Almost. And almost doesn\'t get you a fellowship, mister.',
    'A little more effort, please. 🔪',
  ],
  rewrong: [
    'Still wrong. We are going to be here all day, mister.',
    'You got this wrong before. And now. Impressive consistency.',
    'Same question. Same mistake. Rude.',
    'Mister, we\'ve discussed this.',
    'Do I need to get an orange cat to explain it to you?',
    'Same question. Same mistake. The chick is not amused.',
  ],
  improved: [
    'There we go. See? Not a lost cause.',
    'Got it this time. Look at you!',
    'Correct now. Your past self is embarrassed, as they should be.',
    'Finally! The chick can put the knife down.',
    'Hot. We love a redemption arc.',
  ],
  remember: [
    'Remember this one? Apparently your brain didn\'t.',
    'We\'ve met this question before. It did not go well for you.',
    'Mister, last time you lost. Again?',
    'Oh, this one. Your old enemy.',
    'Let\'s see if you\'ve learned anything.',
    'The chick remembers. Do you?',
  ],
  paeds: [
    'Children. Your favourite. Enjoy, mister.',
    'Yes, paediatrics. I know. Terrible news.',
    'Small patients, big marks. Deal with it.',
    'Mister, you don\'t have to like children. You just have to know how to treat them.',
    'Imagine failing because of a question about a toddler. Don\'t let that happen.',
    'The children are not going away. Neither is this question.',
  ],
  // Results screen headline
  resHigh: ['Look at you. Not bad, mister.', 'Hot. The chick is almost proud.', 'Well, well. Someone has been studying.', 'Japan is getting closer.'],
  resMid: ['Not terrible. Not great. We can do better.', 'Somewhere between competent and concerning.', 'Mister, there\'s room for improvement. Quite a bit of it.'],
  resLow: ['Oh dear. Do I need to whoop your ass?', 'Mister, what happened here?', 'That\'s not a score. That\'s a cry for help.', '7,000 USD, mister. SEVEN THOUSAND.'],
  daily: [
    'Done. The bare minimum has been achieved.',
    'Five questions down. The chick approves. Temporarily.',
    'Look at you being productive. Weird.',
    'Daily done. Now go to bed at a normal hour 🔪.',
  ],
  // Daily challenge screen
  dailyStart: ['Five questions. You\'ve survived eight-hour pole sessions. You\'ll survive this.', 'Same five questions all day. Picked from your weak spots, plus a few surprises.'],
  dailyDone: ['Done for today. The chick is temporarily satisfied.', 'Five down. Go have your bubble tea.'],
  // Mistakes screen
  mistakesDue: n => [`${n} question${n > 1 ? 's are' : ' is'} due. Answers stay hidden until you commit. No cheating, mister.`, 'Your mistakes are back. Don\'t run away this time.'],
  mistakesNone: ['Nothing due today. Look at you being organised.', 'Nothing is due today. You can revise early. The chick respects initiative.'],
  mistakesEmpty: ['Either you\'re brilliant, or you haven\'t done anything yet. Let\'s find out which.', 'Nothing on file yet. Suspicious, mister.'],
};

export const MILESTONES = [
  { key: 'q10', test: s => s.total >= 10, title: '10 questions', text: 'Ten questions. A start. A small, tiny start.' },
  { key: 'q50', test: s => s.total >= 50, title: '50 questions', text: 'Fifty questions. You may now pet one orange cat.' },
  { key: 'q100', test: s => s.total >= 100, title: '100 questions', text: 'One hundred questions. The chick is mildly proud. Do not tell anyone.' },
  { key: 'q250', test: s => s.total >= 250, title: '250 questions', text: 'Two hundred and fifty. That\'s more than your Genshin daily commissions. Probably.' },
  { key: 'q500', test: s => s.total >= 500, title: '500 questions', text: 'Five hundred. Japan is getting closer. Keep going.' },
  { key: 's3', test: s => s.streak >= 3, title: '3-day streak', text: 'Three days in a row. Don\'t get cocky.' },
  { key: 's7', test: s => s.streak >= 7, title: '7-day streak', text: 'A full week. Who are you, and what have you done with Boris?' },
  { key: 's14', test: s => s.streak >= 14, title: '14-day streak', text: 'Two weeks straight. The chick is putting the knife down. For now.' },
  { key: 's30', test: s => s.streak >= 30, title: '30-day streak', text: 'Thirty days. This is what 7,000 USD saved looks like.' },
];

// Context-sensitive dashboard message. ctx comes from engine.dashboardStats().
// Each situation has a weight and a pool of lines; the most relevant situation wins.
export function chickMessage(ctx) {
  const c = []; // [weight, lines, mood]
  const h = new Date().getHours();
  const t = h === 0 ? 'midnight' : h + 'am';
  const n = ctx.unanswered;
  if (ctx.total === 0) c.push([9, [
    'Zero questions answered. Zero. The exam costs 7,000 USD to retake. Time to call grandma or start studying.',
    'So. Are we studying today, or are we just admiring the dashboard?',
    'Zero questions answered. Zero. Mister, what exactly have you been doing?'], 'angry']);
  if (n > 0) c.push([8, [
    `Mister, you left ${n} question${n > 1 ? 's' : ''} unanswered. Finish what you started. 🔪`,
    `${n} question${n > 1 ? 's' : ''} abandoned. Bold strategy, mister.`], 'angry']);
  if (h >= 0 && h < 5) c.push([7, [
    `Mister, it's ${t}. Your sleep schedule is a crime. Do one set and go to bed.`,
    `It's ${t}. Are we studying or auditioning for the sleep-deprived doctor Olympics?`,
    'Go to bed, mister. But answer five questions first :p'], 'suspicious']);
  if (ctx.weakest && ctx.weakest.acc < 0.6) {
    const name = ctx.weakest.name, p = Math.round(ctx.weakest.acc * 100);
    c.push([7, [
      `Your ${name.toLowerCase()} scores are pathetic (${p}%). Let's fix that.`,
      `Your ${name.toLowerCase()} scores are ${p}%. Rude. Let's fix that.`,
      `${name} at ${p}%. Mister, explain yourself.`], 'angry']);
  }
  if (ctx.due > 0) c.push([6, [
    `${ctx.due} mistake${ctx.due > 1 ? 's are' : ' is'} due for revision. They won't fix themselves.`,
    'Mister, your personal hall of shame needs attention. 🔪'], 'suspicious']);
  if (!ctx.dailyDone) c.push([5, [
    'Five questions. You\'ve done longer pole sessions than this.',
    'You\'ve got time for eight hours of pole but not five questions? Bold statement, mister.',
    'Today\'s challenge is waiting. Do it, coward.'], 'suspicious']);
  if (ctx.streak >= 7) c.push([6, ['A whole week of studying. Who are you, and what have you done with Boris?'], 'love']);
  else if (ctx.streak >= 3) c.push([6, ['Three days in a row! Look at you, mister. Proud of you.'], 'love']);
  if (ctx.streak === 0 && ctx.total > 0) c.push([6, ['Your streak is dead. The chick held a small funeral. Start a new one.'], 'angry']);
  if (ctx.atRisk) c.push([7, ['Your streak is at risk. Chop chop, mister. 🔪'], 'suspicious']);
  if (ctx.acc >= 0.75 && ctx.total >= 20) c.push([5, [
    'Look at you. One step closer to Japan.',
    'Not bad, mister. Maybe you do know a thing or two.',
    'At this rate, you might actually get to live between Japan and Australia.',
    'Hot. Keep going.'], 'love']);
  if (ctx.paedsWeak) c.push([5, [
    'You hate paediatrics. Unfortunately, the examiners don\'t care.',
    'Small patients, big marks. Excuses won\'t help.',
    'Children. Your favourite. Do them anyway.',
    'Mister, you don\'t have to like children. You just have to know how to treat them.',
    'Imagine failing because of a question about a toddler. Don\'t let that happen.'], 'angry']);
  c.push([2, [
    'Mister, procrastination is not a hobby. You already have about a thousand.',
    'A chick with a knife is watching you. Don\'t embarrass yourself.',
    '7,000 USD is a lot of bubble tea in Tokyo. Pass the first time.',
    'You could be playing Genshin. Instead, you\'re here. Character development.',
    'Japan isn\'t going anywhere. The exam date is, though.',
    'Look at you. You\'re one step closer to your dream of living in Japan.'], 'suspicious']);
  const top = Math.max(...c.map(x => x[0]));
  const [, lines, mood] = pick(c.filter(x => x[0] >= top - 1));
  return { text: pick(lines), mood };
}
