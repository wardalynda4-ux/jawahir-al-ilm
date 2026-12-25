// تطبيق غريب القرآن — جواهر العلم
// البيانات كلها محلية: data/gharib.js (الكلمات ومعانيها) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const sheet = document.getElementById("sheet");
  const STORE = "gharib-progress-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const SURAHS = QURAN_SURAH_NAMES.map((n, i) => [n, QURAN_TEXT[i].length]);
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  let fullView = false;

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
  const LOOK = "gharib-look-v1";
  const look = { zoom: 100, font: "Naskh" };
  try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK))); } catch (e) {}
  const REF = GHARIB_META.ref;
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

  // ---------- الكلمات ----------
  // GHARIB[السورة][الآية] = [[الكلمة، معناها، أول كلمة في الآية، آخر كلمة]] والترقيم من 0
  const of = (s, a) => (GHARIB[s] || {})[a] || [];
  function countIn(parts) {
    let n = 0;
    for (const [s, a, b] of parts) for (let i = a; i <= b; i++) n += of(s, i).length;
    return n;
  }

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

  // نص الآية وكلماتها الغريبة أزرار
  function ayahHtml(s, i, on) {
    const toks = QURAN_TEXT[s - 1][i - 1].split(" "), own = toks.map(() => -1);
    // إذا دخلت كلمة في عبارة أطول مشروحة فالضغط عليها يفتح معناها هي
    of(s, i).map((x, k) => [x[2], x[3], k]).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).forEach(([a, b, k]) => own.fill(k, a, b + 1));
    let h = "";
    for (let t = 0; t < toks.length;) {
      let e = t + 1;
      while (e < toks.length && own[t] >= 0 && own[e] === own[t]) e++;
      const text = esc(toks.slice(t, e).join(" "));
      h += (own[t] < 0 ? text : `<span class="gh${own[t] === on ? " on" : ""}" role="button" tabindex="0" data-s="${s}" data-a="${i}" data-k="${own[t]}">${text}</span>`) + " ";
      t = e;
    }
    return h + num(i);
  }

  // ---------- لوحة الكلمة ----------
  function openAyah(s, i, k = -1) {
    cur = [s, i];
    app.querySelectorAll(".gh.on").forEach(e => e.classList.remove("on"));
    if (k >= 0) app.querySelectorAll(`.gh[data-s="${s}"][data-a="${i}"][data-k="${k}"]`).forEach(e => e.classList.add("on"));
    document.getElementById("sheetTitle").textContent = `سورة ${name(s)}، الآية ${i}`;
    const body = document.getElementById("sheetBody"), list = of(s, i);
    body.innerHTML = `<div class="unit"><p class="ayat">${ayahHtml(s, i, k)}</p>
      ${list.map(([w, m], n) => `<div class="mean${n === k ? " on" : ""}"><span class="w">${esc(w)}</span><span class="m">${esc(m)}</span></div>`).join("") || NONE}</div>`;
    document.getElementById("prevAyah").disabled = !step(-1);
    document.getElementById("nextAyah").disabled = !step(1);
    if (!sheet.open) sheet.showModal();
    applyLook();
    const on = body.querySelector(".mean.on");
    body.scrollTop = 0;
    if (on) on.scrollIntoView({ block: "nearest" });
  }
  const NONE = `<p class="note">لم يُذكر في «السراج» بيان لكلمات هذه الآية.</p>`;
  // الآية السابقة أو التالية التي فيها كلمات مشروحة
  function step(d) {
    for (let i = cur[1] + d; i >= 1 && i <= SURAHS[cur[0] - 1][1]; i += d) if (of(cur[0], i).length) return i;
    return 0;
  }
  document.getElementById("sheetClose").addEventListener("click", () => sheet.close());
  document.getElementById("prevAyah").addEventListener("click", () => openAyah(cur[0], step(-1)));
  document.getElementById("nextAyah").addEventListener("click", () => openAyah(cur[0], step(1)));
  sheet.addEventListener("click", e => { if (e.target === sheet) return sheet.close(); act(e.target); });
  sheet.addEventListener("keydown", keyAct);
  sheet.addEventListener("close", () => app.querySelectorAll(".gh.on").forEach(e => e.classList.remove("on")));

  // ---------- عرض الآيات ----------
  function mushafHtml(s, a, b) {
    let h = "";
    for (let i = a; i <= b; i++) h += ayahHtml(s, i, -1) + " ";
    return `<section class="card mushaf">${h}</section>`;
  }
  // كل كلمات المقطع مع معانيها
  function wordsHtml(s, a, b) {
    let h = "";
    for (let i = a; i <= b; i++) h += of(s, i).map(([w, m], k) => `<div class="mean" role="button" tabindex="0" data-s="${s}" data-a="${i}" data-k="${k}"><span class="w">${esc(w)}</span><span class="m">${esc(m)}</span>${num(i)}</div>`).join("");
    return `<section class="words">${h || NONE.replace("هذه الآية", "هذه الآيات")}</section>`;
  }

  function viewReading(opts) {
    setTab(opts.tab, opts.back);
    const n = countIn(opts.parts);
    const draw = () => {
      app.innerHTML = `<section class="card hero"><div class="label">${esc(opts.label)}</div><h2>${esc(opts.title)}</h2><div class="meta">${esc(opts.meta)}</div></section>
        <div class="filter">
          <button data-full="0" aria-pressed="${!fullView}">الآيات</button>
          <button data-full="1" aria-pressed="${fullView}">الكلمات ومعانيها</button>
        </div>
        ${READER}
        ${fullView ? "" : `<p class="hint">${n ? `الكلمات التي <span class="legend">تحتها خط ذهبي</span> كلمات غريبة. اضغطي على الكلمة لقراءة معناها.` : "لم يُذكر في «السراج» بيان لكلمات هذه الآيات."}</p>`}
        ${opts.parts.map(([s, a, b]) => (opts.parts.length > 1 ? `<h2 class="surah-h">سورة ${esc(name(s))}</h2>` : "") + (fullView ? wordsHtml : mushafHtml)(s, a, b)).join("")}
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
        <div class="meta">الكلمات المشروحة: ${n}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>معاني الكلمات الغريبة في القرآن الكريم، كلمة كلمة، من كتاب «السراج في بيان غريب القرآن». نص المعاني منقول كما هو دون تعديل. والكلمات مكتوبة برسم المصحف.</p>
        <div class="stats"><div><b>${GHARIB_META.words}</b>كلمة مشروحة</div><div><b>${GHARIB_META.ayat}</b>آية</div><div><b>${wirds.length}</b>وردًا</div></div>
        <p class="source">المصدر: ${esc(REF)}.</p>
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
    return n ? `<span class="count">${n} كلمة</span>` : "";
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
    const g = target.closest("[data-k]");
    if (g) return openAyah(+g.dataset.s, +g.dataset.a, +g.dataset.k);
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
