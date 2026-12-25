// تطبيق أسباب النزول — جواهر العلم
// البيانات كلها محلية: data/asbab.js (الروايات) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const sheet = document.getElementById("sheet");
  const STORE = "asbab-progress-v1";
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
  const LOOK = "asbab-look-v1";
  const look = { zoom: 100, font: "Naskh", only: false, isnad: true };
  try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK))); } catch (e) {}
  const REF = {
    sahih: "صحيح أسباب النزول، إبراهيم محمد العلي",
    wahidi: "أسباب نزول القرآن، أبو الحسن علي بن أحمد الواحدي (ت 468هـ)، تحقيق عصام بن عبد المحسن الحميدان، دار الإصلاح، الدمام، ط2، 1412هـ"
  };
  const READER = document.querySelector(".sheet .reader").outerHTML;
  function applyLook() {
    const root = document.documentElement;
    root.style.setProperty("--fs", look.zoom / 100);
    root.style.setProperty("--reading", `"${look.font}"`);
    root.classList.toggle("sahih-only", look.only);
    root.classList.toggle("no-isnad", !look.isnad);
    document.querySelectorAll(".zoom").forEach(o => o.textContent = look.zoom + "%");
    document.querySelectorAll("[data-only]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.only === "1") === look.only));
    document.querySelectorAll("[data-isnad]").forEach(b => b.setAttribute("aria-pressed", look.isnad));
    document.querySelectorAll(".font").forEach(s => s.value = look.font);
    document.querySelectorAll("[data-zoom]").forEach(b => b.disabled = b.dataset.zoom < 0 ? look.zoom <= 80 : look.zoom >= 220);
    document.querySelectorAll(".ay").forEach(a => a.classList.toggle("has", hasOwn(+a.dataset.s, +a.dataset.a)));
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
    if (e.target.closest("[data-isnad]")) setLook({ isnad: !look.isnad });
    const k = e.target.closest("[data-only]");
    if (k) setLook({ only: k.dataset.only === "1" });
  });
  document.addEventListener("change", e => { if (e.target.matches(".font")) setLook({ font: e.target.value }); });

  // ---------- الروايات ----------
  const of = s => ASBAB[s] || {};
  const sahihOf = (s, a) => (of(s).sahih || []).filter(x => x[0].includes(a));
  const wahidiOf = (s, a) => (of(s).wahidi || []).filter(x => x[0].includes(a));
  const hasOwn = (s, a) => sahihOf(s, a).length > 0 || (!look.only && wahidiOf(s, a).length > 0);
  // عدد الآيات التي لها سبب نزول في مدى معيّن
  function countIn(parts) {
    let n = 0;
    for (const [s, a, b] of parts) for (let i = a; i <= b; i++) if (sahihOf(s, i).length || wahidiOf(s, i).length) n++;
    return n;
  }
  const surahWide = parts => parts.some(([s, a]) => a === 1 && of(s).surah);

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // ألفاظ الآيات بين { } تُعرض بين ﴿ ﴾
  const rich = p => esc(p).replace(/\{([^{}]*)\}/g, (m, t) => `<span class="qv">﴿${t.trim()}﴾</span>`);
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

  // ---------- بطاقات المصدرين ----------
  const rangeText = a => a.length === 1 ? `الآية ${a[0]}` : a[a.length - 1] - a[0] === a.length - 1 ? `الآيات ${a[0]}–${a[a.length - 1]}` : `الآيات ${a.join("، ")}`;
  function sahihHtml(list) {
    if (!list.length) return "";
    return `<div class="src sahih"><h3>صحيح أسباب النزول</h3>${list.map(([a, occ]) => occ.map(o =>
      `<div class="item"><div class="tafsir mus">${o.split("\n").map(p => `<p>${rich(p)}</p>`).join("")}</div>${a.length > 1 ? `<p class="note">هذه الرواية في ${rangeText(a)}.</p>` : ""}</div>`).join("")).join("")}</div>`;
  }
  const parasHtml = ps => ps.map(([k, p]) => `<p${/^.{8,60}\.\.\. .{8,60}$/.test(p) ? ' class="poem"' : ""}>${k ? `<span class="isnad">${rich(p.slice(0, k))}</span>` : ""}${rich(p.slice(k))}</p>`).join("");
  function wahidiHtml(list, wide) {
    if (!list.length && !wide) return "";
    const item = (a, ps, page, head, warn) => `<div class="item">${warn ? `<p class="warn">${esc(warn)}</p>` : ""}<div class="tafsir">${head ? `<p>${rich(head)}</p>` : ""}${parasHtml(ps)}</div>
      <p class="note">${a && a.length > 1 ? `هذه الروايات في ${rangeText(a)}. ` : ""}${page ? `ص ${page}` : ""}</p></div>`;
    return `<div class="src wahidi"><h3>أسباب النزول للواحدي <small>يجمع الصحيح وغيره</small></h3>
      ${list.map(x => item(...x)).join("")}${wide ? wide.map(x => item(null, x[0], x[1], "", "")).join("") : ""}</div>`;
  }
  const NONE = `<p class="note">لم يُذكر لهذه الآية سبب نزول في الكتابين المعتمدين.</p>`;
  const NOSAHIH = `<p class="note only-empty">لم ترد لها رواية في «صحيح أسباب النزول». اضغطي «الكتابان معًا» لعرض ما عند الواحدي.</p>`;

  // ---------- لوحة الآية ----------
  function openAyah(s, i) {
    cur = [s, i];
    const total = SURAHS[s - 1][1];
    app.querySelectorAll(".ay.on").forEach(e => e.classList.remove("on"));
    const el = app.querySelector(`.ay[data-s="${s}"][data-a="${i}"]`);
    if (el) { el.classList.add("on"); el.scrollIntoView({ block: "nearest" }); }
    document.getElementById("sheetTitle").textContent = `سورة ${name(s)}، الآية ${i}`;
    const sa = sahihOf(s, i), wa = wahidiOf(s, i), wide = total <= 30 || i === 1 ? of(s).surah : null;   // خبر السورة كلها: مع الآية الأولى، ومع كل آية في السور القصيرة
    const body = document.getElementById("sheetBody");
    body.innerHTML = `<div class="unit"><p class="ayat">${esc(QURAN_TEXT[s - 1][i - 1])} ${num(i)}</p>
      ${sa.length || wa.length ? sahihHtml(sa) + (sa.length ? "" : NOSAHIH) + wahidiHtml(wa) : NONE}
      ${wide ? `<p class="hint">ما ورد في السورة عمومًا</p>` + wahidiHtml([], wide) + (sa.length || wa.length ? "" : NOSAHIH) : ""}</div>`;
    document.getElementById("prevAyah").disabled = i <= 1;
    document.getElementById("nextAyah").disabled = i >= total;
    if (!sheet.open) sheet.showModal();
    applyLook();
    body.scrollTop = 0;
  }
  document.getElementById("sheetClose").addEventListener("click", () => sheet.close());
  document.getElementById("prevAyah").addEventListener("click", () => openAyah(cur[0], cur[1] - 1));
  document.getElementById("nextAyah").addEventListener("click", () => openAyah(cur[0], cur[1] + 1));
  sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener("close", () => app.querySelectorAll(".ay.on").forEach(e => e.classList.remove("on")));

  // ---------- عرض الآيات ----------
  function mushafHtml(s, a, b) {
    let h = "";
    for (let i = a; i <= b; i++) h += `<span class="ay" role="button" tabindex="0" data-s="${s}" data-a="${i}">${esc(QURAN_TEXT[s - 1][i - 1])} ${num(i)}</span> `;
    return `<section class="card mushaf">${h}</section>`;
  }
  // كل المواضع التي لها سبب نزول، مجموعة: ما تداخلت آياته في بطاقة واحدة
  function fullHtml(s, a, b) {
    const d = of(s), inside = x => x[0].some(i => i >= a && i <= b);
    const all = [...(d.sahih || []).filter(inside).map(x => ({ k: "s", x })), ...(d.wahidi || []).filter(inside).map(x => ({ k: "w", x }))].sort((p, q) => p.x[0][0] - q.x[0][0]);
    const groups = [];
    for (const e of all) {
      const g = groups.filter(g => e.x[0].some(i => g.ayat.has(i)));
      const t = g[0] || { ayat: new Set(), items: [] };
      if (!g.length) groups.push(t);
      g.slice(1).forEach(o => { o.ayat.forEach(i => t.ayat.add(i)); t.items.push(...o.items); groups.splice(groups.indexOf(o), 1); });
      e.x[0].forEach(i => t.ayat.add(i)); t.items.push(e);
    }
    let h = a === 1 && d.surah ? `<section class="card unit w-only"><p class="hint">ما ورد في السورة عمومًا</p>${wahidiHtml([], d.surah)}</section>` : "";
    for (const g of groups) {
      const ay = [...g.ayat].sort((x, y) => x - y), sa = g.items.filter(e => e.k === "s").map(e => e.x), wa = g.items.filter(e => e.k === "w").map(e => e.x);
      h += `<section class="card unit ${sa.length ? "" : "w-only"}"><p class="ayat">${ay.map(i => esc(QURAN_TEXT[s - 1][i - 1]) + " " + num(i)).join(" ")}</p>${sahihHtml(sa)}${wahidiHtml(wa)}</section>`;
    }
    return h || `<section class="card"><p class="note">لم يُذكر في هذه الآيات سبب نزول في الكتابين المعتمدين.</p></section>`;
  }

  function viewReading(opts) {
    setTab(opts.tab, opts.back);
    const n = countIn(opts.parts), wide = surahWide(opts.parts);
    const draw = () => {
      app.innerHTML = `<section class="card hero"><div class="label">${esc(opts.label)}</div><h2>${esc(opts.title)}</h2><div class="meta">${esc(opts.meta)}</div></section>
        <div class="filter">
          <button data-full="0" aria-pressed="${!fullView}">الآيات</button>
          <button data-full="1" aria-pressed="${fullView}">أسباب النزول كاملة</button>
        </div>
        ${READER}
        ${fullView ? "" : `<p class="hint">${n ? `الآيات التي <span class="legend">تحتها خط ذهبي</span> لها سبب نزول. اضغطي على الآية لقراءته.` : wide ? "ورد في السورة عمومًا خبر عن نزولها. اضغطي على أي آية لقراءته." : "لم يُذكر في هذه الآيات سبب نزول في الكتابين المعتمدين."}</p>`}
        ${opts.parts.map(([s, a, b]) => (opts.parts.length > 1 ? `<h2 class="surah-h">سورة ${esc(name(s))}</h2>` : "") + (fullView ? fullHtml : mushafHtml)(s, a, b)).join("")}
        <p class="source">المرجعان: ${esc(REF.sahih)}.<br>${esc(REF.wahidi)}.</p>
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
        <div class="meta">${n ? `آيات لها سبب نزول: ${n}` : surahWide(t.parts) ? "ورد خبر عن نزول السورة عمومًا" : "لم يُذكر لآياته سبب نزول في الكتابين"}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>الوقائع التي نزلت فيها الآيات، من كتابين من كتب أهل السنة. نعرض أولًا ما صحّحه الشيخ إبراهيم العلي، ثم ما جمعه الإمام الواحدي بأسانيده.</p>
        <div class="stats"><div><b>${ASBAB_META.ayat}</b>آية لها سبب نزول</div><div><b>${ASBAB_META.sahih}</b>رواية في الصحيح</div><div><b>${ASBAB_META.wahidi}</b>موضعًا عند الواحدي</div></div>
        <p class="warn">كتاب الواحدي يجمع الصحيح والضعيف، وليس كل ما فيه ثابتًا. ولمن أرادت الاقتصار على الصحيح زر «الصحيح فقط» في صفحة كل ورد.</p>
        <div class="center"><button class="link" data-intro>مدخل: أول ما نزل وآخر ما نزل</button></div>
        <p class="source">المرجعان: ${esc(REF.sahih)}.<br>${esc(REF.wahidi)}.</p>
      </section>`;
  }
  function viewIntro() {
    setTab("home", viewHome);
    app.innerHTML = `<section class="card hero"><div class="label">مدخل</div><h2>أول ما نزل وآخر ما نزل</h2><div class="meta">من مقدمة كتاب الواحدي</div></section>${READER}
      ${ASBAB_INTRO.map(([t, ps]) => `<section class="card"><strong>${esc(t)}</strong><div class="tafsir">${parasHtml(ps)}</div></section>`).join("")}
      <p class="source">المرجع: ${esc(REF.wahidi)}.</p>`;
    app.querySelector(".books").remove();
    applyLook();
    window.scrollTo(0, 0);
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
  // عدد الآيات التي لها سبب نزول
  function badge(parts) {
    const n = countIn(parts);
    return n ? `<span class="count">لها سبب: ${n}</span>` : surahWide(parts) ? `<span class="count">السورة عمومًا</span>` : "";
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
    const a = target.closest(".ay");
    if (a) return openAyah(+a.dataset.s, +a.dataset.a);
    if (target.closest("[data-intro]")) return viewIntro();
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
