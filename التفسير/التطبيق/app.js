// تطبيق التفسير (السعدي وابن كثير) — جواهر العلم
// نص كل سورة وتفسيرها في ملف محلي data/saadi أو data/kathir باسم NNN.js يُحمَّل عند الحاجة فقط (يعمل دون إنترنت)
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const sheet = document.getElementById("sheet");
  const STORE = "tafseer-progress-v1";
  const wirds = WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts);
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

  // ---------- حجم الخط ونوعه (يُحفظ اختيار القارئة) ----------
  const LOOK = "tafseer-look-v1";
  const look = { zoom: 100, font: "Naskh", book: "saadi", notes: false };
  try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK))); } catch (e) {}
  const BOOKS = {
    saadi: { name: "السعدي", store: "SAADI", ref: SETTINGS.reference },
    kathir: { name: "ابن كثير", store: "KATHIR", ref: "تفسير القرآن العظيم، الحافظ إسماعيل بن عمر بن كثير" }
  };
  if (!BOOKS[look.book]) look.book = "saadi";
  const book = () => BOOKS[look.book];
  const READER = document.querySelector(".sheet .reader").outerHTML;
  function applyLook() {
    const root = document.documentElement.style;
    root.setProperty("--fs", look.zoom / 100);
    root.setProperty("--reading", `"${look.font}"`);
    document.querySelectorAll(".zoom").forEach(o => o.textContent = look.zoom + "%");
    document.documentElement.classList.toggle("notes-on", look.book === "kathir" && look.notes);
    document.querySelectorAll("[data-book]").forEach(b => b.setAttribute("aria-pressed", b.dataset.book === look.book));
    document.querySelectorAll("[data-notes]").forEach(b => { b.hidden = look.book !== "kathir"; b.setAttribute("aria-pressed", look.notes); });
    document.querySelectorAll(".font").forEach(s => s.value = look.font);
    document.querySelectorAll("[data-zoom]").forEach(b => b.disabled = b.dataset.zoom < 0 ? look.zoom <= 80 : look.zoom >= 220);
  }
  function setLook(change) {
    Object.assign(look, change);
    try { localStorage.setItem(LOOK, JSON.stringify(look)); } catch (e) {}
    applyLook();
  }
  let redraw = null, cur = null;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-zoom]");
    if (b) setLook({ zoom: Math.max(80, Math.min(220, look.zoom + 10 * b.dataset.zoom)) });
    if (e.target.closest("[data-notes]")) setLook({ notes: !look.notes });
    const k = e.target.closest("[data-book]");
    if (k && k.dataset.book !== look.book) {
      setLook({ book: k.dataset.book });
      if (redraw) redraw();
      if (sheet.open && cur) openAyah(cur[0], cur[1]);
    }
  });
  document.addEventListener("change", e => { if (e.target.matches(".font")) setLook({ font: e.target.value }); });

  // ---------- تحميل السور ----------
  const loading = {};
  function loadFile(id, s) {
    const store = BOOKS[id].store;
    if (window[store] && window[store][s]) return Promise.resolve(window[store][s]);
    const key = id + s;
    return loading[key] = loading[key] || new Promise((ok, no) => {
      const el = document.createElement("script");
      el.src = `data/${id}/${String(s).padStart(3, "0")}.js`;
      el.onload = () => ok(window[store][s]);
      el.onerror = () => { delete loading[key]; el.remove(); no(new Error("load " + key)); };
      document.head.appendChild(el);
    });
  }
  // نص الآيات محفوظ مع ملفات السعدي، وفقرات التفسير من الكتاب المختار
  async function loadSurah(s) {
    const [base, b] = await Promise.all([loadFile("saadi", s), loadFile(look.book, s)]);
    return base === b ? base : { ayat: base.ayat, intro: "", segs: b.segs };
  }

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // ألفاظ الآية في التفسير بين { } تُعرض بين ﴿ ﴾ بخط المصحف
  // وفي ابن كثير تأتي بين ﴿ ﴾ مباشرة، وحواشي المحقق بين [[ ]] (مخفية حتى تُطلب)
  const rich = s => s.split("\n").map(p => `<p>${esc(p)
    .replace(/\[\[(.*?)\]\]/g, (m, t) => `<span class="fn"> (${t}) </span>`)
    .replace(/\{([^{}]*)\}/g, "﴿$1﴾")
    .replace(/﴿[^﴾]*﴾/g, m => `<span class="qv${/\u06E1/.test(m) ? " mq" : ""}">${m}</span>`)}</p>`).join("");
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

  // فقرات التفسير التي تشمل الآية
  function segsOf(d, i) {
    const k = d.also && d.also[i] || i;
    return d.segs.filter(g => g[0] <= k && k <= g[1]);
  }
  const NONE = `<p class="note">لا يوجد لهذه الآية تفسير مستقل في النسخة الرقمية التي نعتمدها من الكتاب.</p>`;
  function segHtml(g, only) {
    const range = g[0] === g[1] ? "" : `هذا تفسير الآيات ${g[0]}–${g[1]} معًا.`;
    const src = g[3] ? "هذا الموضع من نسخة رقمية ثانية للكتاب." : "";
    const other = only && !(g[0] <= only && only <= g[1]) ? `جاء تفسيرها مع الآية ${g[0]}.` : "";
    const note = [range, other, src].filter(Boolean).join(" ");
    return `<div class="tafsir">${rich(g[2])}</div>${note ? `<p class="note">${note}</p>` : ""}`;
  }

  // ---------- لوحة تفسير الآية ----------
  async function openAyah(s, i) {
    const want = look.book;
    cur = [s, i];
    let d;
    try { d = await loadSurah(s); }
    catch (e) { d = null; }
    if (want !== look.book || cur[0] !== s || cur[1] !== i) return;   // طُلبت آية أو كتاب آخر أثناء التحميل
    if (!d) { document.getElementById("sheetBody").innerHTML = `<div class="empty">تعذّر تحميل ملف التفسير. تأكدي أن مجلد data كامل بجانب التطبيق.</div>`; if (!sheet.open) sheet.showModal(); return; }
    app.querySelectorAll(".ay.on").forEach(e => e.classList.remove("on"));
    const el = app.querySelector(`.ay[data-s="${s}"][data-a="${i}"]`);
    if (el) { el.classList.add("on"); el.scrollIntoView({ block: "nearest" }); }
    document.getElementById("sheetTitle").textContent = `سورة ${name(s)}، الآية ${i}`;
    const segs = segsOf(d, i);
    const body = document.getElementById("sheetBody");
    body.innerHTML = `<div class="unit"><p class="ayat">${esc(d.ayat[i - 1])} ${num(i)}</p>
      ${i === 1 && d.intro ? `<div class="tafsir">${rich(d.intro)}</div>` : ""}
      ${segs.length ? segs.map(g => segHtml(g, i)).join("") : NONE}
      <p class="source">المرجع: ${esc(book().ref)}</p></div>`;
    document.getElementById("prevAyah").disabled = i <= 1;
    document.getElementById("nextAyah").disabled = i >= d.ayat.length;
    if (!sheet.open) sheet.showModal();
    applyLook();
    body.scrollTop = 0;
  }
  // داخل الصفحة الرئيسية (index.html?embed#2:255) تظهر لوحة التفسير وحدها، وإغلاقها يعود إلى الورد
  const embed = new URLSearchParams(location.search).has("embed") && window.parent !== window;
  if (embed) {
    document.documentElement.classList.add("embed");
    sheet.addEventListener("cancel", e => { e.preventDefault(); window.parent.postMessage("tafseer-close", "*"); });
  }
  document.getElementById("sheetClose").addEventListener("click", () => embed ? window.parent.postMessage("tafseer-close", "*") : sheet.close());
  document.getElementById("prevAyah").addEventListener("click", () => openAyah(cur[0], cur[1] - 1));
  document.getElementById("nextAyah").addEventListener("click", () => openAyah(cur[0], cur[1] + 1));
  sheet.addEventListener("click", e => { if (e.target === sheet && !embed) sheet.close(); });
  sheet.addEventListener("close", () => app.querySelectorAll(".ay.on").forEach(e => e.classList.remove("on")));

  // ---------- عرض الآيات ----------
  function mushafHtml(d, s, a, b) {
    let h = "";
    for (let i = a; i <= b; i++) h += `<span class="ay" role="button" tabindex="0" data-s="${s}" data-a="${i}">${esc(d.ayat[i - 1])} ${num(i)}</span> `;
    return `<section class="card mushaf">${h}</section>`;
  }
  function fullHtml(d, s, a, b) {
    let h = a === 1 && d.intro ? `<section class="card unit"><div class="tafsir">${rich(d.intro)}</div></section>` : "";
    const ayat = (x, y) => `<p class="ayat">${Array.from({ length: y - x + 1 }, (_, k) => esc(d.ayat[x + k - 1]) + " " + num(x + k)).join(" ")}</p>`;
    let i = a;
    while (i <= b) {
      // اجمع الفقرات المتداخلة في بطاقة واحدة
      let group = segsOf(d, i), end = i;
      if (group.length) {
        end = Math.max(i, ...group.map(g => g[1]));
        let more;
        while ((more = d.segs.filter(g => g[0] > i && g[0] <= end && !group.includes(g))).length) { group = group.concat(more); end = Math.max(end, ...more.map(g => g[1])); }
      }
      const only = group.length === 1 ? i : 0;
      h += `<section class="card unit">${ayat(i, Math.min(end, b))}${group.length ? group.map(g => segHtml(g, only)).join("") : NONE}</section>`;
      i = Math.min(end, b) + 1;
    }
    return h;
  }

  let token = 0;
  async function viewReading(opts) {
    const my = ++token;
    redraw = () => { if (my === token) { const y = window.scrollY; return viewReading(opts).then(() => { if (!fullView) window.scrollTo(0, y); }); } };
    setTab(opts.tab, opts.back);
    const head = `<section class="card hero"><div class="label">${esc(opts.label)}</div><h2>${esc(opts.title)}</h2><div class="meta">${esc(opts.meta)}</div></section>`;
    app.innerHTML = head + `<div class="empty">جارٍ التحميل…</div>`;
    window.scrollTo(0, 0);
    let data;
    try { data = await Promise.all(opts.parts.map(p => loadSurah(p[0]))); }
    catch (e) {
      if (my === token) app.innerHTML = head + `<div class="empty">تعذّر تحميل ملف السورة. تأكدي أن مجلد data كامل بجانب التطبيق.</div>`;
      return;
    }
    if (my !== token) return;
    const draw = () => {
      app.innerHTML = head + `
        <div class="filter">
          <button data-full="0" aria-pressed="${!fullView}">الآيات</button>
          <button data-full="1" aria-pressed="${fullView}">التفسير كاملًا</button>
        </div>
        ${READER}
        ${fullView ? "" : `<p class="hint">اضغطي على أي آية ليظهر تفسيرها</p>`}
        ${opts.parts.map(([s, a, b], k) => (opts.parts.length > 1 ? `<h2 class="surah-h">سورة ${esc(name(s))}</h2>` : "") + (fullView ? fullHtml : mushafHtml)(data[k], s, a, b)).join("")}
        ${fullView ? `<p class="source">المرجع: ${esc(book().ref)}</p>` : ""}
        ${opts.footer ? opts.footer() : ""}`;
      app.querySelectorAll("[data-full]").forEach(b => b.addEventListener("click", () => { fullView = b.dataset.full === "1"; draw(); }));
      applyLook();
      if (opts.bind) opts.bind(draw);
    };
    draw();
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
    token++;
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
        <p>تفسير القرآن الكريم آية آية من كتابي السعدي وابن كثير. اختاري وردًا أو سورة، ثم اضغطي على الآية ليظهر تفسيرها، وبدّلي بين التفسيرين متى شئت.</p>
        <p class="source">المراجع: ${Object.values(BOOKS).map(b => esc(b.ref)).join("<br>")}</p>
      </section>`;
  }

  // ---------- القوائم ----------
  function listView(tab, placeholder, filter, rows, again) {
    token++;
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
    const a = target.closest(".ay");
    if (a) return openAyah(+a.dataset.s, +a.dataset.a);
    const s = target.closest("[data-surah]");
    if (s) return viewSurah(+s.dataset.surah);
    const w = target.closest("[data-open]");
    if (w) return viewWird(+w.dataset.open);
  }
  app.addEventListener("click", e => act(e.target));
  app.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); act(e.target); }
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, wirds: () => viewWirds(), surahs: () => viewSurahs() })[t.dataset.view]();
    window.scrollTo(0, 0);
  }));

  // رابط مباشر من بقية الموقع: ‎#2:255 يفتح الآية، و ‎#wird-7 يفتح الورد
  async function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let m;
    if ((m = /^(\d+):(\d+)$/.exec(h)) && SURAHS[m[1] - 1] && +m[2] >= 1 && +m[2] <= SURAHS[m[1] - 1][1]) {
      if (embed) return openAyah(+m[1], +m[2]);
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
