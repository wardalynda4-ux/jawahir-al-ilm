// المكي والمدني ومقاصد السور — جواهر العلم
// البيانات كلها محلية: data/surahs.js (معلومات السور) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "makki-progress-v1", LOOK = "makki-look-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  const KIND = { makki: "مكية", madani: "مدنية" };

  // ---------- ما يُحفظ على الجهاز ----------
  function load(key, base) { try { return Object.assign(base, JSON.parse(localStorage.getItem(key))); } catch (e) { return base; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  const progress = load(STORE, { done: {} });
  const look = load(LOOK, { zoom: 100, font: "Naskh" });

  function todayWird() {
    if (SETTINGS.startDate) {
      const days = Math.floor((Date.now() - new Date(SETTINGS.startDate + "T00:00:00")) / 86400000);
      return wirds[Math.max(0, Math.min(wirds.length - 1, days * (SETTINGS.lessonsPerDay || 1)))];
    }
    return wirds.find(w => !progress.done[w.wird]) || wirds[wirds.length - 1];
  }

  // ---------- حجم الخط ونوعه ----------
  const READER = `<div class="reader"><div class="tools">
    <button data-zoom="-1" aria-label="تصغير الخط">أ−</button><output class="zoom"></output><button data-zoom="1" aria-label="تكبير الخط">أ+</button>
    <select class="font" aria-label="نوع الخط"><option value="Naskh">خط النسخ</option><option value="Scheherazade">خط شهرزاد</option><option value="Amiri Local">الخط الأميري</option></select></div></div>`;
  function applyLook() {
    document.documentElement.style.setProperty("--fs", look.zoom / 100);
    document.documentElement.style.setProperty("--reading", `"${look.font}"`);
    document.querySelectorAll(".zoom").forEach(o => o.textContent = look.zoom + "%");
    document.querySelectorAll(".font").forEach(s => s.value = look.font);
    document.querySelectorAll("[data-zoom]").forEach(b => b.disabled = b.dataset.zoom < 0 ? look.zoom <= 80 : look.zoom >= 220);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-zoom]");
    if (!b) return;
    look.zoom = Math.max(80, Math.min(220, look.zoom + 10 * b.dataset.zoom));
    save(LOOK, look); applyLook();
  });
  document.addEventListener("change", e => {
    if (!e.target.matches(".font")) return;
    look.font = e.target.value; save(LOOK, look); applyLook();
  });

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plain = s => String(s).normalize("NFC").replace(/[إأآٱ]/g, "ا").replace(/[\u064B-\u0652]/g, "");
  const name = s => QURAN_SURAH_NAMES[s - 1];
  const ayat = s => QURAN_TEXT[s - 1].length;
  const info = s => SURAHS_INFO[s - 1];
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");
  const kind = s => `<span class="kind ${info(s).type}">${KIND[info(s).type]}</span>`;
  // النص: فقرات، وألفاظ الآيات بين ﴿ ﴾ بخط المصحف
  const text = ps => ps.map(p => `<p>${esc(p).replace(/﴿[^﴾]*﴾/g, m => `<span class="qv${/\u06E1/.test(m) ? " mq" : ""}">${m}</span>`).replace(/\n/g, "<br>")}</p>`).join("");
  const block = (title, ps) => ps && ps.length ? `<section class="card block"><h3>${title}</h3><div class="tafsir">${text(ps)}</div></section>` : "";
  const warn = d => d.note ? `<p class="warn">${esc(d.note)}</p>` : "";
  const SOURCE = `<p class="source">المصدر: الموسوعة القرآنية quranpedia.net. والكتب التي نُقل منها مذكورة في موضعها من النص.</p>`;

  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home");
    const t = todayWird(), done = wirds.filter(w => progress.done[w.wird]).length;
    const pct = Math.round(done * 100 / wirds.length), makki = SURAHS_INFO.filter(x => x.type === "makki").length;
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ورد اليوم</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(place(t))}</div>
        <div class="meta">${t.parts.map(p => (t.parts.length > 1 ? esc(name(p[0])) + " " : "") + kind(p[0])).join(" ")}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>بطاقة لكل سورة: هل هي مكية أو مدنية، وترتيبها في النزول، ومقاصدها، وموضوعاتها، وأسماؤها.</p>
        <div class="stats"><div><b>${makki}</b>سورة مكية</div><div><b>${114 - makki}</b>سورة مدنية</div></div>
        <div class="center"><button class="link" data-order>السور بترتيب النزول</button></div>
        ${SOURCE}
      </section>`;
  }

  // ---------- الورد: السور التي يمر بها ----------
  function viewWird(n) {
    const w = wirds.find(x => x.wird === n);
    if (!w) return viewWirds();
    setTab("wirds", () => viewWirds());
    const next = wirds.find(x => x.wird === n + 1);
    app.innerHTML = `<section class="card hero"><div class="label">الورد ${n}</div><h2>${esc(titleOf(w))}</h2><div class="meta">${esc(place(w))}</div></section>${READER}
      ${w.parts.map(([s, a, b]) => {
        const d = info(s), all = a === 1 && b === ayat(s);
        return `<section class="card surah-card"><header><h2>سورة ${esc(name(s))}</h2>${kind(s)}</header>
          <p class="note">${all ? "السورة كاملة في هذا الورد" : a === 1 ? "تبدأ السورة في هذا الورد" : b === ayat(s) ? "تُختم السورة في هذا الورد" : `الآيات ${a}–${b} من ${ayat(s)}`} · ترتيبها في النزول: ${d.order}</p>
          ${warn(d)}${d.purposes.length ? `<div class="block"><h3>مقاصد السورة</h3><div class="tafsir">${text(d.purposes)}</div></div>` : `<p class="note">لم يذكر المصدر مقاصد هذه السورة.</p>`}
          <div class="center"><button class="link" data-surah="${s}" data-from="${n}">كل معلومات السورة</button></div></section>`;
      }).join("")}
      ${SOURCE}
      <div class="center"><button class="btn ${progress.done[n] ? "ghost" : ""}" id="doneBtn"></button></div>
      ${next ? `<div class="center"><button class="link" data-open="${next.wird}">الورد التالي: ${esc(titleOf(next))}</button></div>` : ""}`;
    const btn = document.getElementById("doneBtn");
    const label = () => { btn.classList.toggle("ghost", !!progress.done[n]); btn.innerHTML = progress.done[n] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد"; };
    btn.addEventListener("click", () => { progress.done[n] = !progress.done[n]; save(STORE, progress); label(); });
    label(); applyLook(); window.scrollTo(0, 0);
  }

  // ---------- بطاقة السورة ----------
  function viewSurah(s, from) {
    setTab(from ? "wirds" : "surahs", from ? () => viewWird(from) : () => viewSurahs());
    const d = info(s);
    app.innerHTML = `<section class="card hero"><div class="label">السورة ${s}</div><h2>سورة ${esc(name(s))}</h2><div class="meta">${kind(s)}</div></section>
      <div class="stats"><div><b>${d.order}</b>ترتيب النزول</div><div><b>${ayat(s)}</b>عدد الآيات</div><div><b>${d.words}</b>عدد الكلمات</div></div>
      ${warn(d)}
      ${READER}
      ${block("مقاصد السورة", d.purposes) || `<section class="card"><p class="note">لم يذكر المصدر مقاصد هذه السورة.</p></section>`}
      ${block("موضوعات السورة", d.topics) || `<section class="card"><p class="note">لم يذكر المصدر موضوعات هذه السورة.</p></section>`}
      ${block("تعريف بالسورة", d.intro)}
      ${block("أسماء السورة", d.names)}
      ${SOURCE}
      ${from ? "" : `<div class="nav2"><button class="link" data-surah="${s - 1}" ${s > 1 ? "" : "hidden"}>&#8594; ${s > 1 ? esc(name(s - 1)) : ""}</button><button class="link" data-surah="${s + 1}" ${s < 114 ? "" : "hidden"}>${s < 114 ? esc(name(s + 1)) : ""} &#8592;</button></div>`}`;
    applyLook(); window.scrollTo(0, 0);
  }

  // ---------- القوائم ----------
  const list = { kind: "", byOrder: false };
  function drawList(placeholder, filter, chips, rows, again) {
    app.innerHTML = `<input class="search" id="search" aria-label="بحث" placeholder="${placeholder}" value="${esc(filter)}">${chips}${rows || `<div class="empty">لا توجد نتائج.</div>`}`;
    const s = document.getElementById("search");
    s.addEventListener("input", () => {
      const pos = s.selectionStart;
      again(s.value);
      const n = document.getElementById("search");
      n.focus(); n.setSelectionRange(pos, pos);
    });
  }
  function viewWirds(filter = "") {
    setTab("wirds");
    const t = todayWird(), f = plain(filter.trim());
    drawList("ابحثي باسم السورة", filter, "", wirds.filter(w => !f || plain(titleOf(w)).includes(f)).map(w => {
      const kinds = [...new Set(w.parts.map(p => info(p[0]).type))];
      return `<div class="lesson-row ${t === w ? "today" : ""}" role="button" tabindex="0" data-open="${w.wird}">
        <div class="wird-num">${w.wird}</div>
        <div class="info"><strong>${esc(titleOf(w))}</strong><small>${esc(place(w))}</small></div>
        ${kinds.map(k => `<span class="kind ${k}">${KIND[k]}</span>`).join("")}
        ${t === w ? `<span class="tag">اليوم</span>` : ""}
        ${progress.done[w.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
      </div>`;
    }).join(""), viewWirds);
  }
  function viewSurahs(filter = "") {
    setTab("surahs");
    const f = plain(filter.trim());
    const chip = (attr, on, label) => `<button ${attr} aria-pressed="${on}">${label}</button>`;
    const chips = `<div class="chips" role="group" aria-label="نوع السور">${chip('data-kind=""', !list.kind, "الكل")}${chip('data-kind="makki"', list.kind === "makki", "المكية")}${chip('data-kind="madani"', list.kind === "madani", "المدنية")}</div>
      <div class="chips" role="group" aria-label="ترتيب السور">${chip('data-by="0"', !list.byOrder, "ترتيب المصحف")}${chip('data-by="1"', list.byOrder, "ترتيب النزول")}</div>`;
    const all = SURAHS_INFO.map((d, k) => ({ s: k + 1, d })).filter(x => (!list.kind || x.d.type === list.kind) && (!f || plain(name(x.s)).includes(f)));
    if (list.byOrder) all.sort((x, y) => x.d.order - y.d.order);
    drawList("ابحثي عن سورة", filter, chips, all.map(({ s, d }) => `
      <div class="lesson-row" role="button" tabindex="0" data-surah="${s}">
        <div class="wird-num">${list.byOrder ? d.order : s}</div>
        <div class="info"><strong>سورة ${esc(name(s))}</strong><small>آياتها ${ayat(s)} · ${list.byOrder ? `رقمها في المصحف ${s}` : `ترتيب نزولها ${d.order}`}</small></div>
        ${kind(s)}
      </div>`).join(""), viewSurahs);
    app.querySelectorAll("[data-kind]").forEach(b => b.addEventListener("click", () => { list.kind = b.dataset.kind; viewSurahs(filter); }));
    app.querySelectorAll("[data-by]").forEach(b => b.addEventListener("click", () => { list.byOrder = b.dataset.by === "1"; viewSurahs(filter); }));
  }

  // ---------- التنقل ----------
  function act(target) {
    const s = target.closest("[data-surah]");
    if (s) return viewSurah(+s.dataset.surah, +s.dataset.from || 0);
    const w = target.closest("[data-open]");
    if (w) return viewWird(+w.dataset.open);
    if (target.closest("[data-order]")) { list.byOrder = true; list.kind = ""; viewSurahs(); window.scrollTo(0, 0); }
  }
  app.addEventListener("click", e => act(e.target));
  app.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); act(e.target); }
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, wirds: () => viewWirds(), surahs: () => viewSurahs() })[t.dataset.view]();
    window.scrollTo(0, 0);
  }));

  // رابط مباشر من بقية الموقع: ‎#36 يفتح السورة، و ‎#wird-7 يفتح الورد
  function route() {
    const h = location.hash.slice(1);
    let m;
    if (/^\d+$/.test(h) && info(+h)) return viewSurah(+h);
    if ((m = /^wird-(\d+)$/.exec(h)) && wirds.some(w => w.wird === +m[1])) return viewWird(+m[1]);
    viewHome();
  }
  window.addEventListener("hashchange", route);
  applyLook();
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
