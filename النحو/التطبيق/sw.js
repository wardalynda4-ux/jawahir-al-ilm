const CACHE = 'nahw-v10';
const ASSETS = [
  './',
  './index.html',
  './style.css', './jawahir-theme.css', './jewel.css', './jewel.svg', './fonts/NotoNaskhArabic-400.woff2', './fonts/NotoNaskhArabic-700.woff2',
  './app.js',
  './data/lessons_level1.js',
  './data/lessons_level2.js',
  './data/encyclopedia.js',
  './data/maps_level1.js',
  './data/cards_level2.js',
  './data/ayat_level2.js',
  './data/steps_level2.js',
  './encyclopedia.js',
  './cards.js',
  './steps.js', './steps.css', './fonts/UthmanicHafs-v-3.0.ttf',
  './icon.svg',
  './manifest.json'
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
