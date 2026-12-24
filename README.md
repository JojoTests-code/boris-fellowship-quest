# Boris's Fellowship Quest

A mobile-first ACEM Fellowship (FACEM) practice app. It has solo practice (SCQ and SAQ), detailed feedback, "Test me on my mistakes" with spaced repetition, a daily five-question challenge, results analytics, and a supervising chick with a knife.

## Live app

**https://jojotests-code.github.io/boris-fellowship-quest/**: no account needed. Progress is saved on the device, in the browser. On iPhone, open the link in Safari, tap Share, then Add to Home Screen; that stops iOS from clearing the data. To move to a new phone, use Question bank → Copy progress backup on the old one and Restore from a backup on the new one.

## Editing the app

Edit any file on github.com: open it, click the pencil, then Commit changes. GitHub Pages redeploys within a minute or two, and Boris gets the change the next time he opens the app with a connection.

- The chick's lines are in `js/content.js`, with the sticker each one shows: `LINE_REACT` for answer feedback, `LINE_ART` for everything else.
- Questions live in `data/src/*.json`. After editing those, run `node tools/build-questions.mjs` to rebuild `data/questions.json`, or ask Claude to do it.
- You can also add questions without touching code: Question bank → Import, in the app. Imported questions stay on the device that imported them.

Local test: `python3 -m http.server` in this folder, then open http://localhost:8000.

The same files also run as a Claude artifact, where progress syncs to the viewer's Claude account (`js/store.js` detects which mode it's in).

## Files

| Path | What it does |
|---|---|
| `index.html`, `css/app.css` | Shell and styles (palette, celestial theme) |
| `js/app.js` | Views and interaction |
| `js/engine.js` | Selection, marking, spaced repetition, daily challenge, statistics (no DOM code) |
| `js/store.js` | Persistence: local cache plus Claude database sync, with newest-wins merging |
| `js/content.js` | Specialties, the chick's lines, milestones |
| `js/importer.js` | JSON and CSV question import |
| `data/src/*.json` | Question sources in compact authoring format |
| `data/questions.json` | Built bank (`node tools/build-questions.mjs`) |
| `tools/cutout.py` | Rebuilds the transparent mascot images from the originals |
| `tools/cutout-sheet.py` | Cuts reaction stickers out of a sheet of separate stickers (no banners), named in reading order |
| `tools/cutout-stickers.py` | Cuts the achievement stickers (`img/ach-*.webp`) out of the sticker sheets |

## Question bank

There are 123 original practice questions (98 SCQ, 25 SAQ) across all 18 specialties. Each has an explanation, why each wrong option is wrong (SCQ), a points-and-marks marking guide (SAQ), clinical pearls, references and a content-check date. They are labelled in the app as original practice questions. They are **not** past ACEM questions and are not attributed to Rosen's. They were drafted with AI assistance and referenced to the cited guidelines, but **have not been peer-reviewed by a FACEM**. Doses should be checked against current local guidelines.

More questions can be added in either of two ways:
- In the app: Question bank → Import (JSON or CSV; the format is described on that screen). Imported questions sync like progress does.
- In the source: add to `data/src/*.json`, then run `node tools/build-questions.mjs`, which validates and rebuilds.

Set `"source": "past-exam-verified"` only for genuinely verified past exam questions. They get a distinct label.

## Exam date, reports and challenge modes

- **Exam countdown:** tap the link under the date on the dashboard to set the exam date (`profile.examDate`). The chick counts down, and in the last 30 days today's challenge grows from five to ten questions.
- **Reports:** after answering, "Report a problem with this question" saves a note with that question (`stats[id].report`). All reports are listed under Question bank → Reported questions, with a button that copies them, ready to send for fixing.
- **Challenge modes:** Sudden death (single-answer questions until the first wrong answer) and Beat the clock (three minutes, and tapping an option answers it straight away). Bests are kept in `profile.sb.sdBest` and `profile.sb.clockBest`. Both count towards stats, the mistakes queue and achievements.

## Achievements book

There are 46 stickers, each unlocked by a milestone (Dashboard → Open the achievements book). Their definitions, unlock rules and the chick's unlock lines are in `ACHIEVEMENTS` in `js/content.js`. The stickers are used only in the book and in the popup when one unlocks. Unlocked stickers are stored in `profile.milestones` as `a:<key>`, and the counters behind them (Surprise me presses, certain-but-wrong answers, comebacks, longest correct run) in `profile.sb`. Both merge across devices. The "How sure are you?" buttons on SCQs feed the Overconfident sticker.

The five Festive stickers can only be unlocked in the Christmas season (20 December to 6 January, `festive()` in `js/engine.js`), and in season their group moves to the top of the book. Tinsel Trauma and Eggnog Toxicity look at the finished session's own trauma or toxicology answers (`fin.spec`). The six New Year stickers work the same way (31 Dec to 7 Jan; January Marathon runs all January and Clean Slate is the first session of any year). Resolution Kept and January Marathon count from `profile.dayCounts`.

A sheet of separate bannered stickers on a plain background can also be cut with `python3 tools/cutout-sheet.py <sheet> img ach- <key> <key> ...` (keys in reading order). A banner with a small gap under its sticker stays attached.

To redraw or add stickers, save the sheets under the names in `tools/cutout-stickers.py` and run `python3 tools/cutout-stickers.py <sheets folder> img`.

## Spaced repetition

A wrong or partial answer puts the question in box 1 (due tomorrow). Each correct answer moves it up a box: due in 3, then 7, then 14, then 30 days. After that it counts as mastered and leaves the queue. A miss at any point sends it back to box 1. Bookmarked questions always stay in the queue. The queue is ordered overdue first, then by number of misses.

## Phase 2: Examiner Mode (designed for, not built)

- Questions already keep the question (`stem`) separate from the answer guide (`options`/`answer`/`marking`). An examiner view can show the guide while the candidate view shows only the stem.
- Sessions are plain documents (`s_<id>` in the store) holding items, responses, ticks and results. An examiner session adds `examinerNotes`, per-point ticks set by the examiner, and a `role` field.
- For real two-phone sync, use a shared session document under a shared path (e.g. `exams/<code>`), keyed by a short join code. Add db rules so only the two participants write it, and use the Claude `room` capability or `onSnapshot` for live updates. There is no fake multiplayer anywhere in the current build.
