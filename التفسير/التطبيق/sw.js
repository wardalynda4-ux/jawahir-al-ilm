// يحفظ ملفات التطبيق ليعمل دون إنترنت (عند رفعه على موقع)
const CACHE = "tafseer-v5";
// ملفات ابن كثير كبيرة (25 م.ب)، فتُحفظ كل سورة عند فتحها أول مرة
const FILES = ["./", "index.html", "style.css", "jawahir-theme.css", "jewel.css", "jewel.svg", "app.js", "data/meta.js", "icon.svg", "fonts/AmiriQuran-arabic.woff2", "fonts/UthmanicHafs-v-3.0.ttf", "fonts/NotoNaskhArabic-400.woff2", "fonts/NotoNaskhArabic-700.woff2", "fonts/ScheherazadeNew-400.woff2", "fonts/ScheherazadeNew-700.woff2", "fonts/Amiri-400.woff2", "fonts/Amiri-700.woff2", "manifest.json",
  ...Array.from({ length: 114 }, (_, i) => `data/saadi/${String(i + 1).padStart(3, "0")}.js`)];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("tafseer-") && k !== CACHE).map(k => caches.delete(k)))));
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
