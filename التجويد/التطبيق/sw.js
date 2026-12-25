const CACHE = 'tajweed-v17';
const FILES = ['./index.html','./style.css', './jawahir-theme.css', './jewel.css', './jewel.svg', './fonts/NotoNaskhArabic-400.woff2', './fonts/NotoNaskhArabic-700.woff2','./app.js','./data/lessons.js','./data/jazariyya.js','./data/library/index.js','./data/videos.js','./data/shawahid.js','./data/sukun-videos.js','./data/fatha-videos.js','./data/damma-videos.js','./data/kasra-videos.js','./shawahid.js','./fonts/UthmanicHafs-v-3.0.ttf','./manifest.json','./icon.svg'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
// حذف النسخ القديمة من الذاكرة المؤقتة حتى تظهر الواجهة الجديدة
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
