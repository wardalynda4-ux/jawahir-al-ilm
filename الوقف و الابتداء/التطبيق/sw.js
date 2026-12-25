// يحفظ ملفات التطبيق ليعمل دون إنترنت (عند رفعه على موقع)
const CACHE = "waqf-v8";
const FILES = ["./", "index.html", "style.css", "jawahir-theme.css", "jewel.css", "jewel.svg", "fonts/NotoNaskhArabic-400.woff2", "fonts/NotoNaskhArabic-700.woff2", "app.js", "data/lessons.js", "data/extras.js", "icon.svg", "bg.jpg", "manifest.json", "fonts/AmiriQuran-arabic.woff2", "fonts/UthmanicHafs-v-3.0.ttf"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
});

// الشبكة أولًا حتى تظهر الدروس الجديدة، ثم النسخة المحفوظة عند انقطاع الإنترنت
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
