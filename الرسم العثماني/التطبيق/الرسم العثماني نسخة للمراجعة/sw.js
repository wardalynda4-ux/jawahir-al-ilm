// يحفظ ملفات التطبيق ليعمل دون إنترنت (عند رفعه على موقع)
const CACHE = "rasim-v11";
const FILES = ["./", "index.html", "style.css", "jawahir-theme.css", "jewel.css", "jewel.svg", "fonts/NotoNaskhArabic-400.woff2", "fonts/NotoNaskhArabic-700.woff2", "app.js", "data/lessons.js", "data/wird_notes.js", "data/library/index.js", "data/quran-hafs.js", "data/rasm_words.js", "fonts/AmiriQuran-arabic.woff2", "fonts/UthmanicHafs-v-3.0.ttf", "icon.svg", "manifest.json", "bg.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
