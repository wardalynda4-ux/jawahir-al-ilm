// تطبيق إعراب المصحف — جواهر العلم
// البيانات كلها محلية: data/iraab/001–114.js (تُحمَّل عند فتح السورة) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const sheet = document.getElementById("sheet");
  const sheetBody = document.getElementById("sheetBody");
  const STORE = "iraab-progress-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const SAFI = "الجدول في إعراب القرآن الكريم، محمود صافي";
  const DARW = "إعراب القرآن وبيانه، محيي الدين الدرويش";
  const REF = `${SAFI} (الطبعة الثالثة، دار الرشيد ومؤسسة الإيمان)، و${DARW} (الطبعة الرابعة، دار الإرشاد)، عن الموسوعة القرآنية quranpedia.net`;
  const WORDS = QURAN_TEXT.map(s => s.map(a => a.split(" ")));
  const SURAHS = QURAN_SURAH_NAMES.map((n, i) => [n, QURAN_TEXT[i].length]);
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  let fullView = false, book = "u";

  // ---------- حفظ التقدم ----------
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { done: {} }; }
    catch (e) { return { done: {} }; }
  }
  function saveProgress() { try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) {} }
  const progress = loadProgress();

  function todayWird() {
    if (SETTINGS.startDate) {
      const days = Math.floor((Date.now() - new Date(SETTINGS.startDate + "T00:00:00")) / 86400000);
      return wirds[Math.max(0, Math.min(wirds.length - 1, days * (SETTINGS.lessonsPerDay || 1)))];
    }
    return wirds.find(w => !progress.done[w.wird]) || wirds[wirds.length - 1];
  }

  // ---------- طريقة العرض (يُحفظ اختيار القارئة) ----------
  const LOOK = "iraab-look-v1";
  const look = { zoom: 100, font: "Naskh" };
  try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK))); } catch (e) {}
  const READER = document.querySelector(".sheet .reader").outerHTML;
  function applyLook() {
    const root = document.documentElement;
    root.style.setProperty("--fs", look.zoom / 100);
    root.style.setProperty("--reading", `"${look.font}"`);
    document.querySelectorAll(".zoom").forEach(o => o.textContent = look.zoom + "%");
    document.querySelectorAll(".font").forEach(s => s.value = look.font);
    document.querySelectorAll("[data-zoom]").forEach(b => b.disabled = b.dataset.zoom < 0 ? look.zoom <= 80 : look.zoom >= 220);
  }
  function setLook(change) {
    Object.assign(look, change);
    try { localStorage.setItem(LOOK, JSON.stringify(look)); } catch (e) {}
    applyLook();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-zoom]");
    if (b) setLook({ zoom: Math.max(80, Math.min(220, look.zoom + 10 * b.dataset.zoom)) });
  });
  document.addEventListener("change", e => { if (e.target.matches(".font")) setLook({ font: e.target.value }); });

  // ---------- تحميل إعراب السورة ----------
  // IRAAB[السورة] = { u: صافي، d: الدرويش }
  // u: [من آية، إلى آية، الإعراب، الصرف، الحواشي، مواد الإعراب، أحكام الجمل، مواد الصرف، (1 = نقص في النسخة الرقمية)]
  // d: [من آية، إلى آية، الإعراب، المواد]
  // المواد: [بداية النص، نهايته، أول كلمة، آخر كلمة، ...] والكلمات مرقمة من 0 من أول آية في المقطع
  const loading = {};
  function loadSurah(s) {
    if (window.IRAAB && window.IRAAB[s]) return Promise.resolve(window.IRAAB[s]);
    return loading[s] = loading[s] || new Promise((ok, no) => {
      const el = document.createElement("script");
      el.src = `data/iraab/${String(s).padStart(3, "0")}.js`;
      el.onload = () => window.IRAAB && window.IRAAB[s] ? ok(window.IRAAB[s]) : no(new Error("empty " + s));
      el.onerror = () => { delete loading[s]; el.remove(); no(new Error("load " + s)); };
      document.head.appendChild(el);
    });
  }
  const FAIL = `<div class="empty">تعذّر تحميل ملف الإعراب. تأكدي أن مجلد data كامل بجانب التطبيق.</div>`;

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plain = s => String(s).normalize("NFC").replace(/[إأآ]/g, "ا").replace(/[\u064B-\u0652]/g, "");
  const noWaqf = s => s.replace(/[\u06D6-\u06DB\u06DD\u06DE\u06E9]/g, "");
  const name = s => SURAHS[s - 1][0];
  const num = i => `<span class="num">﴿${i}﴾</span>`;
  const range = (a, b) => a === b ? `الآية ${a}` : `الآيات ${a}–${b}`;
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");
  const MARK = /⟦(\d+)⟧/g;
  const rich = t => t.split("\n").filter(x => x.trim()).map(x => `<p>${esc(x).replace(/\(([^()⟦]+)\)/g, "<b>($1)</b>").replace(MARK, "<sup>($1)</sup>")}</p>`).join("");
  function notesHtml(text, notes) {
    const ks = [...text.matchAll(MARK)].map(m => +m[1]).filter(k => notes[k - 1]);
    return ks.length ? `<div class="notes">${ks.map(k => `<p><b>(${k})</b> ${esc(notes[k - 1])}</p>`).join("")}</div>` : "";
  }

  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // نص الآية، وكل كلمة فيها زر
  const ayahHtml = (s, i, on = -1) => WORDS[s - 1][i - 1].map((t, k) =>
    `<span class="w${k === on ? " on" : ""}" role="button" tabindex="0" data-s="${s}" data-a="${i}" data-k="${k}">${esc(t)}</span>`).join(" ") + " " + num(i);

  // المقطع الذي فيه الآية، وترتيب الكلمة داخله
  const unitOf = (list, i) => list.find(u => u[0] <= i && u[1] >= i);
  function indexIn(u, s, i, k) {
    let n = k;
    for (let a = u[0]; a < i; a++) n += WORDS[s - 1][a - 1].length;
    return n;
  }
  function pick(flat, n, first) {
    const out = [];
    for (let j = 0; j < flat.length; j += 4) if (first ? flat[j + 2] === n : flat[j + 2] <= n && flat[j + 3] >= n) out.push([flat[j], flat[j + 1]]);
    return out;
  }
  // صافي قد يذكر الحرف المتصل وحده (الواو، الفاء…) ويترك الكلمة نفسها
  const onlyLetters = t => t.split("\n").every(x => /^و?\((الواو|الفاء|اللام|الباء|الهمزة|السين|الكاف|الهاء|التاء|الياء|الميم|النون|الألف|ها|هم|هما|هنّ|كم|كما|نا)\)/.test(x.trim()));
  const cut = (text, spans) => spans.map(([a, b]) => text.slice(a, b).trim().replace(/[،\s]+$/, "")).join("\n");

  // ---------- لوحة الكلمة ----------
  let cur = null;
  function fullSafi(u) {
    return `<div class="txt">${rich(u[2])}${u[3] ? `<h4 class="sec-h">الصرف</h4>${rich(u[3])}` : ""}</div>${notesHtml(u[2] + u[3], u[4])}`;
  }
  const GAP = `<p class="note">أول إعراب هذه الآية عند صافي ساقط من النسخة الرقمية، ويُنظر في إعراب الدرويش.</p>`;
  async function openWord(s, i, k = -1) {
    cur = [s, i, k];
    let d = null;
    try { d = await loadSurah(s); } catch (e) {}
    if (cur[0] !== s || cur[1] !== i || cur[2] !== k) return;
    app.querySelectorAll(".w.on").forEach(e => e.classList.remove("on"));
    document.getElementById("sheetTitle").textContent = `سورة ${name(s)}، الآية ${i}`;
    let h = `<div class="unit"><p class="ayat">${ayahHtml(s, i, k)}</p></div>`;
    if (!d) h = FAIL;
    else {
      const u = unitOf(d.u, i), v = unitOf(d.d, i);
      let has = false, dText = "";
      if (k >= 0) {
        const el = app.querySelector(`.w[data-s="${s}"][data-a="${i}"][data-k="${k}"]`);
        if (el) el.classList.add("on");
        const n = indexIn(u, s, i, k);
        const main = cut(u[2], pick(u[5], n)), jom = cut(u[2], pick(u[6], n, true)), sarf = cut(u[3], pick(u[7], n));
        dText = v ? cut(v[2], pick(v[3], indexIn(v, s, i, k))) : "";
        has = !!main;
        h += `<p class="word">${esc(noWaqf(WORDS[s - 1][i - 1][k]))}</p>`;
        if (main) h += `<section class="part main"><h3>الإعراب <small>· صافي</small></h3><div class="txt">${rich(main)}</div>${notesHtml(main, u[4])}</section>`;
        if (jom) h += `<section class="part"><h3>إعراب الجملة <small>· صافي</small></h3><div class="txt">${rich(jom)}</div>${notesHtml(jom, u[4])}</section>`;
        if (sarf) h += `<section class="part"><h3>الصرف <small>· صافي</small></h3><div class="txt">${rich(sarf)}</div>${notesHtml(sarf, u[4])}</section>`;
        if (!main && dText) h += `<section class="part main"><h3>الإعراب <small>· الدرويش</small></h3><div class="txt">${rich(dText)}</div><p class="note">لم يُفرد صافي هذه الكلمة بإعراب، فهذا إعراب الدرويش للعبارة التي هي فيها.</p></section>`;
        if (!main && !dText) h += `<p class="note">لم نجد لهذه الكلمة إعرابًا مفردًا في الكتابين. اقرئي إعراب الآية كاملًا.</p>`;
        if (main && dText) h += `<details class="part"${onlyLetters(main) ? " open" : ""}><summary>إعراب الدرويش <small>للعبارة التي فيها الكلمة</small></summary><div class="txt">${rich(dText)}</div></details>`;
      } else h += `<p class="hint">اضغطي على أي كلمة من الآية لقراءة إعرابها.</p>`;
      h += `<details class="part"${k < 0 || (!has && !dText) ? " open" : ""}><summary>${range(u[0], u[1])}: الإعراب كاملًا <small>· صافي</small></summary>${u[8] ? GAP : ""}${fullSafi(u)}</details>`;
    }
    sheetBody.innerHTML = h;
    document.getElementById("prevWord").disabled = !step(-1);
    document.getElementById("nextWord").disabled = !step(1);
    if (!sheet.open) sheet.showModal();
    applyLook();
    sheetBody.scrollTop = 0;
  }
  // الكلمة السابقة أو التالية داخل السورة
  function step(d) {
    let [s, i, k] = cur;
    if (k < 0) k = d > 0 ? -1 : 0;
    k += d;
    if (k < 0) return i > 1 ? [s, i - 1, WORDS[s - 1][i - 2].length - 1] : null;
    if (k >= WORDS[s - 1][i - 1].length) return i < SURAHS[s - 1][1] ? [s, i + 1, 0] : null;
    return [s, i, k];
  }
  const go = d => { const n = step(d); if (n) openWord(...n); };
  document.getElementById("sheetClose").addEventListener("click", () => sheet.close());
  document.getElementById("prevWord").addEventListener("click", () => go(-1));
  document.getElementById("nextWord").addEventListener("click", () => go(1));
  sheet.addEventListener("click", e => { if (e.target === sheet) return sheet.close(); act(e.target); });
  sheet.addEventListener("keydown", keyAct);
  sheet.addEventListener("close", () => app.querySelectorAll(".w.on").forEach(e => e.classList.remove("on")));

  // ---------- عرض الآيات ----------
  function ayatOf(s, a, b) {
    let h = "";
    for (let i = a; i <= b; i++) h += ayahHtml(s, i) + " ";
    return h;
  }
  const mushafHtml = (s, a, b) => `<section class="card mushaf">${ayatOf(s, a, b)}</section>`;
  function fullHtml(d, s, a, b) {
    return d[book].filter(u => u[0] <= b && u[1] >= a).map(u => `<section class="card unit"><p class="ayat">${ayatOf(s, u[0], u[1])}</p>
      ${book === "u" ? (u[8] ? GAP : "") + fullSafi(u) : `<div class="txt">${rich(u[2])}</div>`}</section>`).join("") || `<p class="note">لا يوجد إعراب لهذه الآيات في النسخة الرقمية من هذا الكتاب.</p>`;
  }

  let drawing = 0;
  function viewReading(opts) {
    setTab(opts.tab, opts.back);
    const draw = async () => {
      const mine = ++drawing;
      let data = [];
      if (fullView) {
        try { data = await Promise.all(opts.parts.map(p => loadSurah(p[0]))); } catch (e) { data = null; }
        if (mine !== drawing) return;
      }
      app.innerHTML = `<section class="card hero"><div class="label">${esc(opts.label)}</div><h2>${esc(opts.title)}</h2><div class="meta">${esc(opts.meta)}</div></section>
        <div class="filter">
          <button data-full="0" aria-pressed="${!fullView}">الآيات</button>
          <button data-full="1" aria-pressed="${fullView}">الإعراب كاملًا</button>
        </div>
        ${fullView ? `<div class="filter"><button data-book="u" aria-pressed="${book === "u"}">الجدول، صافي</button><button data-book="d" aria-pressed="${book === "d"}">الدرويش</button></div>` : ""}
        ${READER}
        ${fullView ? "" : `<p class="hint">اضغطي على أي كلمة لقراءة إعرابها.</p>`}
        ${data ? opts.parts.map(([s, a, b], k) => (opts.parts.length > 1 ? `<h2 class="surah-h">سورة ${esc(name(s))}</h2>` : "") + (fullView ? fullHtml(data[k], s, a, b) : mushafHtml(s, a, b))).join("") : FAIL}
        <p class="source">المصدر: ${esc(REF)}.</p>
        ${opts.footer ? opts.footer() : ""}`;
      app.querySelectorAll("[data-full]").forEach(b => b.addEventListener("click", () => { fullView = b.dataset.full === "1"; draw(); }));
      app.querySelectorAll("[data-book]").forEach(b => b.addEventListener("click", () => { book = b.dataset.book; draw(); }));
      applyLook();
      if (opts.bind) opts.bind();
    };
    window.scrollTo(0, 0);
    return draw();
  }

  function viewWird(n) {
    const w = wirds.find(x => x.wird === n);
    if (!w) return viewWirds();
    const next = wirds.find(x => x.wird === n + 1);
    return viewReading({
      tab: "wirds", back: () => viewWirds(), label: `الورد ${n}`, title: titleOf(w), meta: place(w), parts: w.parts,
      footer: () => `<div class="center"><button class="btn ${progress.done[n] ? "ghost" : ""}" id="doneBtn">${progress.done[n] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد"}</button></div>
        ${next ? `<div class="center"><button class="link" data-open="${next.wird}">الورد التالي: ${esc(titleOf(next))}</button></div>` : ""}`,
      bind: () => document.getElementById("doneBtn").addEventListener("click", e => {
        progress.done[n] = !progress.done[n];
        saveProgress();
        e.target.classList.toggle("ghost", progress.done[n]);
        e.target.innerHTML = progress.done[n] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد";
      })
    });
  }
  function viewSurah(s) {
    fullView = false;   // الإعراب الكامل لسورة طويلة ثقيل على الهاتف، فيبدأ العرض بالآيات
    return viewReading({ tab: "surahs", back: () => viewSurahs(), label: "سورة", title: name(s), meta: `عدد الآيات: ${SURAHS[s - 1][1]}`, parts: [[s, 1, SURAHS[s - 1][1]]] });
  }

  // ---------- الرئيسية ----------
  function viewHome() {
    drawing++;
    setTab("home");
    const t = todayWird();
    const done = wirds.filter(w => progress.done[w.wird]).length;
    const pct = Math.round(done * 100 / wirds.length);
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ورد اليوم</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(place(t))}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>إعراب القرآن الكريم كلمة كلمة. الأصل كتاب «الجدول» لمحمود صافي، ومعه الصرف وإعراب الجمل. وما اختصره صافي يظهر فيه إعراب الدرويش للعبارة. النص منقول من الكتابين كما هو، والربط بين الكلمة وإعرابها عمل آلي.</p>
        <div class="stats"><div><b>6236</b>آية</div><div><b>114</b>سورة</div><div><b>${wirds.length}</b>وردًا</div></div>
        <p class="source">المصدر: ${esc(REF)}.</p>
      </section>`;
  }
  // ---------- القوائم ----------
  function listView(tab, placeholder, filter, rows, again) {
    drawing++;
    setTab(tab);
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
    const t = todayWird(), f = plain(filter.trim());
    listView("wirds", "ابحثي باسم السورة", filter, wirds.filter(w => !f || plain(titleOf(w)).includes(f)).map(w => `
      <div class="lesson-row ${t === w ? "today" : ""}" role="button" tabindex="0" data-open="${w.wird}">
        <div class="wird-num">${w.wird}</div>
        <div class="info"><strong>${esc(titleOf(w))}</strong><small>${esc(place(w))}</small></div>
        ${t === w ? `<span class="tag">اليوم</span>` : ""}
        ${progress.done[w.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
      </div>`).join(""), viewWirds);
  }
  function viewSurahs(filter = "") {
    const f = plain(filter.trim());
    listView("surahs", "ابحثي عن سورة", filter, SURAHS.map(([n, c], k) => !f || plain(n).includes(f) ? `
      <div class="lesson-row" role="button" tabindex="0" data-surah="${k + 1}">
        <div class="wird-num">${k + 1}</div>
        <div class="info"><strong>سورة ${esc(n)}</strong><small>عدد الآيات: ${c}</small></div>
      </div>` : "").join(""), viewSurahs);
  }

  // ---------- التنقل ----------
  function act(target) {
    const g = target.closest("[data-k]");
    if (g) return openWord(+g.dataset.s, +g.dataset.a, +g.dataset.k);
    const s = target.closest("[data-surah]");
    if (s) return viewSurah(+s.dataset.surah);
    const w = target.closest("[data-open]");
    if (w) return viewWird(+w.dataset.open);
  }
  app.addEventListener("click", e => act(e.target));
  function keyAct(e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); act(e.target); }
  }
  app.addEventListener("keydown", keyAct);
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, wirds: () => viewWirds(), surahs: () => viewSurahs() })[t.dataset.view]();
    window.scrollTo(0, 0);
  }));

  // رابط مباشر من بقية الموقع: ‎#2:255 يفتح الآية، و ‎#wird-7 يفتح الورد
  async function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let m;
    if ((m = /^(\d+):(\d+)$/.exec(h)) && SURAHS[m[1] - 1] && +m[2] >= 1 && +m[2] <= SURAHS[m[1] - 1][1]) {
      if (sheet.open) sheet.close();
      await viewSurah(+m[1]);
      return openWord(+m[1], +m[2]);
    }
    if ((m = /^wird-(\d+)$/.exec(h)) && wirds.some(w => w.wird === +m[1])) return viewWird(+m[1]);
    viewHome();
  }
  applyLook();
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
