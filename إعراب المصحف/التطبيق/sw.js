// يحفظ ملفات التطبيق ليعمل دون إنترنت (عند رفعه على موقع)
const CACHE = "iraab-v3";
const FILES = ["./", "index.html", "style.css", "jawahir-theme.css", "jewel.css", "jewel.svg", "app.js", "data/quran-hafs.js", "icon.svg", "fonts/AmiriQuran-arabic.woff2", "fonts/UthmanicHafs-v-3.0.ttf", "fonts/NotoNaskhArabic-400.woff2", "fonts/NotoNaskhArabic-700.woff2", "fonts/ScheherazadeNew-400.woff2", "fonts/ScheherazadeNew-700.woff2", "fonts/Amiri-400.woff2", "fonts/Amiri-700.woff2", "manifest.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("iraab-") && k !== CACHE).map(k => caches.delete(k)))));
});

// ملفات السور (data/iraab) كبيرة، فلا تُحفظ إلا بعد فتح السورة أول مرة
// الشبكة أولًا حتى تظهر الدروس الجديدة، ثم النسخة المحفوظة عند انقطاع الإنترنت
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
