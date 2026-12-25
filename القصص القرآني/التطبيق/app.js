// القصص القرآني — جواهر العلم
// البيانات كلها محلية: data/qasas.js (القصص) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "qasas-progress-v1", LOOK = "qasas-look-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);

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
  const plain = s => String(s).normalize("NFC").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
  const name = s => QURAN_SURAH_NAMES[s - 1];
  const story = id => QASAS.find(q => q.id === id);
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");
  const range = (a, b) => a === b ? `الآية ${a}` : b === a + 1 ? `الآيتان ${a} و${b}` : `الآيات ${a}–${b}`;
  // العدد مع تمييزه: موضع واحد، موضعان، 3 مواضع، 11 موضعًا
  const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
  const places = n => plural(n, "موضع واحد", "موضعان", "مواضع", "موضعًا");
  const hits = (c, s, a, b) => c[0] === s && c[1] <= b && c[2] >= a;
  // ألفاظ الآيات بين ﴿ ﴾ بخط المصحف، وأرقام الحواشي بين علامتين خفيتين
  const rich = t => esc(t).replace(/﴿[^﴾]*﴾/g, m => `<span class="qv${/\u06E1/.test(m) ? " mq" : ""}">${m}</span>`).replace(/\u2063(\d+)\u2063/g, '<sup class="fn">($1)</sup>');
  const SOURCE = `<p class="source">النص من كتاب «قصص القرآن»، وهو مجموع من كتابي الشيخ عبد الرحمن السعدي «تيسير اللطيف المنان» و«تيسير الكريم الرحمن»، إعداد فايز بن سياف السريح، مدار القبس، الطبعة الأولى 1442هـ. النسخة الرقمية من المكتبة الشاملة.</p>`;
  const EXTRA = `<p class="note">هذه القصة ليست في كتاب «قصص القرآن»، ونصها من «تفسير السعدي» عند آياتها.</p>`;

  function notes(p) {
    if (!p.n) return "";
    const body = p.n.map((n, i) => `<p>(${i + 1}) ${rich(n)}</p>`).join("");
    return p.n.join("").length > 400 ? `<details class="notes"><summary>الحاشية</summary>${body}</details>` : `<div class="notes">${body}</div>`;
  }
  const para = p => `<div class="para"><p>${rich(p.t)}</p>${notes(p)}</div>`;
  const pages = ps => {
    const g = ps.filter(p => p.g).flatMap(p => p.g.split("–").map(Number));
    if (!g.length) return "";
    const a = Math.min(...g), b = Math.max(...g);
    return `<p class="note">«قصص القرآن»، ص ${a === b ? a : `${a}–${b}`}</p>`;
  };
  const block = (ps, cls = "") => `<section class="card"><div class="tafsir ${cls}">${ps.map(para).join("")}</div>${pages(ps)}</section>`;
  const ayatText = (s, a, b) => { let h = ""; for (let i = a; i <= b; i++) h += `${esc(QURAN_TEXT[s - 1][i - 1])} <span class="num">﴿${i}﴾</span> `; return h; };
  const ayatCard = (s, a, b) => `<section class="card ayat-card"><p class="where">سورة ${esc(name(s))} · ${range(a, b)}</p><div class="ayat"><p>${ayatText(s, a, b)}</p></div></section>`;
  const ayatFold = (s, a, b) => b - a < 6 ? ayatCard(s, a, b) : `<details class="fold"><summary>الآيات: ${esc(name(s))} ${a}–${b}</summary>${ayatCard(s, a, b)}</details>`;
  const tale = q => q.s.filter(x => !x.f).flatMap(x => x.p);
  const lessons = q => q.s.filter(x => x.f).flatMap(x => x.p);

  // مواضع القصص في ورد، مرتبة بترتيب المصحف
  const inParts = parts => parts.flatMap(([s, a, b]) => QASAS.flatMap(q => q.at.filter(p => p[0] === s && p[1] <= b && p[2] >= a).map(p => ({ q, s, a: Math.max(a, p[1]), b: Math.min(b, p[2]) })))
    .sort((x, y) => x.a - y.a || x.b - y.b));
  const storiesOf = w => [...new Map(inParts(w.parts).map(x => [x.q.id, x.q])).values()];

  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home");
    const t = todayWird(), done = wirds.filter(w => progress.done[w.wird]).length, qs = storiesOf(t);
    const pct = Math.round(done * 100 / wirds.length);
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ورد اليوم</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(place(t))}</div>
        <div class="meta">${qs.length ? esc(qs.map(q => q.t).join(" · ")) : "لا قصة في آيات هذا الورد"}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>قصص الأنبياء والأمم في القرآن وما فيها من فوائد. في كل ورد ما في آياته من القصص، وفي «القصص» كل قصة كاملة مع مواضعها في المصحف.</p>
        <div class="stats"><div><b>${QASAS.length}</b>قصة</div><div><b>${QASAS.reduce((n, q) => n + q.at.length, 0)}</b>موضعًا</div><div><b>${wirds.filter(w => storiesOf(w).length).length}</b>وردًا فيه قصص</div></div>
        <button class="link" data-intro="1">مقدمة في علم القصص</button>
        <p class="note">إذا لم يتكلم الكتاب على آيات موضع من مواضع القصة، عُرض له «تفسير السعدي» وكُتب ذلك فوقه.</p>
        ${SOURCE}
      </section>`;
  }

  // ---------- الورد ----------
  function viewWird(n) {
    const w = wirds.find(x => x.wird === n);
    if (!w) return viewWirds();
    setTab("wirds", () => viewWirds());
    const list = inParts(w.parts), next = wirds.find(x => x.wird === n + 1);
    const seen = new Set();
    const body = list.map(({ q, s, a, b }) => {
      const pick = ps => ps.filter(p => (p.c || []).some(c => hits(c, s, a, b)) && !seen.has(p) && seen.add(p));
      const t = pick(tale(q)), f = pick(lessons(q)), m = t.length || f.length ? [] : pick(q.m || []);
      return `<div class="story-h"><h2>${esc(q.t)}</h2><button class="link" data-story="${q.id}" data-from="${n}">القصة كاملة</button></div>
        ${ayatFold(s, a, b)}
        ${q.x ? EXTRA : ""}${t.length ? block(t) : ""}
        ${m.length ? `<h3 class="group-h"><span class="gem"></span> من «تفسير السعدي» لهذه الآيات</h3>${block(m)}` : ""}
        ${f.length ? `<details class="fold" ${t.length ? "" : "open"}><summary>فوائد من هذه الآيات</summary>${block(f, "fawaid")}</details>` : ""}`;
    }).join("");
    const later = wirds.find(x => x.wird > n && storiesOf(x).length);
    app.innerHTML = `<section class="card hero"><div class="label">الورد ${n}</div><h2>${esc(titleOf(w))}</h2><div class="meta">${esc(place(w))}</div></section>
      ${list.length ? READER + body : `<section class="card"><p>لا قصة في آيات هذا الورد.</p>${later ? `<p>أقرب ورد بعده فيه قصص: <button class="link" data-open="${later.wird}">الورد ${later.wird} · ${esc(storiesOf(later).map(q => q.t).join("، "))}</button></p>` : ""}</section>`}
      ${SOURCE}
      <div class="center"><button class="btn" id="doneBtn"></button></div>
      ${next ? `<div class="center"><button class="link" data-open="${next.wird}">الورد التالي: ${esc(titleOf(next))}</button></div>` : ""}`;
    const btn = document.getElementById("doneBtn");
    const label = () => { btn.classList.toggle("ghost", !!progress.done[n]); btn.innerHTML = progress.done[n] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد"; };
    btn.addEventListener("click", () => { progress.done[n] = !progress.done[n]; save(STORE, progress); label(); });
    label(); applyLook(); window.scrollTo(0, 0);
  }

  // ---------- القصة ----------
  function viewStory(id, from, part = "tale") {
    const q = story(id);
    if (!q) return viewStories();
    setTab(from ? "wirds" : "stories", from ? () => viewWird(from) : () => viewStories());
    const f = lessons(q), k = QASAS.indexOf(q), prev = QASAS[k - 1], next = QASAS[k + 1];
    const parts = [["tale", "القصة"], ...(f.length ? [["lessons", "الفوائد"]] : []), ["ayat", "الآيات"]];
    const body = part === "lessons" ? block(f, "fawaid")
      : part === "ayat" ? `<p class="hint">مواضع القصة في المصحف: ${places(q.at.length)}</p>${q.at.map(([s, a, b]) => ayatCard(s, a, b)).join("")}`
      : (q.x ? EXTRA : "") + block(tale(q));
    app.innerHTML = `<section class="card hero"><div class="label">${q.k === "n" ? "قصص الأنبياء" : "قصص القرآن"}</div><h2>${esc(q.t)}</h2><div class="meta">${places(q.at.length)} في المصحف${f.length ? " · مع فوائدها" : ""}</div></section>
      ${READER}
      <div class="chips" role="group" aria-label="أقسام القصة">${parts.map(([v, t]) => `<button data-part="${v}" aria-pressed="${v === part}">${t}</button>`).join("")}</div>
      ${body}${q.x ? "" : SOURCE}
      ${from ? "" : `<div class="nav2">${prev ? `<button class="link" data-story="${prev.id}">&#8594; ${esc(prev.t)}</button>` : "<span></span>"}${next ? `<button class="link" data-story="${next.id}">${esc(next.t)} &#8592;</button>` : ""}</div>`}`;
    app.querySelectorAll("[data-part]").forEach(b => b.addEventListener("click", () => viewStory(id, from, b.dataset.part)));
    applyLook(); window.scrollTo(0, 0);
  }
  function viewIntro() {
    setTab("home", () => viewHome());
    app.innerHTML = `<section class="card hero"><div class="label">تمهيد</div><h2>مقدمة في علم القصص</h2><div class="meta">للشيخ محمد بن صالح العثيمين، كما نقلها مُعِدّ الكتاب</div></section>${READER}
      <section class="card"><div class="tafsir">${QASAS_INTRO.map(p => p.h ? `<h3 class="group-h">${esc(p.h)}</h3>` : para(p)).join("")}</div>${pages(QASAS_INTRO)}</section>${SOURCE}`;
    applyLook(); window.scrollTo(0, 0);
  }

  // ---------- القوائم ----------
  function drawList(placeholder, filter, rows, again) {
    app.innerHTML = `<input class="search" id="search" aria-label="بحث" placeholder="${placeholder}" value="${esc(filter)}">${rows || `<div class="empty">لا توجد نتائج.</div>`}`;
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
    drawList("ابحثي باسم السورة أو القصة", filter, wirds.map(w => ({ w, qs: storiesOf(w) })).filter(({ w, qs }) => !f || plain(titleOf(w) + " " + qs.map(q => q.t).join(" ")).includes(f)).map(({ w, qs }) => `<div class="lesson-row ${t === w ? "today" : ""}" role="button" tabindex="0" data-open="${w.wird}">
        <div class="wird-num">${w.wird}</div>
        <div class="info"><strong>${esc(titleOf(w))}</strong><small>${esc(place(w))}${qs.length ? `<br>${esc(qs.map(q => q.t).join(" · "))}` : ""}</small></div>
        ${t === w ? `<span class="tag">اليوم</span>` : ""}
        ${progress.done[w.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
      </div>`).join(""), viewWirds);
  }
  // البحث في القصص يشمل عناوينها ونصها
  const hay = {};
  const textOf = q => hay[q.id] || (hay[q.id] = plain(q.s.flatMap(x => x.p).map(p => p.t).join(" ")));
  function viewStories(filter = "") {
    setTab("stories");
    const f = plain(filter.trim());
    const found = QASAS.map((q, k) => ({ q, k, byName: !f || plain(q.t).includes(f) })).filter(x => x.byName || (f.length > 2 && textOf(x.q).includes(f)));
    const row = ({ q, k, byName }) => `<div class="lesson-row" role="button" tabindex="0" data-story="${q.id}">
        <div class="wird-num">${k + 1}</div>
        <div class="info"><strong>${esc(q.t)}</strong><small>${places(q.at.length)} · ${esc([...new Set(q.at.map(p => name(p[0])))].slice(0, 4).join("، "))}${new Set(q.at.map(p => p[0])).size > 4 ? "…" : ""}${byName ? "" : " · الكلمة في نص القصة"}</small></div>
      </div>`;
    const group = (kind, title) => { const v = found.filter(x => x.q.k === kind); return v.length ? `<h3 class="group-h"><span class="gem"></span> ${title}</h3>${v.map(row).join("")}` : ""; };
    drawList("ابحثي باسم القصة أو بكلمة منها", filter, group("n", "قصص الأنبياء") + group("q", "قصص أخرى"), viewStories);
  }

  // ---------- التنقل ----------
  function act(target) {
    if (target.closest("[data-intro]")) return viewIntro();
    const s = target.closest("[data-story]");
    if (s) return viewStory(s.dataset.story, +s.dataset.from || 0);
    const w = target.closest("[data-open]");
    if (w) return viewWird(+w.dataset.open);
  }
  app.addEventListener("click", e => act(e.target));
  app.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); act(e.target); }
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, wirds: () => viewWirds(), stories: () => viewStories() })[t.dataset.view]();
    window.scrollTo(0, 0);
  }));

  // رابط مباشر من بقية الموقع: ‎#nuh يفتح القصة، و ‎#wird-7 يفتح الورد
  function route() {
    const h = location.hash.slice(1);
    const m = /^wird-(\d+)$/.exec(h);
    if (m && wirds.some(w => w.wird === +m[1])) return viewWird(+m[1]);
    if (h && story(h)) return viewStory(h);
    viewHome();
  }
  window.addEventListener("hashchange", route);
  applyLook();
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
