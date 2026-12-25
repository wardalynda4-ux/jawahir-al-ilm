// يحفظ ملفات التطبيق ليعمل دون إنترنت (عند رفعه على موقع)
const CACHE = "ahkam-v3";
const FILES = ["./", "index.html", "style.css", "jawahir-theme.css", "jewel.css", "jewel.svg", "app.js", "data/quran-hafs.js", "data/ahkam.js", "data/nayl/002.js", "data/nayl/003.js", "data/nayl/004.js", "data/nayl/005.js", "data/nayl/006.js", "data/nayl/007.js", "data/nayl/008.js", "data/nayl/009.js", "data/nayl/011.js", "data/nayl/016.js", "data/nayl/017.js", "data/nayl/020.js", "data/nayl/022.js", "data/nayl/024.js", "data/nayl/025.js", "data/nayl/028.js", "data/nayl/047.js", "data/nayl/048.js", "data/nayl/049.js", "data/nayl/053.js", "data/nayl/056.js", "data/nayl/057.js", "data/nayl/058.js", "data/nayl/059.js", "data/nayl/060.js", "data/nayl/062.js", "data/nayl/063.js", "data/nayl/065.js", "data/nayl/066.js", "data/nayl/071.js", "data/nayl/073.js", "data/nayl/074.js", "data/nayl/107.js", "data/nayl/108.js", "data/sayis/001.js", "data/sayis/002.js", "data/sayis/003.js", "data/sayis/004.js", "data/sayis/005.js", "data/sayis/006.js", "data/sayis/007.js", "data/sayis/008.js", "data/sayis/009.js", "data/sayis/016.js", "data/sayis/017.js", "data/sayis/022.js", "data/sayis/024.js", "data/sayis/031.js", "data/sayis/033.js", "data/sayis/034.js", "data/sayis/038.js", "data/sayis/046.js", "data/sayis/047.js", "data/sayis/049.js", "data/sayis/056.js", "data/sayis/058.js", "data/sayis/059.js", "data/sayis/060.js", "data/sayis/062.js", "data/sayis/065.js", "data/sayis/066.js", "data/sayis/073.js", "icon.svg", "fonts/AmiriQuran-arabic.woff2", "fonts/UthmanicHafs-v-3.0.ttf", "fonts/NotoNaskhArabic-400.woff2", "fonts/NotoNaskhArabic-700.woff2", "fonts/ScheherazadeNew-400.woff2", "fonts/ScheherazadeNew-700.woff2", "fonts/Amiri-400.woff2", "fonts/Amiri-700.woff2", "manifest.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("ahkam-") && k !== CACHE).map(k => caches.delete(k)))));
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
