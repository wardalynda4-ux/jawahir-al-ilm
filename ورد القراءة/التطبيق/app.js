// ورد القراءة — جواهر العلم
// البيانات كلها محلية: data/quran-hafs.js (نص المصحف) و data/pages.js (بداية كل صفحة وجزء)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "qiraa-plan-v1", LOOK = "qiraa-look-v1", LAST = PAGE_START.length;
  const BASMALA = QURAN_TEXT[0][0];
  const PLANS = [[30, "ختمة في شهر"], [40, "ختمة في أربعين يومًا"], [60, "ختمة في شهرين"], [0, "خطة حرة"]];

  // ---------- ما يُحفظ على الجهاز ----------
  function load(key, base) { try { return Object.assign(base, JSON.parse(localStorage.getItem(key))); } catch (e) { return base; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  const look = load(LOOK, { zoom: 100 });
  // plan: days (0 = حرة)، per صفحات اليوم في الخطة، pos أول صفحة لم تُقرأ، end آخر يوم، today ورد اليوم، paused يوم الإيقاف، khatmat عدد الختمات
  let S = load(STORE, { plan: null, khatmat: 0 }), undo = null;
  const keep = () => save(STORE, S);

  // ---------- الأيام: اليوم يبدأ الثالثة ليلًا حتى تُحسب القراءة بعد منتصف الليل لليلتها ----------
  function today() { const d = new Date(Date.now() - 3 * 3600000); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000; }
  const dateText = n => new Intl.DateTimeFormat("ar-u-nu-latn-ca-gregory", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(n * 86400000));

  // ---------- الخطة ----------
  function start(days, per, from) {
    const rest = LAST - from + 1;
    S.plan = { days, per: days ? Math.ceil(rest / days) : per, pos: from, end: days ? today() + days - 1 : null, today: null, paused: null };
    undo = null; keep();
  }
  // صفحات اليوم: يُوزَّع الباقي على ما بقي من الأيام، ولا يتجاوز ضعف المقدار المعتاد مهما تأخرت القارئة
  function amount(p) {
    if (!p.days) return p.per;
    const left = p.end - today() + 1, rest = LAST - p.pos + 1;
    return left < 1 ? p.per : Math.max(1, Math.min(2 * p.per, Math.ceil(rest / left)));
  }
  function assign() {
    const p = S.plan;
    if (!p || p.paused || p.pos > LAST) return;
    if (!p.today || p.today.day !== today()) { p.today = { day: today(), from: p.pos, to: Math.min(LAST, p.pos + amount(p) - 1) }; undo = null; keep(); }
  }
  const isDone = p => p.pos > p.today.to;
  function expected(p) { // متى تنتهي الختمة لو استمرت على هذا المقدار
    const rest = LAST - p.pos + 1, now = p.today && isDone(p) ? 1 : 0;
    if (!p.days) return today() + now + Math.ceil(rest / p.per) - 1;
    return Math.max(p.end, today() + now + Math.ceil(rest / (2 * p.per)) - 1);
  }
  function readTo(page) {
    const p = S.plan;
    undo = JSON.stringify(S);
    p.pos = page + 1;
    if (p.pos > LAST) S.khatmat++;
    keep();
  }
  function pause() { S.plan.paused = today(); keep(); }
  function resume() { const p = S.plan; if (p.end) p.end += today() - p.paused; p.paused = null; p.today = null; keep(); }

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plain = s => String(s).normalize("NFC").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
  const name = s => QURAN_SURAH_NAMES[s - 1];
  const pages = n => n === 1 ? "صفحة واحدة" : n === 2 ? "صفحتان" : n % 100 >= 3 && n % 100 <= 10 ? `${n} صفحات` : `${n} صفحة`;
  const after = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] >= b[1]);
  const pageOf = (s, a) => { let n = 1; while (n < LAST && after([s, a], PAGE_START[n])) n++; return n; };
  const juzOf = n => { const [s, a] = PAGE_START[n - 1]; let j = 30; while (j > 1 && !after([s, a], JUZ_START[j - 1])) j--; return j; };
  const span = (a, b) => a === b ? `صفحة ${a}` : `من صفحة ${a} إلى صفحة ${b}`;
  // آيات الصفحة [سورة، آية]
  function ayatOf(n) {
    let [s, a] = PAGE_START[n - 1]; const end = PAGE_START[n], out = [];
    while (s <= 114 && !(end && s === end[0] && a === end[1])) { out.push([s, a]); if (++a > QURAN_TEXT[s - 1].length) { s++; a = 1; } }
    return out;
  }
  const surahsIn = (a, b) => { const x = PAGE_START[a - 1][0], l = ayatOf(b), y = l[l.length - 1][0]; return x === y ? `سورة ${name(x)}` : `${name(x)} – ${name(y)}`; };

  function mushaf(n, foot, read) {
    const list = ayatOf(n); let html = "", open = false;
    const close = () => { if (open) { html += "</p>"; open = false; } };
    for (const [s, a] of list) {
      if (a === 1) { close(); html += `<h3 class="sname">سورة ${esc(name(s))}</h3>${s === 1 || s === 9 ? "" : `<p class="basmala">${BASMALA}</p>`}`; }
      if (!open) { html += `<p class="mtext">`; open = true; }
      html += `${esc(QURAN_TEXT[s - 1][a - 1])}\u00a0<span class="num">﴿${a}﴾</span> `;
    }
    close();
    return `<article class="card mpage ${read ? "read" : ""}" id="p${n}"><header><span>${esc(surahsIn(n, n))}</span><span>الجزء ${juzOf(n)}</span></header>${html}<footer><span>${n}</span>${foot || ""}</footer></article>`;
  }

  const READER = `<div class="reader"><div class="tools"><button data-zoom="-1" aria-label="تصغير الخط">أ−</button><output class="zoom"></output><button data-zoom="1" aria-label="تكبير الخط">أ+</button></div></div>`;
  function applyLook() {
    document.documentElement.style.setProperty("--fs", look.zoom / 100);
    document.querySelectorAll(".zoom").forEach(o => o.textContent = look.zoom + "%");
    document.querySelectorAll("[data-zoom]").forEach(b => b.disabled = b.dataset.zoom < 0 ? look.zoom <= 80 : look.zoom >= 220);
  }
  let view = "home";
  function draw(v, back, html, y) {
    view = v;
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === v));
    backBtn.hidden = !back; backBtn.onclick = back || null;
    app.innerHTML = html; applyLook();
    if (y !== null) window.scrollTo(0, y || 0);
  }

  // ---------- وردي ----------
  function viewHome() {
    const p = S.plan;
    if (!p) return viewPlan();
    assign();
    const read = Math.min(LAST, p.pos - 1), pct = Math.floor(read * 100 / LAST);
    const bar = `<section class="card"><strong>ختمتك</strong><div class="progress"><div style="width:${pct}%"></div></div>
        <small>${read ? `وصلتِ إلى صفحة ${read} من ${LAST} (${pct}%)` : "لم تبدئي القراءة بعد."}${p.pos <= LAST && !p.paused ? `<br>تنتهي بإذن الله ${esc(dateText(expected(p)))} على هذا المقدار.` : ""}${S.khatmat ? `<br>عدد ختماتك هنا: ${S.khatmat}` : ""}</small></section>`;
    if (p.pos > LAST) return draw("home", null, `<section class="card hero"><div class="label">الحمد لله</div><h2>أتممتِ الختمة</h2><div class="meta">تقبّل الله منكِ وجعله حجةً لكِ.</div><button class="btn" data-again>ابدئي ختمة جديدة</button><br>${undo ? `<button class="link" data-undo style="margin-top:12px">تراجع</button>` : ""}</section>${bar}`);
    if (p.paused) return draw("home", null, `<section class="card hero"><div class="label">الختمة متوقفة مؤقتًا</div><h2>مكانك محفوظ: صفحة ${p.pos}</h2><div class="meta">أيام التوقف لا تُحسب عليك.</div><button class="btn" data-resume>أكمل ختمتي</button></section>${bar}`);
    const t = p.today, done = isDone(p), from = done ? t.from : p.pos;
    draw("home", null, `<section class="card hero"><div class="label">${done ? "قرأتِ وردك اليوم" : p.pos > t.from ? "بقي من وردك اليوم" : "وردك اليوم"}</div>
        <h2>${esc(surahsIn(from, t.to))}</h2><div class="meta">${span(from, t.to)} · ${pages(t.to - from + 1)}</div>
        ${done ? `<button class="btn ghost" data-more>أقرأ المزيد</button>` : `<button class="btn" data-read>${p.pos > t.from ? "تابعي القراءة" : "ابدئي القراءة"}</button>`}
        ${undo ? `<div class="center"><button class="link" data-undo>تراجع عن آخر تسجيل</button></div>` : ""}</section>${bar}
      <section class="card"><strong>أيام العذر أو السفر</strong><p class="note">أوقفي الختمة مؤقتًا، ثم أكمليها من مكانك متى شئتِ.</p><button class="link" data-pause>إيقاف مؤقت</button></section>
      <p class="hint">هذا وردك الخاص للتلاوة، وهو غير «ورد اليوم» الذي تدرسه الحلقة.</p>`);
  }
  function viewRead(keepScroll) {
    const p = S.plan;
    if (!p || p.paused || p.pos > LAST) return viewHome();
    assign();
    const t = p.today;
    let html = "";
    for (let n = t.from; n <= t.to; n++) html += mushaf(n, n < p.pos ? `<span>قُرئت &#10003;</span>` : n < t.to ? `<button class="link" data-to="${n}">قرأتُ إلى هنا</button>` : "", n < p.pos);
    draw("home", viewHome, `${READER}<p class="hint">${span(t.from, t.to)}. إن توقفتِ قبل النهاية فاضغطي «قرأتُ إلى هنا» ليُحفظ مكانك.</p>${html}
      <div class="center"><button class="btn" data-to="${t.to}" ${isDone(p) ? "hidden" : ""}>قرأتُ وردي اليوم</button></div>`, keepScroll ? null : 0);
    if (!keepScroll && p.pos > t.from && !isDone(p)) document.getElementById("p" + p.pos).scrollIntoView();
  }

  // ---------- الخطة ----------
  let pick = null;
  function viewPlan(fromPage) {
    const p = S.plan, f = fromPage || (p && p.pos <= LAST ? p.pos : 1);
    pick = { days: p ? p.days : 30, per: p && !p.days ? p.per : 4, from: f };
    draw("plan", null, `<section class="card hero"><div class="label">${p ? "خطتك" : "أهلًا بك"}</div><h2>كيف تحبين أن تقرئي؟</h2><div class="meta">اختاري خطة، ويمكنك تغييرها متى شئتِ دون أن يضيع مكانك.</div></section>
      <section class="card"><div class="plans" role="group" aria-label="الخطط"></div>
        <label class="field" id="perBox">عدد الصفحات كل يوم <input id="per" type="number" inputmode="numeric" min="1" max="100" value="${pick.per}"></label>
        <label class="field">أبدأ من صفحة <input id="from" type="number" inputmode="numeric" min="1" max="${LAST}" value="${f}"><span id="where" class="note" style="margin:0"></span></label>
        <p class="note" id="sum" role="status"></p>
        <button class="btn" data-save>${p ? "حفظ الخطة" : "ابدئي الختمة"}</button></section>
      <section class="card"><strong>كيف تعمل الخطة؟</strong><p class="note">إن فاتك يوم وُزّع الباقي على الأيام الباقية. وإن طال التأخر لم يزد وردك على ضعف المقدار المعتاد، وتأخّر موعد الختم بدلًا من ذلك.</p>
        <p class="note">الصفحات بترقيم مصحف المدينة (604 صفحات)، وفي الطبعات الأحدث قد يختلف أول الصفحة قليلًا في صفحات معدودة. وما تسجّلينه يبقى في جهازك وحده.</p></section>`);
    drawPick();
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
  function drawPick() {
    const rest = LAST - pick.from + 1;
    app.querySelector(".plans").innerHTML = PLANS.map(([d, t]) => `<button data-days="${d}" aria-pressed="${pick.days === d}"><span>${t}</span><small>${d ? "نحو " + pages(Math.ceil(rest / d)) + " كل يوم" : "تختارين عدد الصفحات"}</small></button>`).join("");
    document.getElementById("perBox").hidden = pick.days !== 0;
    document.getElementById("where").textContent = `سورة ${name(PAGE_START[pick.from - 1][0])}، الجزء ${juzOf(pick.from)}`;
    const days = pick.days || Math.ceil(rest / pick.per);
    document.getElementById("sum").textContent = `تنتهي الختمة بإذن الله ${dateText(today() + days - 1)}.`;
  }
  document.addEventListener("input", e => {
    if (e.target.id === "per") { pick.per = clamp(e.target.value, 1, 100); drawPick(); }
    if (e.target.id === "from") { pick.from = clamp(e.target.value, 1, LAST); drawPick(); }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "per") e.target.value = pick.per;
    if (e.target.id === "from") e.target.value = pick.from;
    if (e.target.id === "goto") { const n = clamp(e.target.value, 1, LAST); viewPage(n); }
  });

  // ---------- المصحف ----------
  let mode = "surah";
  function viewIndex(filter = "") {
    const f = plain(filter.trim());
    const row = (num, t, sub, n) => `<div class="lesson-row" role="button" tabindex="0" data-page="${n}"><div class="wird-num">${num}</div><div class="info"><strong>${esc(t)}</strong><small>${esc(sub)}</small></div></div>`;
    const rows = mode === "juz" ? JUZ_START.map(([s, a], k) => { const n = pageOf(s, a); return row(k + 1, `الجزء ${k + 1}`, `سورة ${name(s)}، الآية ${a} · صفحة ${n}`, n); })
      : QURAN_SURAH_NAMES.map((t, k) => [t, k]).filter(([t]) => !f || plain(t).includes(f)).map(([t, k]) => { const n = pageOf(k + 1, 1); return row(k + 1, `سورة ${t}`, `صفحة ${n} · عدد آياتها ${QURAN_TEXT[k].length}`, n); });
    draw("index", null, `<div class="chips" role="group" aria-label="الفهرس"><button data-mode="surah" aria-pressed="${mode === "surah"}">السور</button><button data-mode="juz" aria-pressed="${mode === "juz"}">الأجزاء</button></div>
      <label class="field" style="margin:0 0 12px">اذهبي إلى صفحة <input id="goto" type="number" inputmode="numeric" min="1" max="${LAST}"></label>
      ${mode === "surah" ? `<input class="search" id="search" aria-label="بحث" placeholder="ابحثي باسم السورة" value="${esc(filter)}">` : ""}${rows.join("") || `<div class="empty">لا توجد نتائج.</div>`}`, f ? null : 0);
    const s = document.getElementById("search");
    if (s) s.addEventListener("input", () => { const c = s.selectionStart; viewIndex(s.value); const x = document.getElementById("search"); x.focus(); x.setSelectionRange(c, c); });
  }
  function viewPage(n) {
    draw("index", () => viewIndex(), `${READER}${mushaf(n)}
      <div class="nav2"><button class="link" data-page="${n - 1}" ${n > 1 ? "" : "hidden"}>&#8594; السابقة</button><button class="link" data-page="${n + 1}" ${n < LAST ? "" : "hidden"} style="margin-inline-start:auto">التالية &#8592;</button></div>
      <div class="center"><button class="link" data-from="${n}">أبدأ وردي من هذه الصفحة</button></div>`);
  }

  // ---------- الأحداث ----------
  document.addEventListener("click", e => {
    const at = s => e.target.closest(s); let b;
    if ((b = at("[data-zoom]"))) { look.zoom = Math.max(80, Math.min(220, look.zoom + 10 * b.dataset.zoom)); save(LOOK, look); return applyLook(); }
    if ((b = at("[data-to]"))) { const p = S.plan; if (+b.dataset.to >= p.pos) readTo(+b.dataset.to); return isDone(p) ? viewHome() : viewRead(true); }
    if (at("[data-read]")) return viewRead();
    if (at("[data-more]")) { const p = S.plan; p.today = { day: today(), from: p.pos, to: Math.min(LAST, p.pos + p.per - 1) }; undo = null; keep(); return viewRead(); }
    if (at("[data-undo]")) { if (undo) { S = JSON.parse(undo); undo = null; keep(); } return viewHome(); }
    if (at("[data-pause]")) { pause(); return viewHome(); }
    if (at("[data-resume]")) { resume(); return viewHome(); }
    if (at("[data-again]")) { start(S.plan.days, S.plan.per, 1); return viewHome(); }
    if ((b = at("[data-days]"))) { pick.days = +b.dataset.days; return drawPick(); }
    if (at("[data-save]")) { start(pick.days, pick.per, pick.from); return viewHome(); }
    if ((b = at("[data-from]"))) return viewPlan(+b.dataset.from);
    if ((b = at("[data-mode]"))) { mode = b.dataset.mode; return viewIndex(); }
    if ((b = at("[data-page]"))) return viewPage(+b.dataset.page);
  });
  app.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); e.target.click(); }
  });
  const show = v => ({ home: viewHome, index: () => viewIndex(), plan: () => viewPlan() })[v]();
  tabs.forEach(t => t.addEventListener("click", () => show(t.dataset.view)));
  // عند العودة في يوم جديد يظهر ورد اليوم الجديد
  document.addEventListener("visibilitychange", () => { const p = S.plan; if (!document.hidden && view === "home" && p && !p.paused && p.today && p.today.day !== today()) viewHome(); });

  viewHome();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
