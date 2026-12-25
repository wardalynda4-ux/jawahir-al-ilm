// أذكار الصباح والمساء — جواهر العلم
// البيانات كلها محلية: data/adhkar.js (الأذكار ومصادرها) و data/ayat.js (الآيات)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "adhkar-count-v1", LOOK = "adhkar-look-v1";
  const GRADE = { "صحيح": "sahih", "حسن": "hasan", "مختلف فيه": "khilaf", "موقوف": "khilaf" };
  const NAMES = { 112: "سورة الإخلاص", 113: "سورة الفلق", 114: "سورة الناس" };
  const BASMALA = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";

  // ---------- ما يُحفظ على الجهاز ----------
  function load(key, base) { try { return Object.assign(base, JSON.parse(localStorage.getItem(key))); } catch (e) { return base; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  const look = load(LOOK, { zoom: 100, font: "Naskh", both: false });
  // اليوم يبدأ الثالثة ليلًا، حتى تبقى أذكار المساء محفوظة لمن تكملها بعد منتصف الليل
  const dayKey = () => { const d = new Date(Date.now() - 3 * 3600000); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"); };
  let state = load(STORE, { day: "", am: {}, pm: {} });
  function freshDay() {
    if (state.day === dayKey()) return false;
    state = { day: dayKey(), am: {}, pm: {} };
    return true;
  }
  const now = () => { const h = new Date().getHours(); return h >= 3 && h < 15 ? "am" : "pm"; };

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const times = n => n === 1 ? "مرة واحدة" : n <= 10 ? `${n} مرات` : `${n} مرة`;
  const list = p => ADHKAR.filter(d => (d.when === "both" || d.when === p) && (!look.both || d.t));
  const said = (p, d) => Math.min(d.n, state[p][d.id] || 0);

  const READER = () => `<div class="reader"><div class="tools">
    <button data-zoom="-1" aria-label="تصغير الخط">أ−</button><output class="zoom"></output><button data-zoom="1" aria-label="تكبير الخط">أ+</button>
    <select class="font" aria-label="نوع الخط"><option value="Naskh">خط النسخ</option><option value="Scheherazade">خط شهرزاد</option><option value="Amiri Local">الخط الأميري</option></select></div></div>
    <div class="chips" role="group" aria-label="أي الأذكار"><button data-both="0" aria-pressed="${!look.both}">كل الأذكار</button><button data-both="1" aria-pressed="${look.both}">ما اتفق عليه الكتابان</button></div>`;
  function applyLook() {
    document.documentElement.style.setProperty("--fs", look.zoom / 100);
    document.documentElement.style.setProperty("--reading", `"${look.font}"`);
    document.querySelectorAll(".zoom").forEach(o => o.textContent = look.zoom + "%");
    document.querySelectorAll(".font").forEach(s => s.value = look.font);
    document.querySelectorAll("[data-zoom]").forEach(b => b.disabled = b.dataset.zoom < 0 ? look.zoom <= 80 : look.zoom >= 220);
  }

  // ---------- بطاقة الذكر ----------
  function matn(d, p) {
    if (!d.q) return `<p class="matn">${esc(p === "pm" && d.pm || d.am)}</p>`;
    const ay = (s, a, b) => { let o = []; for (let i = a; i <= b; i++) o.push(esc(AYAT[s + ":" + i]) + (a === b ? "" : `\u00a0<span class="num">﴿${i}﴾</span>`)); return o.join(" "); };
    return d.q.map(([s, a, b]) => `<p class="matn quran"><small>${NAMES[s] || "آية الكرسي · البقرة 255"}</small>${NAMES[s] ? BASMALA + "<br>" : ""}${ay(s, a, b)}</p>`).join("");
  }
  function counter(d, p) {
    const left = d.n - said(p, d);
    return left ? `<b>${left}</b><span>${d.n === 1 ? "اضغطي بعد قراءته" : left === d.n ? `اضغطي مع كل مرة (${times(d.n)})` : `بقي من ${d.n}`}</span>` : `<span>تمّ &#10003;</span>`;
  }
  const card = (d, i, all, p) => `<article class="card dhikr" data-id="${d.id}">
      <header><span class="no">${i + 1} من ${all}</span><span class="kind ${GRADE[d.g]}">${d.g}</span></header>
      ${matn(d, p)}
      ${d.note ? `<p class="note">${esc(d.note)}</p>` : ""}
      <button class="count" data-count="${d.id}"></button>
      <div class="row"><details><summary>المصدر والفضل</summary>
        ${d.f ? `<p><b>${d.id === 10 || d.id === 11 ? "في الحديث" : "فضله"}:</b> ${esc(d.f)}</p>` : ""}
        <p><b>التخريج:</b> ${esc(d.s)}</p>
        ${d.w ? `<p class="warn">${esc(d.w)}</p>` : ""}
        <p><b>الكتاب:</b> «حصن المسلم» ص ${d.h}${d.t ? `، و«تحفة الأخيار» ص ${d.t}` : ". وليس في فصل الصباح والمساء من «تحفة الأخيار»"}.</p></details>
        <button class="again" data-again="${d.id}">إعادة</button></div>
    </article>`;

  let view = "am";
  const byId = id => ADHKAR.find(d => d.id === +id);
  function paint() {
    const ds = list(view), done = ds.filter(d => said(view, d) >= d.n).length;
    app.querySelectorAll(".dhikr").forEach(el => {
      const d = byId(el.dataset.id), full = said(view, d) >= d.n, b = el.querySelector(".count");
      el.classList.toggle("done", full);
      b.innerHTML = counter(d, view); b.disabled = full;
      el.querySelector(".again").hidden = !said(view, d);
    });
    document.getElementById("bar").style.width = Math.round(done * 100 / ds.length) + "%";
    document.getElementById("barText").textContent = done === ds.length ? "أتممتِ الأذكار، تقبّل الله منكِ" : `قرأتِ ${done} من ${ds.length}`;
    document.getElementById("finish").hidden = done !== ds.length;
  }
  function viewList(p) {
    view = p; if (freshDay()) save(STORE, state);
    setTab(p);
    const ds = list(p);
    app.innerHTML = `<section class="card hero"><div class="label">${p === now() ? "الآن وقتها" : "أذكار"}</div><h2>أذكار ${p === "am" ? "الصباح" : "المساء"}</h2><div class="meta">${ds.length} ذكرًا · من «حصن المسلم» و«تحفة الأخيار»</div></section>
      ${READER()}
      <div class="sticky"><span id="barText" role="status"></span><div class="progress"><div id="bar"></div></div></div>
      ${ds.map((d, i) => card(d, i, ds.length, p)).join("")}
      <section class="card hero" id="finish" hidden><h2>أتممتِ أذكار ${p === "am" ? "الصباح" : "المساء"}</h2><div class="meta">تقبّل الله منكِ. يبدأ العدّاد من جديد كل يوم.</div></section>
      <div class="center"><button class="link" id="resetAll">بدء الأذكار من جديد</button></div>`;
    paint(); applyLook();
  }
  function viewAbout() {
    view = "about"; setTab("about");
    app.innerHTML = `<section class="card hero"><h2>عن هذا القسم</h2><div class="meta">24 ذكرًا بمصادرها ودرجاتها</div></section>
      <section class="card"><strong>من أين أُخذت الأذكار؟</strong>
        <p>من «حصن المسلم» لسعيد بن وهف القحطاني، ومن «تحفة الأخيار» للشيخ ابن باز. 16 ذكرًا موجودة في الكتابين، و8 من «حصن المسلم» وحده.</p>
        <p>نص الأذكار بلفظ «حصن المسلم»، ونص الآيات من المصحف برواية حفص.</p></section>
      <section class="card"><strong>ما معنى الدرجات؟</strong>
        <p><span class="kind sahih">صحيح</span> <span class="kind hasan">حسن</span> ثابت بحسب ما ذكره الكتابان.</p>
        <p><span class="kind khilaf">مختلف فيه</span> حسّنه بعض العلماء وضعّفه بعضهم، والخلاف مكتوب تحت «المصدر والفضل». نُقل هذا الخلاف من خارج الكتابين: الدرر السنية، والإسلام سؤال وجواب، وشرح خالد السبت لحصن المسلم.</p>
        <p><span class="kind khilaf">موقوف</span> من كلام الصحابي.</p></section>
      <section class="card"><strong>متى تُقال؟</strong>
        <p>قال ابن باز إن الأمر موسّع: الصباح أول النهار، بعد صلاة الفجر أو بعد طلوع الشمس، والمساء آخر النهار وأول الليل، قبل الغروب أو بعده.</p>
        <p>التطبيق يفتح على الأنسب للوقت، ويمكنك الانتقال بينهما متى شئتِ.</p></section>
      <section class="card"><strong>العدّاد</strong>
        <p>ما تعدّينه يبقى في جهازك وحده ولا يراه أحد، ويعود إلى البداية كل يوم.</p></section>`;
    applyLook();
  }
  function setTab(v) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === v));
    if (v !== "about") document.body.classList.toggle("pm", v === "pm");
  }
  const show = v => { v === "about" ? viewAbout() : viewList(v); window.scrollTo(0, 0); };

  // ---------- الأحداث ----------
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.addEventListener("click", e => {
    const at = s => e.target.closest(s);
    let b;
    if ((b = at("[data-count]"))) {
      if (freshDay()) save(STORE, state);
      const d = byId(b.dataset.count);
      if (said(view, d) >= d.n) return paint();
      state[view][d.id] = said(view, d) + 1; save(STORE, state); paint();
      if (said(view, d) === d.n) {
        if (navigator.vibrate) navigator.vibrate(40);
        let next = b.closest(".dhikr").nextElementSibling;
        while (next && next.classList.contains("done")) next = next.nextElementSibling;
        if (next && !next.hidden) setTimeout(() => {
          next.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
          const c = next.querySelector(".count"); if (c) c.focus({ preventScroll: true });
        }, 250);
      }
    } else if ((b = at("[data-again]"))) { delete state[view][b.dataset.again]; save(STORE, state); paint(); }
    else if (at("#resetAll")) { state[view] = {}; save(STORE, state); paint(); window.scrollTo(0, 0); }
    else if ((b = at("[data-zoom]"))) { look.zoom = Math.max(80, Math.min(220, look.zoom + 10 * b.dataset.zoom)); save(LOOK, look); applyLook(); }
    else if ((b = at("[data-both]"))) { look.both = b.dataset.both === "1"; save(LOOK, look); viewList(view); }
  });
  document.addEventListener("change", e => {
    if (!e.target.matches(".font")) return;
    look.font = e.target.value; save(LOOK, look); applyLook();
  });
  tabs.forEach(t => t.addEventListener("click", () => show(t.dataset.view)));
  // عند العودة إلى التطبيق في يوم جديد يبدأ العدّاد من جديد
  document.addEventListener("visibilitychange", () => { if (!document.hidden && view !== "about" && state.day !== dayKey()) show(now()); });

  // رابط مباشر: ‎#am للصباح و ‎#pm للمساء
  const h = location.hash.slice(1);
  show(["am", "pm", "about"].includes(h) ? h : now());

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
