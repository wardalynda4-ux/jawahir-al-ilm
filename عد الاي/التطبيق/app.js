// عد الآي — جواهر العلم
// البيانات كلها محلية في data/add-al-ay.js، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "add-al-ay-school-v1";
  // المذاهب بترتيب الأرقام في البيانات. الرواية من مخطط ص18، والقراءات من ص23 و24
  const SCHOOLS = [
    { name: "المدني الأول", from: "رواه نافع عن أبي جعفر وشيبة بن نصاح.", read: "قراءة أبي جعفر ورواية قالون عن نافع." },
    { name: "المدني الثاني", from: "رواه إسماعيل بن جعفر وقالون عن ابن جمّاز عن أبي جعفر وشيبة. ويسمى المدني الأخير.", read: "رواية ورش عن نافع، وعند بعضهم قراءة نافع من الروايتين." },
    { name: "المكي", from: "رواه ابن كثير عن مجاهد عن ابن عباس عن أبيّ بن كعب.", read: "قراءة ابن كثير.", note: "المشهور الذي ذكره الداني 6219، والمجموع هنا من عدّ مؤلف الكتاب (حاشية ص26)." },
    { name: "البصري", from: "رواه عاصم الجحدري وأيوب بن المتوكل ويعقوب الحضرمي.", read: "قراءة أبي عمرو ويعقوب (أو المدني الأول من رواية أهل البصرة)." },
    { name: "الشامي", from: "رواه يحيى الذماري عن ابن عامر عن أبي الدرداء. ويسمى الدمشقي.", read: "قراءة ابن عامر.", note: "هو المشهور الذي ذكره الداني. وذكر المؤلف أنه عدّه 6227 (حاشية ص26)، والفرق آية في سورة الماعون بيانها في بطاقتها." },
    { name: "الكوفي", from: "رواه حمزة الزيات عن ابن أبي ليلى عن أبي عبد الرحمن السلمي عن علي بن أبي طالب، ورواه سفيان الثوري عن عبد الأعلى عن أبي عبد الرحمن السلمي عن علي.", read: "قراءة عاصم وحمزة والكسائي وخلف البزار، ومنها رواية حفص." }
  ];
  const SOURCE = `<p class="source">المصدر: «الميسّر في علم عدّ آي القرآن»، أ.د. أحمد خالد شكري.</p>`;

  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plain = s => String(s).normalize("NFC").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[\u064B-\u0652]/g, "");
  const sum = k => ADD_SURAHS.reduce((n, d) => n + (k < 0 ? d.agreed : d.totals[k]), 0);
  const places = n => n === 1 ? "موضع خلاف واحد" : n === 2 ? "موضعان مختلف فيهما" : `${n} ${n > 10 ? "موضعًا مختلفًا فيه" : "مواضع خلاف"}`;

  // المذهب المختار: ‎-1 = العدد المتفق عليه
  let school = -1;
  try { const v = parseInt(localStorage.getItem(STORE), 10); if (v >= 0 && v < 6) school = v; } catch (e) {}
  function setSchool(k) { school = k; try { localStorage.setItem(STORE, k); } catch (e) {} }

  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }
  const tiles = (values, attr) => `<div class="schools" role="group" aria-label="مذاهب العد">${SCHOOLS.map((s, k) =>
    `<button class="school" ${attr}="${k}" ${attr === "data-pick" ? `aria-pressed="${k === school}"` : ""}><b>${values[k]}</b>${s.name}</button>`).join("")}</div>`;

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home");
    const same = ADD_SURAHS.filter(d => !d.diffs.length).length;
    app.innerHTML = `
      <section class="card hero">
        <div class="label">علم عدّ الآي</div>
        <h2>كم آية في كل سورة؟</h2>
        <div class="meta">العلم بأعداد آي سور القرآن وما اختُلف في عدّه منها، معزوًا لناقله.</div>
        <button class="btn" data-list="-1">تصفّحي السور</button>
      </section>
      <section class="card">
        <strong>عدد آي القرآن في كل مذهب</strong>
        ${tiles(SCHOOLS.map((s, k) => sum(k)), "data-list")}
        <p class="note">اضغطي على مذهب لتظهر أعداد كل السور وفقه. مصحف حفص على العدد الكوفي.</p>
      </section>
      <section class="card">
        <strong>هل تزيد الآيات أو تنقص؟</strong>
        <p>لا. ألفاظ السورة واحدة في كل المذاهب، والخلاف في تحديد رؤوس الآي فقط: أين تنتهي الآية.</p>
        <div class="stats"><div><b>${same}</b>سورة متفق على عددها ومواضعها</div><div><b>${114 - same}</b>سورة فيها مواضع خلاف</div><div><b>${ADD_SURAHS.reduce((n, d) => n + d.diffs.length, 0)}</b>موضعًا مختلفًا فيه</div></div>
        <div class="center"><a class="link book" href="../../المكتبة/التطبيق/reader.html#/add-al-ay/1">افتحي الكتاب في المكتبة</a></div>
        ${SOURCE}
      </section>`;
  }

  // ---------- قائمة السور ----------
  function viewSurahs(filter = "") {
    setTab("surahs");
    const f = plain(filter.trim()).replace(/^سوره /, "");
    const chip = (k, label) => `<button data-school="${k}" aria-pressed="${school === k}">${label}</button>`;
    const rows = ADD_SURAHS.map((d, k) => ({ d, s: k + 1 })).filter(x => !f || plain(x.d.name).includes(f) || String(x.s) === f);
    app.innerHTML = `<input class="search" id="search" aria-label="بحث" placeholder="ابحثي عن سورة" value="${esc(filter)}">
      <div class="chips pick" role="group" aria-label="اختيار مذهب العد">${chip(-1, "المتفق عليه")}${SCHOOLS.map((s, k) => chip(k, s.name)).join("")}</div>
      <p class="hint">${school < 0 ? "العدد المعروض هو الآيات المتفق على عدّها بين المذاهب الستة، ولا يدخل فيه ما اختُلف فيه." : `أعداد السور في العدد ${SCHOOLS[school].name}، ومجموعها <b>${sum(school)}</b> آية.`}</p>
      ${rows.map(({ s, d }) => `<div class="lesson-row" role="button" tabindex="0" data-surah="${s}">
        <div class="wird-num">${s}</div>
        <div class="info"><strong>سورة ${esc(d.name)}</strong><small class="${d.diffs.length ? "khilaf" : ""}">${d.diffs.length ? places(d.diffs.length) : "لا خلاف فيها"}</small></div>
        <div class="count">${school < 0 ? d.agreed : d.totals[school]}<small>${school < 0 ? "متفق عليها" : "عدد الآيات"}</small></div>
      </div>`).join("") || `<div class="empty">لا توجد نتائج.</div>`}`;
    const box = document.getElementById("search");
    box.addEventListener("input", () => {
      const pos = box.selectionStart;
      viewSurahs(box.value);
      const n = document.getElementById("search");
      n.focus(); n.setSelectionRange(pos, pos);
    });
    app.querySelectorAll("[data-school]").forEach(b => b.addEventListener("click", () => {
      setSchool(+b.dataset.school); viewSurahs(filter);
      app.querySelector(`[data-school="${school}"]`).focus();
    }));
  }

  // ---------- بطاقة السورة ----------
  // نص الآية وفيه اللفظ المختلف فيه، وبعده علامة موضع رأس الآية عند من يعدّه
  function ayah(s, a, w, phrase) {
    const words = ADD_AYAT[`${s}:${a}`].split(" ");
    const from = phrase === "البسملة" ? 0 : w - phrase.split(" ").length + 1;
    const cut = (x, y) => esc(words.slice(x, y).join(" "));
    return `<p class="ayah">${cut(0, from)} <mark>${cut(from, w + 1)}</mark> <span class="stop" aria-label="موضع الخلاف">&#9670;</span> ${cut(w + 1)}</p>`;
  }
  const badges = (list, cls) => list.map(k => `<span class="badge ${cls}${k === school ? " sel" : ""}">${SCHOOLS[k].name}</span>`).join("");
  function diffCard(s, x, i) {
    const no = SCHOOLS.map((_, k) => k).filter(k => !x.by.includes(k));
    return `<section class="card diff"><header><h3>${i + 1}. ${x.p === "البسملة" ? x.p : `﴿${esc(x.p)}﴾`}</h3><span class="tag">الآية ${x.a}</span></header>
      ${ayah(s, x.a, x.w, x.p)}
      <dl class="who"><dt>يعدّها</dt><dd>${badges(x.by, "yes")}</dd><dt>لا يعدّها</dt><dd>${badges(no, "no")}</dd></dl>
      ${x.n ? `<p class="warn">${esc(x.n)}</p>` : ""}</section>`;
  }
  function viewSurah(s, keep) {
    setTab("surahs", () => { viewSurahs(); const r = app.querySelector(`[data-surah="${s}"]`); if (r) r.scrollIntoView({ block: "center" }); });
    const d = ADD_SURAHS[s - 1], n = d.diffs.length;
    app.innerHTML = `<section class="card hero"><div class="label">السورة ${s}</div><h2>سورة ${esc(d.name)}</h2>
        <div class="meta">${n ? `المتفق على عدّه: ${d.agreed} · ${places(n)}` : `آياتها ${d.agreed} باتفاق المذاهب الستة`}</div></section>
      <section class="card"><strong>عدد آياتها في مذاهب العد</strong>${tiles(d.totals, "data-pick")}
        ${n ? `<p class="note">اضغطي على مذهب ليتميّز اسمه في المواضع أدناه.</p>` : ""}</section>
      ${d.note ? `<p class="warn surah-note">${esc(d.note)}</p>` : ""}
      ${n ? `<h2 class="surah-h">${n === 1 ? "الموضع المختلف فيه" : "المواضع المختلف فيها"}</h2>
        <p class="hint">علامة ${`<span class="stop">&#9670;</span>`} تبيّن أين تنتهي الآية عند من يعدّ اللفظ. وأرقام الآيات كما في مصحف حفص.</p>
        ${d.diffs.map((x, i) => diffCard(s, x, i)).join("")}` : `<section class="card"><p class="note">لا يوجد في هذه السورة موضع مختلف في عدّه.</p></section>`}
      ${d.hims ? `<section class="card hims"><strong>ما انفرد به العدد الحمصي</strong><p class="note">مذهب سابع لم يعتمده المؤلف مع الستة، وذكر انفراداته وحدها (ص208 و209).</p>
        <ul>${d.hims.map(([a, p, , yes]) => `<li>﴿${esc(p)}﴾ [${a}]: انفرد ${yes ? "بعدّه" : "بترك عدّه"}.</li>`).join("")}</ul></section>` : ""}
      ${SOURCE.replace("</p>", ` ${d.diffs.length ? `الجدول ص${[...new Set(d.diffs.map(x => x.pg))].join(" و")}` : `ص${d.pg}`}.</p>`)}
      <div class="nav2"><button class="link" data-surah="${s - 1}" ${s > 1 ? "" : "hidden"}>&#8594; ${s > 1 ? esc(ADD_SURAHS[s - 2].name) : ""}</button><button class="link next" data-surah="${s + 1}" ${s < 114 ? "" : "hidden"}>${s < 114 ? esc(ADD_SURAHS[s].name) : ""} &#8592;</button></div>`;
    if (!keep) window.scrollTo(0, 0);
    app.querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.pick;
      setSchool(k === school ? -1 : k); viewSurah(s, true);
      app.querySelector(`[data-pick="${k}"]`).focus({ preventScroll: true });
    }));
  }

  // ---------- مذاهب العد ----------
  function viewSchools() {
    setTab("schools");
    app.innerHTML = `<section class="card hero"><div class="label">نُسبت الأعداد إلى الأمصار</div><h2>مذاهب العد الستة</h2><div class="meta">لأهل المدينة عددان، ولكل من مكة والبصرة والشام والكوفة عدد.</div></section>
      ${SCHOOLS.map((x, k) => `<section class="card surah-card"><header><h2>العدد ${x.name}</h2><div class="count">${sum(k)}<small>آية</small></div></header>
        <p>${x.from}</p><p class="note">يُعتمد في: ${x.read}</p>${x.note ? `<p class="note">${x.note}</p>` : ""}
        <button class="btn ghost" data-list="${k}">أعداد السور وفقه</button></section>`).join("")}
      ${SOURCE}`;
  }

  // ---------- التنقل ----------
  function act(target) {
    const s = target.closest("[data-surah]");
    if (s) return viewSurah(+s.dataset.surah);
    const l = target.closest("[data-list]");
    if (l) { setSchool(+l.dataset.list); viewSurahs(); window.scrollTo(0, 0); }
  }
  app.addEventListener("click", e => act(e.target));
  app.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); act(e.target); }
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, surahs: () => viewSurahs(), schools: viewSchools })[t.dataset.view]();
    window.scrollTo(0, 0);
  }));

  // رابط مباشر من بقية الموقع: ‎#36 يفتح بطاقة السورة
  function route() {
    const h = location.hash.slice(1);
    if (/^\d+$/.test(h) && ADD_SURAHS[h - 1]) return viewSurah(+h);
    viewHome();
  }
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
