// Offline support for the standalone PWA build: app shell + question bank cached.
const CACHE = 'bfq-v12';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/content.js', 'js/engine.js', 'js/store.js', 'js/importer.js', 'js/sound.js',
  'data/questions.json', 'manifest.webmanifest', 'img/chick-neutral.webp', 'img/chick-angry.webp', 'img/chick-suspicious.webp',
  'img/chick-love.webp', 'img/react-angel.webp', 'img/react-heart.webp', 'img/react-cat-hug.webp', 'img/react-devil-tick.webp', 'img/react-sleepy-tea.webp', 'img/react-tired-tea.webp', 'img/react-cat-halo.webp', 'img/react-cross.webp', 'img/react-devil-fail.webp', 'img/react-boba-rage.webp', 'img/react-pole.webp', 'img/react-hatch.webp', 'img/react-nightcap.webp', 'img/react-sunrise.webp', 'img/react-wave-heart.webp', 'img/react-book-nap.webp', 'img/react-zap.webp', 'img/react-halo-tick.webp', 'img/react-book-party.webp', 'img/react-party-cat.webp', 'img/react-devil-paper.webp', 'img/react-fire-sulk.webp', 'img/react-rage-aura.webp', 'img/react-fire-flower.webp', 'img/react-toddler.webp', 'img/react-cat-tick.webp', 'img/react-fuji-cross.webp', 'img/ach-fledgling.webp', 'img/ach-night-shift.webp', 'img/ach-early-bird.webp', 'img/ach-back-again.webp', 'img/ach-bookworm.webp', 'img/ach-not-gentle.webp', 'img/ach-resus.webp', 'img/ach-cardio.webp', 'img/ach-resp.webp', 'img/ach-neuro.webp', 'img/ach-trauma.webp', 'img/ach-tox.webp', 'img/ach-paeds.webp', 'img/ach-og.webp', 'img/ach-flawless.webp', 'img/ach-on-fire.webp', 'img/ach-devoted.webp', 'img/ach-overconfident.webp', 'img/ach-comeback.webp', 'img/ach-phoenix.webp', 'img/ach-knife-down.webp', 'img/ach-chaos.webp', 'img/ach-ghost.webp', 'img/icon-192.png', 'img/icon-512.png', 'img/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Network first (fresh questions when online), cache fallback (offline).
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
