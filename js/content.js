// Static content: specialties, formats and the chick's vocabulary.
export const SPECIALTIES = [
  ['resus', 'Resuscitation & critical care'], ['cardio', 'Cardiology'], ['resp', 'Respiratory medicine'],
  ['neuro', 'Neurology'], ['trauma', 'Trauma'], ['tox', 'Toxicology'], ['paeds', 'Paediatrics'],
  ['og', 'Obstetrics & gynaecology'], ['id', 'Infectious diseases & sepsis'], ['renal', 'Renal & metabolic'],
  ['endo', 'Endocrinology'], ['gi', 'Gastroenterology'], ['env', 'Environmental emergencies'],
  ['msk', 'Musculoskeletal'], ['entoph', 'ENT & ophthalmology'], ['psych', 'Psychiatry'],
  ['proc', 'Emergency procedures'], ['gov', 'Clinical governance & professionalism'],
  ['haemonc', 'Haematology & oncology'], ['derm', 'Dermatology'],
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
// Every feedback line has its own sticker, chosen to match what the line says.
// Lines marked `true` are generic, so the paeds toddler or the late-night laptop nap may stand in for their sticker.
const LINE_REACT = {
  "Correct. Don't let it go to your head.": ['halo-tick'],
  'Fine. That one was right.': ['devil-tick'],
  'Look at that. A functioning frontal lobe.': ['book-party'],
  'Correct. The chick lowers the knife. Slightly.': ['cat-tick'],
  'Yes. One step closer to Japan.': ['japan-trip'],
  'Hot. Next.': ['heart'],
  'Look at you, mister. Getting things right.': ['book-party'],
  "Not bad. I'm almost impressed.": ['party-cat'],
  "Right answer. I'm clapping from across the ocean, well done.": ['clap-lithuania'],
  'Wrong. Read the explanation. All of it 🔪.': ['devil-paper', true],
  "No. That's 7,000 USD down the drain in the real exam.": ['fuji-cross'],
  'Wrong. Mister, what are we doing here? 🔪': ['boba-rage', true],
  'Nope. The chick is sharpening the knife.': ['sharpen'],
  'Too much pole, not enough pharmacology?': ['pole'],
  'Boooo. Try again.': ['devil-fail', true],
  'Mister. Please.': ['cross', true],
  "Wrong. That's embarrassing. For both of us.": ['facepalm'],
  'Incorrect. The chick is disappointed.': ['disappointed'],
  'Half marks. Half a FACEM is not a thing.': ['fire-flower', true],
  'Partially right. The examiners are not partially impressed.': ['sleepy-tea', true],
  'Some points. Not enough points. Look at what you missed.': ['book-nap', true],
  "Almost. And almost doesn't get you a fellowship, mister.": ['tired-tea', true],
  'A little more effort, please. 🔪': ['cat-halo', true],
  'Still wrong. We are going to be here all day, mister.': ['slumped'],
  'You got this wrong before. And now. Impressive consistency.': ['rage-aura', true],
  'Same question. Same mistake. Rude.': ['boba-rage', true],
  "Mister, we've discussed this.": ['devil-paper', true],
  'Do I need to get an orange cat to explain it to you?': ['cat-halo'],
  'Same question. Same mistake. The chick is not amused.': ['rage-aura', true],
  'There we go. See? Not a lost cause.': ['rope-climb'],
  'Got it this time. Look at you!': ['you-did-it'],
  'Correct now. Your past self is embarrassed, as they should be.': ['devil-tick'],
  'Finally! The chick can put the knife down.': ['cat-hug'],
  'Hot. We love a redemption arc.': ['angel'],
  // New Year week answer lines
  "Starting the year strong. Suspicious.": ['ny-suspicious'],
  [`That's the energy we're bringing into ${new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear()}.`]: ['ny-sparkler'],
  "You're getting there, mister. Keep going.": ['ny-stairs'],
  "Look at you, learning things and everything. ❤️": ['ny-learning'],
  "New year, same mistakes. We should probably work on that.": ['ny-same-mistakes'],
  "Mister. We literally just started the year.": ['ny-jan1'],
  "Not the fresh start I had in mind.": ['ny-fizzled'],
  "The chick's resolution was to be more patient. You're making it difficult.": ['ny-patient'],
  "Resolution: get it right. Achieved.": ['ny-foam-finger'],
  "Can we pretend that one happened last year?": ['ny-same-mistakes'],
  // Christmas week answer lines
  "A Christmas miracle! Correct.": ['xmas-trophy'],
  "Correct. Consider this your tiny festive applause.": ['xmas-party'],
  "Ho ho ho. Someone has been paying attention.": ['xmas-party'],
  "Santa saw that. He's disappointed, mister.": ['xmas-naughty-list'],
  "Coal. Straight into the stocking.": ['xmas-coal'],
  "I asked Santa for better answers. He said that's your responsibility.": ['xmas-grumpy-lights'],
};
const stickerFor = line => R((LINE_REACT[line] || ['heart'])[0]);
// Pick a feedback line and its matching sticker. A missed paeds question gets the crying toddler,
// and 12–5am misses may get the laptop nap, but only with a generic line so the picture never contradicts the words.
export function feedbackPick(kind, lines, q) {
  // Holiday answer lines are limited time, so they take 70% of answers while they last.
  const holiday = xmasWeek() ? XMAS_LINES[kind] : nyWeek() ? NY_LINES[kind] : null;
  if (holiday && Math.random() < SEASONAL_SHARE) lines = holiday;
  const good = kind === 'correct' || kind === 'improved';
  let special = null;
  if (!good && q?.specialty === 'paeds') special = 'toddler';
  else if (!good && new Date().getHours() < 5 && Math.random() < .5) special = 'laptop-nap';
  if (special) {
    const generic = lines.filter(l => LINE_REACT[l]?.[1]);
    if (generic.length) return { line: pick(generic), react: R(special) };
  }
  const line = pick(lines);
  return { line, react: xmasSwap(kind, line) || stickerFor(line) };
}
// Christmas week (20-26 Dec): most answers get a Christmas sticker instead, but only where the usual
// sticker is a plain reaction (a tick, a party, a sulk), so the picture still matches the words.
const XMAS_LINES = {
  correct: ['A Christmas miracle! Correct.', 'Correct. Consider this your tiny festive applause.', 'Ho ho ho. Someone has been paying attention.'],
  wrong: ["Santa saw that. He's disappointed, mister.", 'Coal. Straight into the stocking.', "I asked Santa for better answers. He said that's your responsibility."],
};
// New Year week: 31 Dec to 7 Jan. NY_YEAR is the year being welcomed.
export const nyWeek = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() <= 7);
const _d = new Date(), NY_YEAR = _d.getMonth() === 11 ? _d.getFullYear() + 1 : _d.getFullYear();
const NY_LINES = {
  correct: ['Resolution: get it right. Achieved.', 'Starting the year strong. Suspicious.', `That's the energy we're bringing into ${NY_YEAR}.`, "You're getting there, mister. Keep going.", 'Look at you, learning things and everything. ❤️'],
  wrong: ['Can we pretend that one happened last year?', 'New year, same mistakes. We should probably work on that.', 'Mister. We literally just started the year.', 'Not the fresh start I had in mind.', "The chick's resolution was to be more patient. You're making it difficult."],
};
export const xmasWeek = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 20 && d.getDate() <= 26;
const XMAS_KEEP = new Set(['Hot. Next.']); // these keep their usual sticker in Christmas week
const XMAS_GOOD = new Set(['halo-tick', 'devil-tick', 'cat-tick', 'book-party', 'party-cat', 'heart', 'angel', 'cat-hug', 'you-did-it', 'rope-climb']);
// null keeps the usual sticker for that share of answers.
const XMAS = { correct: [null, 'xmas-party', null], improved: ['xmas-trophy'], wrong: ['xmas-cross', 'xmas-cry', 'xmas-grumpy-lights'],
  partial: ['xmas-confused'], rewrong: ['xmas-grumpy-lights', 'xmas-cry'] };
function xmasSwap(kind, line) {
  if (!xmasWeek() || !XMAS[kind]) return null;
  if (XMAS_KEEP.has(line)) return null;
  const [usual, generic] = LINE_REACT[line] || [];
  const x = XMAS_GOOD.has(usual) || generic ? pick(XMAS[kind]) : null;
  return x && R(x);
}
// Results screen stickers in Christmas week.
export const xmasResult = pct => pick(pct >= .75 ? ['xmas-party', 'xmas-trophy', null] : pct >= .5 ? ['xmas-confused', 'xmas-cocoa-mug'] : ['xmas-cry', 'xmas-cross', 'xmas-grumpy-lights']);
export const reaction = (kind, line) => stickerFor(line);

// Stickers for every other line (dashboard, questions you've missed before, paeds, results, screens).
// art(line) returns the image for a line, or null when the line has no sticker of its own.
const LINE_ART = {
  // New Year week dashboard lines
  "New year, new me? Let's start with five questions.": 'ny-five',
  "New year, new me? Let's start with ten questions.": 'ny-five',
  "Your resolution was to study more. The chick has screenshots.": 'ny-screenshots',
  "Another year, another opportunity to develop a normal sleep schedule. Or pass your exam. One thing at a time.": 'ny-laptop-nap',
  "There you are. Shall we make this year count?": 'ny-door',
  "New year, mister. I have a feeling this one's going to be yours. ❤️": 'ny-2027-hug',
  "Another year closer to becoming the doctor you've worked so hard to be.": 'ny-grad',
  "The chick believes in you. Obviously. Let's get to work.": 'ny-foam-finger',
  "Look at that streak! Small steps, big things.": 'ny-stepping-stones',
  "Big dreams require lots of little steps. Here's another one.": 'ny-star',
  "Last day of the year. Finish it with a few questions. Go out on a high.": 'ny-sparkler',
  "Happy New Year, mister. The chick stayed up for this. Don't waste it.": 'ny-laptop-nap',
  "Your exam is this year now, mister. Not next year. This year.": 'ny-jan1',
  "New year, and you've already gone missing. Impressive.": 'door-wait',
  // Christmas week dashboard lines (Christmas stickers, plus the clapping one for "across the ocean")
  "The chick is wearing a hat. You could at least open a question.": 'xmas-grumpy-lights',
  "Christmas Eve study session? Bold. I respect it.": 'xmas-gift-box',
  "Merry Christmas, mister. The knife is down. For today. ❤️": 'xmas-gingerbread',
  "No guilt today. The chick has authorised a festive break.": 'xmas-sweater',
  "Santa says you've earned a day off. Don't make me regret agreeing.": 'xmas-cocoa-mug',
  "Back to work. Santa can't sit your fellowship exam for you.": 'xmas-grumpy-lights',
  "Seven-day streak! Someone's getting a little something under the tree.": 'xmas-present',
  "Your progress is looking suspiciously festive.": 'xmas-tree',
  "Another topic mastered. That's one more present from the chick.": 'xmas-gift-box',
  "A Christmas star earned. Don't spend it all in one place.": 'xmas-trophy',
  "Oh, you're alive. Santa was about to file a missing person report.": 'xmas-missing',
  "The chick has been guarding your unfinished topics. You're welcome.": 'xmas-guard',
  "All I want for Christmas is for you to know your differentials.": 'xmas-ecg-gift',
  "The only thing getting roasted today should be the Christmas dinner.": 'xmas-roast',
  "You have been naughty. Your question accuracy has been noted.": 'xmas-detective',
  "Santa's workshop has elves. Your study plan has excuses.": 'xmas-excuses',
  "Silent night? Not when I whoop your ass for not studying.": 'xmas-slipper',
  "Naughty or nice depends entirely on today's challenge.": 'xmas-detective',
  "All I want for Christmas is you… passing the fellowship. ❤️": 'xmas-present',
  "'Tis the season to be studying. Fa la la la la. 🔪": 'xmas-tree',
  "It's Christmas Eve. Santa is working tonight. So are you, mister.": 'xmas-gift-box',
  "Christmas Eve. Do a few questions, then go and enjoy yourself. The chick insists.": 'xmas-gingerbread',
  "Merry Christmas. Eat well, rest, and maybe answer one question. For the chick.": 'xmas-cocoa-mug',
  "It's Christmas. Even the chick is taking the day off. Mostly. 🎄": 'xmas-stocking-nap',
  "Merry Christmas from across the ocean, mister. ❤️": 'clap-lithuania',
  "Boxing Day. Box up the leftovers and open the question bank.": 'boxing',
  "Food coma? A few questions will wake the brain up, mister.": 'xmas-sweater',
  // dashboard: no questions / procrastination
  'Zero questions answered. Zero. The exam costs 7,000 USD to retake. Time to call grandma or start studying.': 'grandma',
  'So. Are we studying today, or are we just admiring the dashboard?': 'popcorn',
  'Zero questions answered. Zero. Mister, what exactly have you been doing?': 'zero',
  "So we're just looking at the dashboard today or are we doing something?": 'watch',
  'A thousand hobbies and somehow no time for revision. Rude.': 'hobbies',
  'The chick has reviewed your productivity. It is not impressed.': 'report-f',
  'Mister, procrastination is not a hobby. You already have about a thousand.': 'couch',
  'Stop grinding Primogems. Start grinding clinical knowledge.': 'gem-smash',
  'The chick would like to remind you that this is a real-life quest.': 'quest',
  // dashboard: mistakes, streak, doing well, greetings, background
  'Mister, your personal hall of shame needs attention. 🔪': 'dusting',
  "You can't keep avoiding your old mistakes.": 'mirror',
  'Your streak is at risk. Chop chop, mister. 🔪': 'alarm',
  'Look at you. One step closer to Japan.': 'stepping-stones',
  'Not bad, mister. Maybe you do know a thing or two.': 'grad-cap',
  'At this rate, you might actually get to live between Japan and Australia.': 'japan-australia',
  'Hot. Keep going.': 'fan-love',
  "I see you've returned voluntarily. Interesting.": 'reading',
  "I know you've got this, mister. Keep going. ❤️": 'pompoms',
  "I hope you know I'm genuinely rooting for you.": 'foam-finger',
  "Your brain is a muscle. Allegedly. Let's train it.": 'brain-gym',
  "Japan isn't going anywhere. The exam date is, though.": 'calendar',
  // dashboard lines without art of their own: the closest existing sticker
  'Oh, hello stranger. Ready to study?': 'magnifier',
  'Been a while, mister. Care to explain?': 'judge',
  'I thought you got murdered. Now get back to work 🔪': 'crime-scene',
  "So. Have we remembered that we're studying for a fellowship?": 'head-knock',
  "Mister, your exam isn't going to pass itself.": 'sleeves',
  'The chick has checked the calendar. The chick is not impressed.': 'calendar',
  '*Jaws theme*': 'shark',
  'Mister, finish what you started.': 'puzzle',
  'Running away from your responsibilities? Rude.': 'standoff',
  "Come back. We weren't finished.": 'collar-drag',
  'Is this your new hobby? Starting things and disappearing?': 'hobbies',
  'Go to bed, mister. But answer five questions first :p': 'tuck-in',
  'Your personal hall of shame is getting crowded.': 'shame-wall',
  'So many mistakes, so little time.': 'hourglass',
  'Mister, your past self has left you some homework.': 'clipboard',
  'The chick has receipts. All of them.': 'cabinet',
  "Five questions. You've done longer pole sessions than this.": 'pole',
  "You've got time for eight hours of pole but not five questions? Bold statement, mister.": 'pole',
  "Today's challenge is waiting. Do it, coward.": 'cards',
  'A whole week of studying. Who are you, and what have you done with Boris?': 'sunglasses',
  'Three days in a row! Look at you, mister. Proud of you.': 'heart',
  'Your streak is dead. The chick held a small funeral. Start a new one.': 'funeral',
  "You hate paediatrics. Unfortunately, the examiners don't care.": 'toddler',
  'One day, a child will thank you. You will survive.': 'teddy',
  "Mister, they're small. The clinical consequences aren't.": 'grad-baby',
  'Oh, look who decided to show up.': 'watch',
  'Well, well. The doctor is in.': 'doctor-in',
  'Morning, mister. Ready to be academically humbled?': 'tired-tea',
  "Mister! There you are. I've been waiting. Impatiently.": 'door-wait',
  'No funny business today. 🔪': 'sharpen',
  "You have a medical degree. Let's put it to use.": 'grad-cap',
  "The chick thinks you've earned a tea break. After the questions.": 'sleepy-tea',
  "A chick with a knife is watching you. Don't embarrass yourself.": 'third-eye',
  '7,000 USD is a lot of bubble tea in Tokyo. Pass the first time.': 'boba-tokyo',
  "You could be playing Genshin. Instead, you're here. Character development.": 'gem-smash',
  "Look at you. You're one step closer to your dream of living in Japan.": 'japan-trip',
  // questions you've missed before
  "Remember this one? Apparently your brain didn't.": 'head-knock',
  "We've met this question before. It did not go well for you.": 'handshake',
  'Mister, last time you lost. Again?': 'scoreboard',
  'Oh, this one. Your old enemy.': 'standoff',
  "Let's see if you've learned anything.": 'clipboard',
  'The chick remembers. Do you?': 'cabinet',
  // paediatrics (question screen and dashboard)
  'Children. Your favourite. Enjoy, mister.': 'baby-handover',
  'Children. Your favourite. Do them anyway.': 'baby-handover',
  'Yes, paediatrics. I know. Terrible news.': 'terrible-news',
  'Small patients, big marks. Deal with it.': 'trophy',
  "Small patients, big marks. Excuses won't help.": 'trophy',
  "Mister, you don't have to like children. You just have to know how to treat them.": 'teddy',
  "Imagine failing because of a question about a toddler. Don't let that happen.": 'grad-baby',
  'The children are not going away. Neither is this question.': 'toddlers',
  // results headlines
  'Look at you. Not bad, mister.': 'slow-clap',
  'Hot. The chick is almost proud.': 'fan-blush',
  'Well, well. Someone has been studying.': 'sunglasses',
  'Japan is getting closer.': 'paper-plane',
  'Not terrible. Not great. We can do better.': 'so-so',
  'Somewhere between competent and concerning.': 'seesaw',
  "Mister, there's room for improvement. Quite a bit of it.": 'tape',
  'Oh dear. Do I need to whoop your ass?': 'sleeves',
  'Mister, what happened here?': 'crime-scene',
  "That's not a score. That's a cry for help.": 'help',
  '7,000 USD, mister. SEVEN THOUSAND.': 'money',
  'Done. The bare minimum has been achieved.': 'done-flag',
  'Five questions down. The chick approves. Temporarily.': 'thumbs-up',
  'Look at you being productive. Weird.': 'magnifier',
  'Daily done. Now go to bed at a normal hour 🔪.': 'tuck-in',
  'No change. Consistency is not always a compliment.': 'two-papers',
  // today's challenge and mistakes screens
  'Same five questions all day. Picked from your weak spots, plus a few surprises.': 'cards',
  'Nothing due today. Look at you being organised.': 'checklist',
  'Nothing on file yet. Suspicious, mister.': 'detective',
  // pop-up messages
  "Wiped. A fresh start. Don't waste it.": 'broom',
  "That doesn't look like a backup from this app.": 'confused',
};
// Lines with a number or name in them.
const ART_PATTERNS = [
  [/sleep-deprived doctor Olympics/, 'podium'],
  [/scores are \d+%\. Rude/, 'red-pen'],
  [/ at \d+%\. Mister, explain yourself/, 'judge'],
  [/ due for revision\. They won't fix themselves/, 'toolbox'],
  [/ unanswered\. Finish what you started/, 'boba-rage'],
  [/ abandoned\. Bold strategy/, 'fire-sulk'],
  [/Your sleep schedule is a crime/, 'laptop-nap'],
  [/ scores are pathetic/, 'tape'],
  [/^It's exam day/, 'pompoms'],
  [/ to the exam\. Sleep, eat/, 'tuck-in'],
  [/ believes in you\. Quietly/, 'foam-finger'],
  [/ a day from now on, mister/, 'calendar'],
  [/ left\. Tick tock/, 'alarm'],
  [/ Plenty of time\. That's what/, 'calendar'],
  [/ to go\. Every question counts/, 'clipboard'],
  [/^The exam has been and gone/, 'cat-hug'],
  [/^When's the exam, mister/, 'calendar'],
  [/^Ten questions today|^Ten questions now|^Ten a day until/, 'cards'],
  [/ in a row\. The chick is shaken/, 'trophy'],
  [/^First question\. FIRST/, 'crime-scene'],
  [/ in a row, then death/, 'fire-sulk'],
  [/correct in three minutes\. New record/, 'podium'],
  [/^Three minutes\. Zero correct/, 'alarm'],
  [/correct in three minutes\. Your best/, 'watch'],
  [/^One wrong answer and it's over/, 'boxing'],
  [/^Three minutes\. As many right answers/, 'alarm'],
];
// The dashboard always shows a sticker: a line's own, or one for the chick's mood.
export const moodArt = mood => R({ angry: 'rage-aura', suspicious: 'cat-halo', love: 'heart' }[mood] || 'heart');
export function art(line) {
  line = (line || '').replace(/^\d+ days in a row\. (?=Look at you\. You're)/, '').replace(/^\d+% overall\. /, '');
  const k = LINE_ART[line] || ART_PATTERNS.find(([re]) => re.test(line || ''))?.[1];
  return k ? R(k) : null;
}

export const pick = a => a[Math.floor(Math.random() * a.length)];
// On ten-question days, drop lines that say "five" (keeps at least one line).
export const forDaily = (lines, n) => { if (n !== 10) return lines; const ok = lines.filter(l => !/\bfive\b/i.test(l)); return ok.length ? ok : lines; };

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
  dailyStart10: ['Ten questions now, mister. The exam is close. No whining.', 'Ten a day until the exam. Picked from your weak spots. Go.'],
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
    'Zero questions answered. Zero. Mister, what exactly have you been doing?',
    'So we\'re just looking at the dashboard today or are we doing something?',
    'A thousand hobbies and somehow no time for revision. Rude.',
    'The chick has reviewed your productivity. It is not impressed.',
    'Mister, procrastination is not a hobby. You already have about a thousand.',
    'Stop grinding Primogems. Start grinding clinical knowledge.',
    'The chick would like to remind you that this is a real-life quest.'], 'angry']);
  // Has studied before, but nothing yet today.
  if (ctx.total > 0 && !ctx.studiedToday && ctx.gap != null && ctx.gap < 3) c.push([5, [
    'So we\'re just looking at the dashboard today or are we doing something?',
    'A thousand hobbies and somehow no time for revision. Rude.',
    'The chick has reviewed your productivity. It is not impressed.',
    'Mister, procrastination is not a hobby. You already have about a thousand.',
    'Stop grinding Primogems. Start grinding clinical knowledge.',
    'The chick would like to remind you that this is a real-life quest.'], 'suspicious']);
  // Nothing for three days or more.
  if (ctx.gap != null && ctx.gap >= 3) c.push([8, [
    'Oh, hello stranger. Ready to study?',
    'Been a while, mister. Care to explain?',
    'I thought you got murdered. Now get back to work 🔪',
    'So. Have we remembered that we\'re studying for a fellowship?',
    'Mister, your exam isn\'t going to pass itself.',
    'The chick has checked the calendar. The chick is not impressed.',
    '*Jaws theme*'], 'angry']);
  if (n > 0) c.push([8, [
    `Mister, you left ${n} question${n > 1 ? 's' : ''} unanswered. Finish what you started. 🔪`,
    `${n} question${n > 1 ? 's' : ''} abandoned. Bold strategy, mister.`,
    'Mister, finish what you started.',
    'Running away from your responsibilities? Rude.',
    'Come back. We weren\'t finished.',
    'Is this your new hobby? Starting things and disappearing?'], 'angry']);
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
  // A lot of mistakes waiting.
  if (ctx.due >= 10) c.push([7, [
    'Your personal hall of shame is getting crowded.',
    'So many mistakes, so little time.',
    'Mister, your past self has left you some homework.',
    'The chick has receipts. All of them.',
    'You can\'t keep avoiding your old mistakes.'], 'suspicious']);
  if (!ctx.dailyDone && ctx.dailyN === 10) c.push([5, [
    'Ten questions today. The exam is close, mister. No whining.',
    'Today\'s challenge is waiting. Do it, coward.'], 'suspicious']);
  else if (!ctx.dailyDone) c.push([5, [
    'Five questions. You\'ve done longer pole sessions than this.',
    'You\'ve got time for eight hours of pole but not five questions? Bold statement, mister.',
    'Today\'s challenge is waiting. Do it, coward.'], 'suspicious']);
  if (ctx.streak >= 7) c.push([6, ['A whole week of studying. Who are you, and what have you done with Boris?'], 'love']);
  else if (ctx.streak >= 3) c.push([6, ['Three days in a row! Look at you, mister. Proud of you.',
    `${ctx.streak} days in a row. Look at you. You're one step closer to your dream of living in Japan.`], 'love']);
  if (ctx.streak === 0 && ctx.total > 0) c.push([6, ['Your streak is dead. The chick held a small funeral. Start a new one.'], 'angry']);
  if (ctx.atRisk) c.push([7, ['Your streak is at risk. Chop chop, mister. 🔪'], 'suspicious']);
  // Praise only when the numbers back it up; the line says which number it's about.
  if (ctx.acc >= 0.75 && ctx.total >= 20) c.push([5, [
    'Look at you. One step closer to Japan.',
    'Not bad, mister. Maybe you do know a thing or two.',
    'At this rate, you might actually get to live between Japan and Australia.',
    'Hot. Keep going.'].map(l => `${Math.round(ctx.acc * 100)}% overall. ${l}`), 'love']);
  if (ctx.paedsWeak) c.push([5, [
    'You hate paediatrics. Unfortunately, the examiners don\'t care.',
    'Small patients, big marks. Excuses won\'t help.',
    'Children. Your favourite. Do them anyway.',
    'Mister, you don\'t have to like children. You just have to know how to treat them.',
    'Imagine failing because of a question about a toddler. Don\'t let that happen.',
    'One day, a child will thank you. You will survive.',
    'Mister, they\'re small. The clinical consequences aren\'t.'], 'angry']);
  // General greetings: on most days these share the bubble with the daily-challenge and streak lines.
  if (ctx.total > 0) c.push([4, [
    'Oh, look who decided to show up.',
    'Well, well. The doctor is in.',
    'Mister! There you are. I\'ve been waiting. Impatiently.',
    'No funny business today. 🔪',
    'You have a medical degree. Let\'s put it to use.',
    'I see you\'ve returned voluntarily. Interesting.',
    'The chick thinks you\'ve earned a tea break. After the questions.',
    'I know you\'ve got this, mister. Keep going. ❤️',
    'I hope you know I\'m genuinely rooting for you.',
    'Your brain is a muscle. Allegedly. Let\'s train it.',
    ...(h >= 5 && h < 12 ? ['Morning, mister. Ready to be academically humbled?'] : [])], 'love']);
  c.push([2, [
    'Mister, procrastination is not a hobby. You already have about a thousand.',
    'A chick with a knife is watching you. Don\'t embarrass yourself.',
    '7,000 USD is a lot of bubble tea in Tokyo. Pass the first time.',
    'You could be playing Genshin. Instead, you\'re here. Character development.',
    'Japan isn\'t going anywhere. The exam date is, though.'], 'suspicious']);
  // Christmas week (20-26 Dec) and New Year week (31 Dec to 7 Jan). These pools are marked seasonal so chooseLine
  // shows them most of the time while they last.
  const s0 = c.length;
  const now = new Date(), mo = now.getMonth() + 1, dd = now.getDate();
  const xw = mo === 12 && dd >= 20 && dd <= 26;
  if (mo === 12 && dd >= 20 && dd <= 23) c.push([5.5, [
    "Naughty or nice depends entirely on today's challenge.",
    "All I want for Christmas is you… passing the fellowship. ❤️",
    "'Tis the season to be studying. Fa la la la la. 🔪"], 'love']);
  if (xw && dd !== 25) c.push([5.5, [
    "All I want for Christmas is for you to know your differentials.",
    "The only thing getting roasted today should be the Christmas dinner.",
    "You have been naughty. Your question accuracy has been noted.",
    "Santa's workshop has elves. Your study plan has excuses.",
    ...(!ctx.studiedToday ? ["Silent night? Not when I whoop your ass for not studying."] : [])], 'suspicious']);
  if (xw && dd !== 25 && ctx.total > 0 && !ctx.studiedToday) c.push([6, ["The chick is wearing a hat. You could at least open a question."], 'suspicious']);
  if (xw && ctx.gap != null && ctx.gap >= 3) c.push([8, [
    "Oh, you're alive. Santa was about to file a missing person report.",
    "The chick has been guarding your unfinished topics. You're welcome."], 'angry']);
  if (xw && ctx.streak >= 7) c.push([6.5, ["Seven-day streak! Someone's getting a little something under the tree."], 'love']);
  if (xw && ctx.streak >= 3) c.push([6, ["Your progress is looking suspiciously festive."], 'love']);
  if (xw && ctx.mastered > 0) c.push([5, ["Another topic mastered. That's one more present from the chick."], 'love']);
  if (xw && ctx.dailyDone) c.push([6, ["A Christmas star earned. Don't spend it all in one place."], 'love']);
  // New Year week (31 Dec to 7 Jan)
  if ((mo === 12 && dd === 31) || (mo === 1 && dd <= 7)) {
    c.push([6, [
      `New year, new me? Let's start with ${ctx.dailyN === 10 ? 'ten' : 'five'} questions.`,
      "Your resolution was to study more. The chick has screenshots.",
    "Another year, another opportunity to develop a normal sleep schedule. Or pass your exam. One thing at a time.",
    "There you are. Shall we make this year count?",
    "New year, mister. I have a feeling this one's going to be yours. ❤️",
    "Another year closer to becoming the doctor you've worked so hard to be.",
    "The chick believes in you. Obviously. Let's get to work."], 'love']);
    if (ctx.streak >= 3) c.push([6, ["Look at that streak! Small steps, big things."], 'love']);
    if (ctx.studiedToday) c.push([5.5, ["Big dreams require lots of little steps. Here's another one."], 'love']);
    if (mo === 12) c.push([7, ["Last day of the year. Finish it with a few questions. Go out on a high."], 'love']);
    if (mo === 1 && dd === 1) c.push([7, ["Happy New Year, mister. The chick stayed up for this. Don't waste it."], 'love']);
    if (mo === 1 && ctx.examDate && +ctx.examDate.slice(0, 4) === now.getFullYear() && ctx.exam > 0) c.push([6.5, ["Your exam is this year now, mister. Not next year. This year."], 'suspicious']);
    if (ctx.gap != null && ctx.gap >= 3) c.push([8, ["New year, and you've already gone missing. Impressive."], 'angry']);
  }
  if (mo === 12 && dd === 24) c.push([7, [
    "It's Christmas Eve. Santa is working tonight. So are you, mister.",
    "Christmas Eve. Do a few questions, then go and enjoy yourself. The chick insists.",
    ...(ctx.studiedToday ? ["Christmas Eve study session? Bold. I respect it."] : [])], 'love']);
  if (mo === 12 && dd === 25) c.push([9, [
    "Merry Christmas. Eat well, rest, and maybe answer one question. For the chick.",
    "It's Christmas. Even the chick is taking the day off. Mostly. 🎄",
    "Merry Christmas from across the ocean, mister. ❤️",
    "Merry Christmas, mister. The knife is down. For today. ❤️",
    "No guilt today. The chick has authorised a festive break.",
    "Santa says you've earned a day off. Don't make me regret agreeing."], 'love']);
  if (mo === 12 && dd === 26) c.push([7, [
    "Boxing Day. Box up the leftovers and open the question bank.",
    "Food coma? A few questions will wake the brain up, mister.",
    "Back to work. Santa can't sit your fellowship exam for you."], 'suspicious']);
  for (let i = s0; i < c.length; i++) c[i][3] = true;
  // Exam countdown
  const e = ctx.exam, days = e === 1 ? '1 day' : `${e} days`;
  if (e === 0) c.push([10, ['It\'s exam day. Breathe. You know more than you think. Go get it, mister. ❤️'], 'love']);
  else if (e > 0 && e <= 7) c.push([8, [
    `${days} to the exam. Sleep, eat, revise your mistakes. Nothing new now.`,
    `${days} left. The chick believes in you. Quietly. With a knife. 🔪`], 'love']);
  else if (e > 7 && e <= 30) c.push([6, [
    `${days} to the exam. Ten questions a day from now on, mister.`,
    `${days} left. Tick tock. 🔪`], 'suspicious']);
  else if (e > 30) c.push([4.5, [
    `${days} to the exam. Plenty of time. That's what they all say.`,
    `${days} to go. Every question counts, mister.`], 'suspicious']);
  else if (e != null && e < 0 && e >= -14) c.push([7, ['The exam has been and gone. How did it go, mister? Set the next date if there is one.'], 'love']);
  if (e == null && ctx.total > 0) c.push([3.5, ['When\'s the exam, mister? Set the date so the chick can count down. 🔪'], 'suspicious']);
  return chooseLine(c, ctx.recent || []);
}

export const SEASONAL_SHARE = 0.7;
function chooseLine(c, recent) {
  // Holiday lines are limited time, so while any apply they get 70% of dashboard opens.
  const seasonal = c.filter(x => x[3]), regular = c.filter(x => !x[3]);
  // Christmas Day (weight 9) takes 90%.
  const share = Math.max(...seasonal.map(x => x[0]), 0) >= 9 ? 0.9 : SEASONAL_SHARE;
  if (seasonal.length && regular.length) return pickFrom(Math.random() < share ? seasonal : regular, recent);
  return pickFrom(c, recent);
}
// Within a group, each line's chance drops by about a third for every point its pool sits below the group's most
// relevant pool, and lines shown recently (newest first) are skipped while there are others to choose from.
function pickFrom(c, recent) {
  const top = Math.max(...c.map(x => x[0]));
  const all = c.filter(x => x[0] >= top - 3).flatMap(([w, lines, mood]) => lines.map(text => ({ text, mood, w: 1.6 ** (w - top) })));
  const seen = new Set(recent);
  let pool = all.filter(x => !seen.has(x.text));
  if (!pool.length) pool = all.filter(x => x.text !== recent[0]);
  if (!pool.length) pool = all;
  let r = Math.random() * pool.reduce((t, x) => t + x.w, 0);
  const hit = pool.find(x => (r -= x.w) < 0) || pool[pool.length - 1];
  return { text: hit.text, mood: hit.mood };
}

// ---------- achievements book ---------------------------------------------------------------
// Each achievement has its own sticker (img/ach-<key>.webp, name banner included), shown only in the
// achievements book and in the popup when it unlocks. `art: false` means its sticker isn't drawn yet:
// the book shows a placeholder until the image is added (see tools/cutout-stickers.py).
// test(c) gets the context from engine.achievementContext(); c.fin is set only when a session just finished,
// c.open only when the dashboard opens. prog(c) returns [have, need] for the progress hint on locked entries.
// January counts from profile.dayCounts (keys are YYYY-MM-DD, values are questions answered that day).
const janKeys = c => Object.keys(c.dayCounts || {}).filter(k => k.startsWith(`${c.year}-01-`) && c.dayCounts[k] > 0);
const janDays = c => janKeys(c).filter(k => +k.slice(8) <= 7).length;
const janTotal = c => janKeys(c).reduce((t, k) => t + c.dayCounts[k], 0);
const festiveSpec = (c, k) => { const x = c.fin.spec?.[k]; return !!x && x.n >= 5 && x.correct / x.n >= 0.8; };
const spec = (key, name, line, art = true) => ({ key, name, group: 'spec', art,
  how: `Score 80% or more over at least 15 ${SPEC[key].toLowerCase()} questions.`,
  test: c => c.spec[key].n >= 15 && c.spec[key].acc >= 0.8, prog: c => [Math.min(c.spec[key].n, 15), 15], line });
export const ACH_GROUPS = [['common', 'Getting started'], ['spec', 'Specialties'], ['rare', 'Rare'], ['festive', 'Festive'], ['newyear', 'New Year'], ['secret', 'Secret']];
export const ACHIEVEMENTS = [
  { key: 'fledgling', name: 'Fledgling', group: 'common', how: 'Finish your first session.', test: c => !!c.fin,
    line: 'First session completed. Look at you, mister. The egg has hatched. Try not to make me regret this.' },
  { key: 'night-shift', name: 'Night Shift', group: 'common', how: 'Finish a session between midnight and 5 am.', test: c => c.fin && c.fin.hour < 5,
    line: 'Studying between midnight and 5 am? Bold choice. Go to bed, mister. 🔪' },
  { key: 'early-bird', name: 'Early Bird', group: 'common', how: 'Finish a session between 5 am and 7 am.', test: c => c.fin && c.fin.hour >= 5 && c.fin.hour < 7,
    line: 'Before 7 am? Mister, who are you and what have you done with Boris?' },
  { key: 'back-again', name: 'Back Again', group: 'common', how: 'Practise three days in a row.', test: c => c.streak >= 3, prog: c => [Math.min(c.streak, 3), 3],
    line: 'Three days in a row. Look at you, actually following through. I\'m almost impressed.' },
  { key: 'bookworm', name: 'Bookworm', group: 'common', how: 'Save 10 questions for revision.', test: c => c.bookmarks >= 10, prog: c => [Math.min(c.bookmarks, 10), 10],
    line: 'Ten questions saved. A personal library of things you didn\'t know.' },
  { key: 'not-gentle', name: 'Not Gentle', group: 'common', how: 'Get five questions wrong in one session.', test: c => c.ses && c.ses.wrong >= 5,
    line: 'Five wrong answers in one session. Five, mister. The chick warned you. Take your sticker and reflect.' },
  spec('resus', 'Code Chick', 'The chick would let you run her arrest. That\'s quite a compliment, mister.'),
  spec('cardio', 'Heart Throb', 'The chick\'s heart just grew.'),
  spec('resp', 'Puff Puff', 'Look at you, keeping everyone breathing. Useful skill, that.'),
  spec('neuro', 'Big Brain', 'A functioning frontal lobe. We love to see it.'),
  spec('trauma', 'Trauma Queen', 'Calm under pressure. Very impressive, mister.'),
  spec('tox', 'Poison Chick', 'Excellent. The chick is slightly concerned about what you\'ll do with this information.'),
  spec('paeds', 'Big Sibling', 'You. Paeds. Mister, I\'m genuinely proud. Don\'t tell anyone.'),
  spec('og', 'Stork Duty', 'The stork has been notified. Try not to look so surprised.'),
  spec('id', 'Germ Hunter', 'The germs are scared. As they should be.'),
  spec('renal', 'Kidney Bean', 'Two kidneys, both impressed.'),
  spec('endo', 'Sugar Rush', 'Endocrinology sorted. Sweet. Literally.'),
  spec('gi', 'Gut Feeling', 'Trust your gut, mister. Apparently it knows what it\'s doing.'),
  spec('env', 'Frostbite', 'Cool. Very cool. You\'ve mastered surviving in Australia.'),
  spec('msk', 'Bone Chick', 'I guess breaking 20 bones did teach you something about BONES.'),
  spec('entoph', 'Eye Spy', 'I don\'t see dead people. All thanks to you, mister!'),
  spec('psych', 'Head Case', 'Let\'s share how our parents traumatised us! You first.'),
  spec('proc', 'Steady Hands', 'Steady hands, mister. The chick is choosing to trust you.'),
  spec('gov', 'Paperwork', 'Nobody likes paperwork. You did it anyway. Character development.'),
  spec('haemonc', 'Blood Bank', 'Clots, cancers and cryo. The chick would let you near her platelets.'),
  spec('derm', 'Thick Skin', 'Rashes sorted. You\'ll need the thick skin for the exam anyway, mister.'),
  { key: 'flawless', name: 'Flawless', group: 'rare', how: 'Score 100% on a session of 20 or more questions.', test: c => c.fin && c.fin.total >= 20 && c.fin.correct === c.fin.total,
    line: 'Fine. FINE. That\'s actually impressive. Don\'t get smug, mister.' },
  { key: 'on-fire', name: 'On Fire', group: 'rare', how: 'Get 15 questions right in a row.', test: c => c.sb.best >= 15, prog: c => [Math.min(c.sb.best, 15), 15],
    line: 'Fifteen correct in a row. Someone call the fire brigade. Actually, no. Let him cook.' },
  { key: 'devoted', name: 'Devoted', group: 'rare', how: 'Keep a 30-day streak.', test: c => c.streak >= 30, prog: c => [Math.min(c.streak, 30), 30],
    line: 'Thirty days straight. Mister, that\'s commitment. You\'ve earned the crown. And possibly a bubble tea.' },
  { key: 'overconfident', name: 'Overconfident', group: 'rare', how: 'Say you\'re certain and get it wrong, five times.', test: c => c.sb.overconf >= 5, prog: c => [Math.min(c.sb.overconf, 5), 5],
    line: '"Certain," he said. Five times. And five times he was wrong. Bold statement, mister. 🔪' },
  { key: 'comeback', name: 'Comeback', group: 'rare', how: 'Get three questions right that you used to get wrong.', test: c => c.sb.improved >= 3, prog: c => [Math.min(c.sb.improved, 3), 3],
    line: 'Three old enemies defeated. See? You can learn from your mistakes. Who knew?' },
  { key: 'phoenix', name: 'Fellowship Phoenix', group: 'rare', how: 'Answer 1,000 questions.', test: c => c.total >= 1000, prog: c => [Math.min(c.total, 1000), 1000],
    line: 'One thousand questions. ONE THOUSAND. Japan is getting closer, mister. Look at you. ❤️' },
  // Festive: only unlockable in the Christmas season (20 Dec to 6 Jan); in season the group moves to the top of the book.
  { key: 'christmas-call', name: 'Christmas Call', group: 'festive', how: 'Finish a session on Christmas Day.',
    test: c => c.fin && c.month === 12 && c.day === 25,
    line: 'Studying on Christmas Day. The chick is moved. Slightly. Now go eat something. 🎄' },
  { key: 'tinsel-trauma', name: 'Tinsel Trauma', group: 'festive', how: 'Score 80% or more on 5+ trauma questions in one session, 20 Dec to 6 Jan.',
    test: c => c.fin && c.festive && festiveSpec(c, 'trauma'),
    line: 'Tangled in tinsel and still nailed the trauma. A Christmas miracle, mister.' },
  { key: 'code-rudolph', name: 'Code Rudolph', group: 'festive', how: 'Get 10 in a row in Sudden death, 20 Dec to 6 Jan.',
    test: c => c.fin && c.festive && c.fin.mode === 'sudden' && c.fin.correct >= 10,
    line: 'Shocked back to life on Christmas. Rudolph is proud. So is the chick. ⚡' },
  { key: 'eggnog-tox', name: 'Eggnog Toxicity', group: 'festive', how: 'Score 80% or more on 5+ toxicology questions in one session, 20 Dec to 6 Jan.',
    test: c => c.fin && c.festive && festiveSpec(c, 'tox'),
    line: 'Eggnog levels within normal limits. Tox knowledge also within normal limits. Merry Christmas, mister.' },
  { key: 'silent-night', name: 'Silent Night', group: 'festive', how: 'Finish a session late at night (10 pm to 5 am) on Christmas Eve or Christmas night.',
    test: c => c.fin && c.month === 12 && ((c.day === 24 && c.fin.hour >= 22) || (c.day === 25 && (c.fin.hour < 5 || c.fin.hour >= 22)) || (c.day === 26 && c.fin.hour < 5)),
    line: 'All is calm, all is bright, and you\'re doing questions at midnight. The chick will allow it. Once. 🔪' },
  // New Year: 31 Dec to 7 Jan, except January Marathon (all of January) and Clean Slate (first session of any year).
  { key: 'fresh-start', name: 'Fresh Start', group: 'newyear', how: 'Finish a session on 1 January.',
    test: c => c.fin && c.month === 1 && c.day === 1,
    line: 'First session of the year, on the first day of the year. The chick approves. Don\'t peak too early. 🎉' },
  { key: 'midnight-countdown', name: 'Midnight Countdown', group: 'newyear', how: 'Finish a session between 11 pm on 31 December and 1 am on 1 January.',
    test: c => c.fin && ((c.month === 12 && c.day === 31 && c.fin.hour >= 23) || (c.month === 1 && c.day === 1 && c.fin.hour < 1)),
    line: 'You welcomed the new year with questions. That\'s either dedication or a cry for help. Happy New Year, mister. 🎆' },
  { key: 'clean-slate', name: 'Clean Slate', group: 'newyear', how: 'Score 80% or more on your first session of the year (5 or more questions).',
    test: c => c.fin && c.fin.firstOfYear && c.fin.total >= 5 && c.fin.correct / c.fin.total >= 0.8,
    line: 'First session of the year and 80% or more. A clean slate, and you didn\'t scribble all over it. Yet.' },
  { key: 'resolution-kept', name: 'Resolution Kept', group: 'newyear', how: 'Study on 5 of the first 7 days of January.',
    test: c => c.month === 1 && janDays(c) >= 5, prog: c => c.month === 1 ? [Math.min(janDays(c), 5), 5] : null,
    line: 'Five days out of seven. A resolution that actually survived the first week. Historic.' },
  { key: 'sparkler', name: 'Sparkler', group: 'newyear', how: 'Get 15 in a row between 1 and 7 January.',
    test: c => c.month === 1 && c.day <= 7 && c.sb.run >= 15,
    line: 'Fifteen in a row. Bright, fast and slightly dangerous. Just like the chick. ✨' },
  { key: 'january-marathon', name: 'January Marathon', group: 'newyear', how: 'Answer 300 questions in January.',
    test: c => c.month === 1 && janTotal(c) >= 300, prog: c => c.month === 1 ? [Math.min(janTotal(c), 300), 300] : null,
    line: 'Three hundred questions in January. Mister. Who ARE you? 🏅' },
  { key: 'knife-down', name: 'Knife Down', group: 'secret', how: 'Open the app on Christmas Day.', test: c => c.open && c.month === 12 && c.day === 25,
    line: 'It\'s Christmas, mister. The knife is down. For today. Merry Christmas. ❤️' },
  { key: 'chaos', name: 'Chaos', group: 'secret', how: 'Press "Surprise me" 10 times.', test: c => c.sb.surprise >= 10,
    line: 'Ten surprises. You really do enjoy making questionable decisions. The chick respects that.' },
  { key: 'ghost', name: 'Ghost Chick', group: 'secret', how: 'Come back after a week or more without practising.', test: c => c.open && c.gap >= 8,
    line: 'Oh. You\'re alive. The chick was starting to think you\'d abandoned us. Sit down, mister. We have work to do. 🔪' },
];
export const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.key, a]));
