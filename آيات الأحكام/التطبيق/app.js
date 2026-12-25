// آيات الأحكام — جواهر العلم
// البيانات كلها محلية: data/ahkam.js (فهرس المسائل) و data/nayl و data/sayis (نص الكتابين، ملف لكل سورة) و data/quran-hafs.js، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "ahkam-progress-v1", LOOK = "ahkam-look-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  const issues = AHKAM.map(([s, a, b, topic, title, in_], k) => ({ k, id: `${s}-${a}`, s, a, b, topic, title, nayl: !!(in_ & 1), sayis: !!(in_ & 2) }));
  const BOOKS = {
    nayl: { name: "نيل المرام", hint: "شرح مختصر", store: "NAYL",
      source: "النص من «نيل المرام من تفسير آيات الأحكام» لصديق حسن خان القِنَّوجي (ت 1307هـ)، تحقيق محمد حسن إسماعيل وأحمد فريد المزيدي، دار الكتب العلمية، 2003م. الحواشي وتخريج الأحاديث للمحققين." },
    sayis: { name: "السايس", hint: "تفصيل المذاهب وأدلتها", store: "SAYIS",
      source: "النص من «تفسير آيات الأحكام»، أصله مذكرات أملاها أساتذة التفسير في الجامع الأزهر وهذّبها الشيخ محمد علي السايس (ت 1396هـ)، تحقيق ناجي سويدان، المكتبة العصرية، 2002م. الحواشي وتخريج الأحاديث للمحقق." }
  };

  // ---------- ما يُحفظ على الجهاز ----------
  function load(key, base) { try { return Object.assign(base, JSON.parse(localStorage.getItem(key))); } catch (e) { return base; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  const progress = load(STORE, { done: {} });
  const look = load(LOOK, { zoom: 100, font: "Naskh", book: "nayl" });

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
  const plain = s => String(s).normalize("NFC").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F2\u0640]/g, "");
  const name = s => QURAN_SURAH_NAMES[s - 1];
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");
  const range = (a, b) => a === b ? `الآية ${a}` : b === a + 1 ? `الآيتان ${a} و${b}` : `الآيات ${a}–${b}`;
  const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
  const count = n => plural(n, "مسألة واحدة", "مسألتان", "مسائل", "مسألة");
  const where = q => `سورة ${name(q.s)} · ${range(q.a, q.b)}`;
  // علامات النص: ألفاظ الآيات بين E000 و E001، والحاشية بين علامتي E002، والخط الغليظ بين E003 و E004
  const rich = t => esc(t).replace(/\uE000/g, '<span class="qv">').replace(/\uE001/g, "</span>").replace(/\uE003/g, "<b>").replace(/\uE004/g, "</b>")
    .replace(/(<\/span>\s*)\(([٠-٩]+)\)/g, '$1<span class="num">﴿$2﴾</span>')
    .replace(/\uE002(\d+)\uE002/g, '<button class="fn" data-fn="$1" aria-label="الحاشية $1">($1)</button>');
  const para = t => t[0] === "#" ? `<h3>${rich(t.slice(1))}</h3>` : t[0] === "%" ? `<p class="verse">${rich(t.slice(1))}</p>` : `<p>${rich(t)}</p>`;
  const ayatText = (s, a, b) => { let h = ""; for (let i = a; i <= b; i++) h += `${esc(QURAN_TEXT[s - 1][i - 1])} <span class="num">﴿${i}﴾</span> `; return h; };
  const NOTE = `<p class="note">الأقوال هنا أقوال العلماء كما نقلها الكتابان، وللفتوى في مسألة بعينها يُرجع إلى أهل العلم.</p>`;

  const inWird = w => w.parts.flatMap(([s, a, b]) => issues.filter(q => q.s === s && q.a <= b && q.b >= a));

  // نص كل سورة في ملف مستقل يُحمَّل عند الحاجة
  const waiting = {};
  function text(book, s) {
    const key = BOOKS[book].store, have = window[key] && window[key][s];
    if (have) return Promise.resolve(have);
    const src = `data/${book}/${String(s).padStart(3, "0")}.js`;
    return waiting[src] || (waiting[src] = new Promise((ok, bad) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = () => ok(window[key][s]);
      el.onerror = () => { delete waiting[src]; el.remove(); bad(new Error(src)); };
      document.head.append(el);
    }));
  }

  function setTab(view, back) {
    shown = null;
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home");
    const t = todayWird(), done = wirds.filter(w => progress.done[w.wird]).length, qs = inWird(t);
    const pct = Math.round(done * 100 / wirds.length);
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ورد اليوم</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(place(t))}</div>
        <div class="meta">${qs.length ? `آيات الأحكام فيه: ${count(qs.length)}` : "لم يذكر الكتابان في هذا الورد آية من آيات الأحكام"}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>الآيات التي تُستنبط منها الأحكام الشرعية في العبادات والأسرة والمعاملات والآداب، مع شرحها من كتابين: «نيل المرام» وشرحه مختصر، و«تفسير آيات الأحكام» للسايس وفيه أقوال المذاهب وأدلتها.</p>
        <div class="stats"><div><b>${issues.length}</b>مسألة</div><div><b>${issues.reduce((n, q) => n + q.b - q.a + 1, 0)}</b>آية</div><div><b>${wirds.filter(w => inWird(w).length).length}</b>وردًا فيه أحكام</div></div>
        <button class="link" data-intro="1">مقدمة صاحب «نيل المرام»</button>
        <p class="note">عناوين المسائل وتوزيعها على الأبواب من إعداد الموقع للتيسير، وليست من الكتابين.</p>
        ${NOTE}
        <p class="source">${esc(BOOKS.nayl.source)}</p>
        <p class="source">${esc(BOOKS.sayis.source)}</p>
        <p class="source">النسخة الرقمية للكتابين من الموسوعة القرآنية quranpedia.net.</p>
      </section>`;
  }

  // ---------- الورد ----------
  function viewWird(n) {
    const w = wirds.find(x => x.wird === n);
    if (!w) return viewWirds();
    setTab("wirds", () => viewWirds());
    const list = inWird(w), next = wirds.find(x => x.wird === n + 1), later = wirds.find(x => x.wird > n && inWird(x).length);
    app.innerHTML = `<section class="card hero"><div class="label">الورد ${n}</div><h2>${esc(titleOf(w))}</h2><div class="meta">${esc(place(w))}</div><div class="meta">${list.length ? count(list.length) : ""}</div></section>
      ${list.length ? READER + list.map(q => `<section class="card issue">
        <h2>${esc(q.title)}</h2>
        <p class="note">${esc(where(q))} · ${esc(AHKAM_TOPICS[q.topic])}</p>
        <div class="ayat"><p>${ayatText(q.s, q.a, q.b)}</p></div>
        <div class="open">${Object.keys(BOOKS).filter(b => q[b]).map(b => `<button class="link" data-issue="${q.id}" data-book="${b}" data-from="${n}">${BOOKS[b].name}: ${BOOKS[b].hint}</button>`).join("")}</div>
      </section>`).join("") : `<section class="card"><p>لم يذكر الكتابان في هذا الورد آية من آيات الأحكام.</p>${later ? `<p>أقرب ورد بعده فيه أحكام: <button class="link" data-open="${later.wird}">الورد ${later.wird} · ${esc(titleOf(later))}</button></p>` : ""}</section>`}
      <div class="center"><button class="btn" id="doneBtn"></button></div>
      ${next ? `<div class="center"><button class="link" data-open="${next.wird}">الورد التالي: ${esc(titleOf(next))}</button></div>` : ""}`;
    const btn = document.getElementById("doneBtn");
    const label = () => { btn.classList.toggle("ghost", !!progress.done[n]); btn.innerHTML = progress.done[n] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد"; };
    btn.addEventListener("click", () => { progress.done[n] = !progress.done[n]; save(STORE, progress); label(); });
    label(); applyLook(); window.scrollTo(0, 0);
  }

  // ---------- المسألة ----------
  let shown = null;   // ما يُعرض الآن، حتى لا يُكتب نص تأخر تحميله فوق صفحة أخرى
  function unitHtml(u, i, q, book) {
    const all = (u.n || []).map((n, k) => `<p>(${k + 1}) ${esc(n)}</p>`).join("");
    const [p1, p2] = u.g;
    return `<section class="card" data-unit="${i}">
      ${u.a !== q.a || u.b !== q.b ? `<p class="unit-h">${range(u.a, u.b)}</p>` : ""}
      ${u.i ? `<details class="notes"><summary>مقدمة السورة في الكتاب</summary><div class="tafsir">${u.i.map(para).join("")}</div></details>` : ""}
      <div class="tafsir">${u.p.map(para).join("")}</div>
      <p class="note">${book === "nayl" ? "«نيل المرام»" : "«تفسير آيات الأحكام»"}، ص ${p1 === p2 ? p1 : `${p1}–${p2}`}</p>
      ${all ? `<details class="notes"><summary>الحواشي والتخريج (${u.n.length})</summary>${all}</details>` : ""}
    </section>`;
  }
  function viewIssue(id, book, from) {
    const q = issues.find(x => x.id === id);
    if (!q) return viewTopics();
    if (!q[book]) book = q[look.book] ? look.book : q.nayl ? "nayl" : "sayis";
    setTab(from ? "wirds" : "topics", from ? () => viewWird(from) : () => viewTopics("", q.topic));
    const list = from ? inWird(wirds.find(w => w.wird === from)) : issues.filter(x => x.topic === q.topic);
    const k = list.indexOf(q), prev = list[k - 1], next = list[k + 1];
    const link = (x, t) => x ? `<button class="link" data-issue="${x.id}" data-from="${from || 0}">${t}</button>` : "<span></span>";
    app.innerHTML = `<section class="card hero"><div class="label">${esc(AHKAM_TOPICS[q.topic])}</div><h2>${esc(q.title)}</h2><div class="meta">${esc(where(q))}</div></section>
      ${READER}
      <section class="card ayat-card"><div class="ayat"><p>${ayatText(q.s, q.a, q.b)}</p></div></section>
      <div class="chips" role="group" aria-label="الكتاب">${Object.entries(BOOKS).map(([b, x]) => `<button data-switch="${b}" aria-pressed="${b === book}" ${q[b] ? "" : "disabled"}>${x.name}${q[b] ? "" : " (لم يذكرها)"}</button>`).join("")}</div>
      <div id="body"><p class="empty">جارٍ فتح النص…</p></div>
      <p class="source">${esc(BOOKS[book].source)}</p>${NOTE}
      <div class="nav2">${link(prev, `&#8594; ${esc(prev && prev.title)}`)}${link(next, `${esc(next && next.title)} &#8592;`)}</div>`;
    app.querySelectorAll("[data-switch]").forEach(b => b.addEventListener("click", () => { look.book = b.dataset.switch; save(LOOK, look); viewIssue(id, look.book, from); }));
    applyLook(); window.scrollTo(0, 0);
    const me = shown = {};
    text(book, q.s).then(units => {
      if (shown !== me) return;
      const mine = units.filter(u => u.a <= q.b && u.b >= q.a);
      const body = document.getElementById("body");
      body.innerHTML = mine.map((u, i) => unitHtml(u, i, q, book)).join("");
      // الضغط على رقم الحاشية يفتحها تحت فقرتها
      body.addEventListener("click", e => {
        const b = e.target.closest("[data-fn]");
        if (!b) return;
        const p = b.closest("p, h3"), n = b.dataset.fn, open = p.nextElementSibling;
        if (open && open.matches(".pop")) { const same = open.dataset.n === n; open.remove(); if (same) return; }
        const box = document.createElement("div");
        box.className = "notes pop"; box.dataset.n = n;
        const u = mine[b.closest("[data-unit]").dataset.unit];
        box.textContent = `(${n}) ${u.n[n - 1]}`;
        p.after(box);
      });
    }).catch(() => { if (shown === me) document.getElementById("body").innerHTML = `<p class="empty">تعذّر فتح النص. تأكدي من وجود مجلد data كاملًا، أو من الاتصال بالإنترنت، ثم أعيدي المحاولة.</p>`; });
  }
  function viewIntro() {
    setTab("home", () => viewHome());
    app.innerHTML = `<section class="card hero"><div class="label">تمهيد</div><h2>مقدمة صاحب «نيل المرام»</h2></section>${READER}
      <section class="card"><div class="tafsir">${AHKAM_INTRO.map(para).join("")}</div><p class="note">«نيل المرام»، ص 9–10</p></section>`;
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
    drawList("ابحثي باسم السورة أو المسألة", filter, wirds.map(w => ({ w, qs: inWird(w) })).filter(({ w, qs }) => !f || plain(titleOf(w) + " " + qs.map(q => q.title).join(" ")).includes(f)).map(({ w, qs }) => `<div class="lesson-row ${t === w ? "today" : ""}" role="button" tabindex="0" data-open="${w.wird}">
        <div class="wird-num">${w.wird}</div>
        <div class="info"><strong>${esc(titleOf(w))}</strong><small>${esc(place(w))}${qs.length ? `<br>${esc(qs.slice(0, 3).map(q => q.title).join(" · "))}${qs.length > 3 ? ` · و${count(qs.length - 3)} أخرى` : ""}` : ""}</small></div>
        ${t === w ? `<span class="tag">اليوم</span>` : ""}
        ${progress.done[w.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
      </div>`).join(""), viewWirds);
  }
  // البحث يشمل عنوان المسألة وبابها وسورتها ونص آياتها
  const hay = q => q.hay || (q.hay = plain(`${q.title} ${AHKAM_TOPICS[q.topic]} ${name(q.s)}`));
  const ayat = q => q.ayat || (q.ayat = plain(QURAN_TEXT[q.s - 1].slice(q.a - 1, q.b).join(" ")));
  function viewTopics(filter = "", openTopic = -1) {
    setTab("topics");
    const f = plain(filter.trim());
    const found = issues.filter(q => !f || hay(q).includes(f) || (f.length > 2 && ayat(q).includes(f)));
    const row = q => `<div class="lesson-row" role="button" tabindex="0" data-issue="${q.id}">
        <div class="info"><strong>${esc(q.title)}</strong><small>${esc(where(q))} · ${Object.keys(BOOKS).filter(b => q[b]).map(b => BOOKS[b].name).join("، ")}</small></div>
      </div>`;
    drawList("ابحثي بالمسألة أو السورة أو كلمة من الآية", filter, AHKAM_TOPICS.map((t, k) => {
      const v = found.filter(q => q.topic === k);
      return v.length ? `<details class="fold topic" ${f || k === openTopic ? "open" : ""}><summary>${esc(t)}<small>${count(v.length)}</small></summary>${v.map(row).join("")}</details>` : "";
    }).join(""), v => viewTopics(v));
    if (openTopic >= 0) { const d = app.querySelector("details[open]"); if (d) window.scrollTo(0, d.offsetTop - 80); }
  }

  // ---------- التنقل ----------
  function act(target) {
    if (target.closest("[data-intro]")) return viewIntro();
    const q = target.closest("[data-issue]");
    if (q) return viewIssue(q.dataset.issue, q.dataset.book || look.book, +q.dataset.from || 0);
    const w = target.closest("[data-open]");
    if (w) return viewWird(+w.dataset.open);
  }
  app.addEventListener("click", e => act(e.target));
  app.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); act(e.target); }
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    window.scrollTo(0, 0);
    ({ home: viewHome, wirds: () => viewWirds(), topics: () => viewTopics() })[t.dataset.view]();
  }));

  // رابط مباشر من بقية الموقع: ‎#2-222 يفتح المسألة (السورة-الآية)، و ‎#wird-7 يفتح الورد
  function route() {
    const h = location.hash.slice(1), m = /^wird-(\d+)$/.exec(h), a = /^(\d+)-(\d+)$/.exec(h);
    if (m && wirds.some(w => w.wird === +m[1])) return viewWird(+m[1]);
    const q = a && issues.find(x => x.s === +a[1] && x.a <= +a[2] && x.b >= +a[2]);
    if (q) return viewIssue(q.id, look.book, 0);
    viewHome();
  }
  window.addEventListener("hashchange", route);
  applyLook();
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
