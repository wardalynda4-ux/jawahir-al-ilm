// تطبيق الهدايات والتدبر — جواهر العلم
// البيانات كلها محلية: data/hidayat.js (الهدايات) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const sheet = document.getElementById("sheet");
  const STORE = "hidayat-progress-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const SURAHS = QURAN_SURAH_NAMES.map((n, i) => [n, QURAN_TEXT[i].length]);
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  let fullView = true;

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
  const LOOK = "hidayat-look-v1";
  const look = { zoom: 100, font: "Naskh" };
  try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK))); } catch (e) {}
  const REF = HIDAYAT_META.ref;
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
  let cur = null;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-zoom]");
    if (b) setLook({ zoom: Math.max(80, Math.min(220, look.zoom + 10 * b.dataset.zoom)) });
  });
  document.addEventListener("change", e => { if (e.target.matches(".font")) setLook({ font: e.target.value }); });

  // ---------- الهدايات ----------
  // HIDAYAT[السورة] = [[أول آية، آخر آية، [الهدايات]، الجزء، الصفحة]، …]
  const of = (s, a, b) => (HIDAYAT[s] || []).filter(u => u[0] <= b && u[1] >= a);
  const unitsIn = parts => parts.flatMap(([s, a, b]) => of(s, a, b));
  const countIn = parts => unitsIn(parts).reduce((n, u) => n + u[2].length, 0);
  // العدد مع تمييزه: هداية واحدة، هدايتان، 3 هدايات، 11 هداية
  const counted = n => n === 1 ? "هداية واحدة" : n === 2 ? "هدايتان" : n % 100 >= 3 && n % 100 <= 10 ? `${n} هدايات` : `${n} هداية`;

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plain = s => String(s).normalize("NFC").replace(/[إأآ]/g, "ا").replace(/[\u064B-\u0652]/g, "");
  const name = s => SURAHS[s - 1][0];
  const num = i => `<span class="num">﴿${i}﴾</span>`;
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");

  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // ألفاظ الآيات بين ﴿ ﴾، والأقواس { } في الكتاب للآيات أيضًا
  const rich = p => esc(p).replace(/\{([^{}﴿﴾]*)\}/g, "﴿$1﴾").replace(/﴿([^﴿﴾]*)﴾/g, (m, t) => `<span class="qv">﴿${t.trim()}﴾</span>`);
  const range = ([a, b]) => a === b ? `الآية ${a}` : b === a + 1 ? `الآيتان ${a} و${b}` : `الآيات ${a}–${b}`;

  // ---------- مقطع وهداياته ----------
  // [from, to] حدود الورد أو السورة: ما خرج عنها من آيات المقطع يظهر باهتًا
  function unitHtml(s, u, from, to, cur) {
    const [a, b, list, part, page] = u;
    let ay = "";
    for (let i = a; i <= b; i++) ay += `<span class="${i < from || i > to ? "out" : i === cur ? "cur" : ""}">${esc(QURAN_TEXT[s - 1][i - 1])} ${num(i)}</span> `;
    const text = `<p class="ayat">${ay}</p>`;
    return `${b - a > 7 && !cur ? `<details class="long"><summary>نص الآيات</summary>${text}</details>` : text}
      ${a < from || b > to ? `<p class="note">هذا المقطع في الكتاب أوسع من آيات الورد، فآياته الأخرى باهتة اللون.</p>` : ""}
      <h3>من هداية ${a === b ? "الآية" : b === a + 1 ? "الآيتين" : "الآيات"} <span class="count">${counted(list.length)}</span></h3>
      <ol class="hid">${list.map(t => `<li>${t.split("\n").map((p, k) => `<p${k && /^[•(أبج]/.test(p) && /^(•|\([٠-٩]\)|[أب][-)]|جـ?[-)])/.test(p) ? ' class="sub"' : ""}>${rich(p)}</p>`).join("")}</li>`).join("")}</ol>
      <p class="note">أيسر التفاسير، ج ${part}، ص ${page}</p>`;
  }
  const NONE = `<p class="note">لم يذكر المؤلف هداية خاصة بهذه الآية.</p>`;

  // ---------- لوحة الآية ----------
  function openAyah(s, i) {
    const units = of(s, i, i);
    cur = [s, i, units];
    app.querySelectorAll(".ay.on").forEach(e => e.classList.remove("on"));
    const [lo, hi] = units.length ? [Math.min(...units.map(u => u[0])), Math.max(...units.map(u => u[1]))] : [i, i];
    app.querySelectorAll(`.ay[data-s="${s}"]`).forEach(e => e.classList.toggle("on", +e.dataset.a >= lo && +e.dataset.a <= hi));
    document.getElementById("sheetTitle").textContent = `سورة ${name(s)}، ${range([lo, hi])}`;
    const body = document.getElementById("sheetBody");
    body.innerHTML = units.map(u => `<div class="unit">${unitHtml(s, u, u[0], u[1], u[0] === u[1] ? 0 : i)}</div>`).join("") || `<div class="unit"><p class="ayat">${esc(QURAN_TEXT[s - 1][i - 1])} ${num(i)}</p>${NONE}</div>`;
    cur.push(lo, hi);
    document.getElementById("prevUnit").disabled = lo <= 1;
    document.getElementById("nextUnit").disabled = hi >= SURAHS[s - 1][1];
    if (!sheet.open) sheet.showModal();
    applyLook();
    body.scrollTop = 0;
  }
  document.getElementById("sheetClose").addEventListener("click", () => sheet.close());
  document.getElementById("prevUnit").addEventListener("click", () => openAyah(cur[0], cur[3] - 1));
  document.getElementById("nextUnit").addEventListener("click", () => openAyah(cur[0], cur[4] + 1));
  sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener("close", () => app.querySelectorAll(".ay.on").forEach(e => e.classList.remove("on")));

  // ---------- عرض الآيات ----------
  function mushafHtml(s, a, b) {
    let h = "";
    for (let i = a; i <= b; i++) h += `<span class="ay" role="button" tabindex="0" data-s="${s}" data-a="${i}">${esc(QURAN_TEXT[s - 1][i - 1])} ${num(i)}</span> `;
    return `<section class="card mushaf">${h}</section>`;
  }
  const unitsHtml = (s, a, b) => of(s, a, b).map(u => `<section class="card unit"><p class="hint">${range(u)}</p>${unitHtml(s, u, a, b)}</section>`).join("");

  function viewReading(opts) {
    setTab(opts.tab, opts.back);
    const draw = () => {
      app.innerHTML = `<section class="card hero"><div class="label">${esc(opts.label)}</div><h2>${esc(opts.title)}</h2><div class="meta">${esc(opts.meta)}</div></section>
        <div class="filter">
          <button data-full="1" aria-pressed="${fullView}">الهدايات</button>
          <button data-full="0" aria-pressed="${!fullView}">الآيات</button>
        </div>
        ${READER}
        ${fullView ? "" : `<p class="hint">اضغطي على الآية لقراءة هدايات المقطع الذي هي فيه.</p>`}
        ${opts.parts.map(([s, a, b]) => (opts.parts.length > 1 ? `<h2 class="surah-h">سورة ${esc(name(s))}</h2>` : "") + (fullView ? unitsHtml : mushafHtml)(s, a, b)).join("")}
        <p class="source">المصدر: ${esc(REF)}.</p>
        ${opts.footer ? opts.footer() : ""}`;
      app.querySelectorAll("[data-full]").forEach(b => b.addEventListener("click", () => { fullView = b.dataset.full === "1"; draw(); }));
      applyLook();
      if (opts.bind) opts.bind();
    };
    draw();
    window.scrollTo(0, 0);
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
  const viewSurah = s => viewReading({ tab: "surahs", back: () => viewSurahs(), label: "سورة", title: name(s), meta: `عدد الآيات: ${SURAHS[s - 1][1]}`, parts: [[s, 1, SURAHS[s - 1][1]]] });

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home");
    const t = todayWird();
    const done = wirds.filter(w => progress.done[w.wird]).length;
    const pct = Math.round(done * 100 / wirds.length), n = countIn(t.parts);
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ورد اليوم</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(place(t))}</div>
        <div class="meta">${counted(n)}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>ما ترشد إليه الآيات من إيمان وعمل وأدب، من قسم «من هداية الآيات» في كتاب «أيسر التفاسير» للشيخ أبي بكر الجزائري. نقلنا هذا القسم وحده دون التفسير والحواشي.</p>
        <div class="stats"><div><b>${HIDAYAT_META.items}</b>هداية</div><div><b>${HIDAYAT_META.passages}</b>مقطعًا</div><div><b>${wirds.length}</b>وردًا</div></div>
        <p class="source">المصدر: ${esc(REF)}. النص الرقمي عن ${esc(HIDAYAT_META.via)}، إصدار ${esc(HIDAYAT_META.version)}.</p>
      </section>`;
  }
  // ---------- القوائم ----------
  function listView(tab, placeholder, filter, rows, again) {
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
  function badge(parts) {
    const n = countIn(parts);
    return n ? `<span class="count">${counted(n)}</span>` : "";
  }
  function viewWirds(filter = "") {
    const t = todayWird(), f = plain(filter.trim());
    listView("wirds", "ابحثي باسم السورة", filter, wirds.filter(w => !f || plain(titleOf(w)).includes(f)).map(w => `
      <div class="lesson-row ${t === w ? "today" : ""}" role="button" tabindex="0" data-open="${w.wird}">
        <div class="wird-num">${w.wird}</div>
        <div class="info"><strong>${esc(titleOf(w))}</strong><small>${esc(place(w))}</small></div>
        ${badge(w.parts)}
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
        ${badge([[k + 1, 1, c]])}
      </div>` : "").join(""), viewSurahs);
  }

  // ---------- التنقل ----------
  function act(target) {
    const g = target.closest(".ay");
    if (g) return openAyah(+g.dataset.s, +g.dataset.a);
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
      return openAyah(+m[1], +m[2]);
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
