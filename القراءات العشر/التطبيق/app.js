// تطبيق القراءات العشر — جواهر العلم
// البيانات كلها محلية: data/qiraat.js (مواضع الخلاف من «البدور الزاهرة») و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const sheet = document.getElementById("sheet");
  const STORE = "qiraat-progress-v1";
  const LOOK = "qiraat-look-v1";
  const REF = "البدور الزاهرة في القراءات العشر المتواترة من طريقي الشاطبية والدرة، عبد الفتاح القاضي، دار الكتاب العربي، ط1، 1401هـ/1981م";
  const HAFS = 10;

  // القرّاء العشرة: [الاسم، لونه، [رقم الراوي، اسمه]…] وأرقام الرواة هي المستعملة في data/qiraat.js
  const QARIS = [
    ["نافع", "#1d4ed8", [1, "قالون"], [2, "ورش"]],
    ["ابن كثير", "#c2410c", [3, "البزي"], [4, "قنبل"]],
    ["أبو عمرو", "#15803d", [5, "الدوري"], [6, "السوسي"]],
    ["ابن عامر", "#7e22ce", [7, "هشام"], [8, "ابن ذكوان"]],
    ["عاصم", "#78563f", [9, "شعبة"], [10, "حفص"]],
    ["حمزة", "#b91c1c", [11, "خلف"], [12, "خلاد"]],
    ["الكسائي", "#0e7490", [13, "أبو الحارث"], [14, "الدوري"]],
    ["أبو جعفر", "#946200", [15, "ابن وردان"], [16, "ابن جماز"]],
    ["يعقوب", "#be1f7a", [17, "رويس"], [18, "روح"]],
    ["خلف العاشر", "#4b5a70", [19, "إسحاق"], [20, "إدريس"]]
  ].map(([n, c, ...r]) => ({ n, c, r }));
  const NOTE_C = "#b08d3c";
  const KINDS = { f: "الفرش", u: "الأصول", w: "أحكام الوقف" };

  // مواضع كل آية
  const byAyah = {};
  QIRAAT.forEach(e => (byAyah[e.s + ":" + e.a] ||= []).push(e));
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  const ready = wirds;

  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k))); } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const progress = load(STORE, { done: {} });
  // q: القارئ المختار (-1 = الكل)، r: راويه (0 = الراويان)، k: الأنواع الظاهرة
  const look = load(LOOK, { zoom: 100, font: "Naskh", q: -1, r: 0, k: "f" });
  const todayWird = () => ready.find(w => !progress.done[w.wird]) || ready[ready.length - 1];

  // ---------- طريقة العرض ----------
  const READER = document.querySelector(".sheet .reader").outerHTML;
  function applyLook() {
    const root = document.documentElement;
    root.style.setProperty("--fs", look.zoom / 100);
    root.style.setProperty("--reading", `"${look.font}"`);
    document.querySelectorAll(".zoom").forEach(o => o.textContent = look.zoom + "%");
    document.querySelectorAll(".font").forEach(s => s.value = look.font);
    document.querySelectorAll("[data-zoom]").forEach(b => b.disabled = b.dataset.zoom < 0 ? look.zoom <= 80 : look.zoom >= 220);
  }
  function setLook(change) { Object.assign(look, change); save(LOOK, look); applyLook(); }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-zoom]");
    if (b) setLook({ zoom: Math.max(80, Math.min(220, look.zoom + 10 * b.dataset.zoom)) });
  });
  document.addEventListener("change", e => { if (e.target.matches(".font")) setLook({ font: e.target.value }); });

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plain = s => String(s).normalize("NFC").replace(/[إأآ]/g, "ا").replace(/[\u064B-\u0652]/g, "");
  const name = s => QURAN_SURAH_NAMES[s - 1];
  const num = i => `<span class="num">﴿${i}﴾</span>`;
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");
  const words = e => QURAN_TEXT[e.s - 1][e.a - 1].split(" ").slice(e.w[0], e.w[1] + 1).join(" ");
  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // ---------- من يخالف حفصًا في الموضع ----------
  // e.d = أرقام الرواة الذين لهم وجه غير وجه حفص (ولو بخلف عنهم)
  QIRAAT.forEach((e, i) => {
    e.i = i;
    e.h = e.r.findIndex(r => r[2].includes(HAFS));
    e.d = new Set(e.r.flatMap((r, n) => n === e.h ? [] : [...r[2], ...r[3]]));
    e.n = !e.r.length; // نص من الكتاب لم تُقسم فيه القراءات على القرّاء
  });
  const sel = () => look.q < 0 ? null : QARIS[look.q].r.map(x => x[0]).filter(x => !look.r || x === look.r);
  const shown = e => look.k.includes(e.k) && (look.q < 0 || e.n || sel().some(x => e.d.has(x)));
  const listOf = (s, a) => (byAyah[s + ":" + a] || []).filter(shown);

  // نص الآية، وكل كلمة فيها خلاف زر ملوّن
  function ayahHtml(s, i) {
    const toks = QURAN_TEXT[s - 1][i - 1].split(" "), at = toks.map(() => []);
    listOf(s, i).forEach(e => { for (let t = e.w[0]; t <= e.w[1]; t++) at[t].push(e); });
    let h = "";
    for (let t = 0; t < toks.length;) {
      const key = at[t].map(e => e.i).join();
      let e = t + 1;
      while (e < toks.length && key && at[e].map(x => x.i).join() === key) e++;
      const text = esc(toks.slice(t, e).join(" "));
      if (!key) h += text + " ";
      else {
        const cs = look.q >= 0 ? [QARIS[look.q].c] : QARIS.filter(q => q.r.some(x => at[t].some(p => p.d.has(x[0])))).map(q => q.c);
        if (at[t].every(p => p.n)) cs.splice(0, 9, NOTE_C);
        const bars = `linear-gradient(to left,${cs.map((c, n) => `${c} ${n * 100 / cs.length}% ${(n + 1) * 100 / cs.length}%`).join(",")})`;
        h += `<span class="kh" role="button" tabindex="0" data-p="${key}" style="--bars:${bars};${cs.length === 1 ? `--c:${cs[0]};--soft:${cs[0]}14` : ""}">${text}</span> `;
      }
      t = e;
    }
    return h + num(i);
  }

  // ---------- لوحة الكلمة ----------
  // أسماء أصحاب الوجه: القارئ إن اتفق راوياه، وإلا فالراوي
  function whoHtml(full, half) {
    const out = [];
    QARIS.forEach(q => {
      for (const [list, cls] of [[full, ""], [half, "half"]]) {
        const r = q.r.filter(x => list.includes(x[0]));
        if (!r.length) continue;
        const t = r.length === 2 ? q.n : `${r[0][1]} ${from(q.n)}`;
        out.push(`<span class="${cls}" style="--c:${q.c}">${t}${cls ? " (بخلف عنه)" : ""}</span>`);
      }
    });
    return out.join("");
  }
  const pages = p => p[0] === p[1] ? `ص ${p[0]}` : `ص ${p[0]}–${p[1]}`;
  function placeHtml(e) {
    return `<section class="place"><h3><span class="w">${esc(words(e))}</span><span>${esc(e.c)}</span><span class="tag">${KINDS[e.k]}</span></h3>
      ${e.r.map((r, n) => `<div class="read${n === e.h ? " hafs" : ""}">${r[0] ? `<span class="t">${esc(r[0])}</span>` : ""}<span class="d">${esc(r[1])}${n === e.h && !r[1].includes("حفص") ? " <small>(ومنهم حفص)</small>" : ""}</span><div class="who">${whoHtml(r[2], r[3])}</div></div>`).join("")}
      ${e.n ? `<p class="note">فصّل الكتاب هذا الموضع تفصيلًا لم يُقسَّم هنا على القرّاء؛ اقرئي نص الكتاب.</p>` : ""}
      ${e.v === 0 ? `<p class="note">استُخرج هذا الموضع من نص الكتاب، ولم يوجد له مقابل في المصدر الثاني الذي قوبلت به القراءات؛ راجعي نص الكتاب.</p>` : ""}
      ${e.x ? `<p class="note">ذكر الكتاب هذه القاعدة في موضع سابق، وهي تشمل هذا الموضع.</p>` : ""}
      <details${e.n ? " open" : ""}><summary>نص الكتاب، ${pages(e.p)}</summary><div class="book">${esc(e.b)}</div></details></section>`;
  }
  let cur = "", order = [];
  function openPlaces(key) {
    cur = key;
    order = [...app.querySelectorAll(".kh")].map(x => x.dataset.p);
    app.querySelectorAll(".kh").forEach(x => x.classList.toggle("on", x.dataset.p === key));
    const list = key.split(",").map(i => QIRAAT[i]).sort((x, y) => "fuw".indexOf(x.k) - "fuw".indexOf(y.k)), e = list[0];
    document.getElementById("sheetTitle").textContent = `سورة ${name(e.s)}، الآية ${e.a}`;
    const body = document.getElementById("sheetBody");
    body.innerHTML = list.map(placeHtml).join("");
    const i = order.indexOf(key);
    document.getElementById("prevAyah").disabled = i <= 0;
    document.getElementById("nextAyah").disabled = i < 0 || i >= order.length - 1;
    if (!sheet.open) sheet.showModal();
    applyLook();
    body.scrollTop = 0;
  }
  const move = d => openPlaces(order[order.indexOf(cur) + d]);
  document.getElementById("sheetClose").addEventListener("click", () => sheet.close());
  document.getElementById("prevAyah").addEventListener("click", () => move(-1));
  document.getElementById("nextAyah").addEventListener("click", () => move(1));
  sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener("close", () => app.querySelectorAll(".kh.on").forEach(e => e.classList.remove("on")));

  // ---------- الورد ----------
  // بعد «عن» يُجرّ الاسم: أبو عمرو ← أبي عمرو
  const from = n => "عن " + n.replace(/^أبو /, "أبي ");
  const REVIEW = `<p class="review">نسخة للمراجعة: لا تُعتمد في القراءة حتى تراجعها أخت متقنة للقراءات. والتلقي يكون عن المقرئين.</p>`;
  function viewWird(n) {
    const w = ready.find(x => x.wird === n);
    if (!w) return viewWirds();
    setTab("wirds", () => viewWirds());
    const next = ready.find(x => x.wird === n + 1);
    const draw = () => {
      const q = QARIS[look.q];
      const count = w.parts.reduce((t, [s, a, b]) => t + QIRAAT.filter(e => e.s === s && e.a >= a && e.a <= b && shown(e)).length, 0);
      app.innerHTML = `<section class="card hero"><div class="label">الورد ${n}</div><h2>${esc(titleOf(w))}</h2><div class="meta">${esc(place(w))}</div></section>
        ${REVIEW}
        <div class="qaris"><button class="all" data-q="-1" aria-pressed="${look.q < 0}">كل القراءات</button>
          ${QARIS.map((x, i) => `<button data-q="${i}" style="--c:${x.c}" aria-pressed="${look.q === i}">${x.n}</button>`).join("")}</div>
        ${q ? `<div class="rawis" style="--c:${q.c}"><button data-r="0" aria-pressed="${!look.r}">الراويان</button>${q.r.filter(x => x[0] !== HAFS).map(x => `<button data-r="${x[0]}" aria-pressed="${look.r === x[0]}">${x[1]}</button>`).join("")}</div>` : ""}
        <div class="kinds">${Object.entries(KINDS).map(([k, t]) => `<button data-kind="${k}" aria-pressed="${look.k.includes(k)}">${t}</button>`).join("")}</div>
        ${READER}
        <p class="hint">${count ? (q ? `الملوّن ما يخالف فيه ${look.r ? `${q.r.find(x => x[0] === look.r)[1]} ${from(q.n)}` : q.n} رواية حفص (${count}). ` : `ألوان الخط تحت الكلمة هي ألوان القرّاء الذين يخالفون رواية حفص (${count}). `) + "اضغطي على الكلمة لترى القراءات." : "لا يوجد في هذا الورد موضع بهذا الاختيار." + (look.k.length < 3 ? " جرّبي إظهار بقية الأنواع." : "")}</p>
        ${w.parts.map(([s, a, b]) => { let h = ""; for (let i = a; i <= b; i++) h += ayahHtml(s, i) + " "; return (w.parts.length > 1 ? `<h2 class="surah-h">سورة ${esc(name(s))}</h2>` : "") + `<section class="card mushaf">${h}</section>`; }).join("")}
        ${look.k.includes("u") ? `<p class="hint">تُلوَّن الأصول في المواضع التي ذكرها الكتاب وفي الكلمة نفسها إذا تكررت، وقد تجري القاعدة في كلمات أخرى غير ملوّنة.</p>` : ""}
        <p class="source">المصدر: ${esc(REF)}. نص الآيات برواية حفص من مجمع الملك فهد.</p>
        <div class="center"><button class="btn ${progress.done[n] ? "ghost" : ""}" id="doneBtn">${progress.done[n] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد"}</button></div>
        ${next ? `<div class="center"><button class="link" data-open="${next.wird}">الورد التالي: ${esc(titleOf(next))}</button></div>` : ""}`;
      applyLook();
    };
    redraw = draw;
    draw();
    document.title = `الورد ${n} | القراءات العشر`;
  }
  let redraw = null;

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home");
    const t = todayWird();
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ابدئي من هنا</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(place(t))}</div>
        <button class="btn" data-open="${t.wird}">افتحي الورد</button>
      </section>
      ${REVIEW}
      <section class="card">
        <strong>كيف أقرأ الألوان؟</strong>
        <p>لكل قارئ من العشرة لون. إذا خالف القارئ رواية حفص في كلمة ظهر لونه تحتها. اختاري قارئًا واحدًا لتظهر كلماته وحدها، واضغطي على الكلمة لترى كل قراءة ومن قرأ بها ونص الكتاب.</p>
        <p><b>الفرش</b>: خلاف خاص بكلمة بعينها، مثل «مالك» و«ملك». <b>الأصول</b>: قواعد تتكرر، كالمد والإمالة والإدغام. <b>أحكام الوقف</b>: ما يتغيّر عند الوقف على الكلمة.</p>
      </section>
      <section class="card">
        <strong>ما في التطبيق</strong>
        <div class="stats"><div><b>${ready.length}</b>وردًا</div><div><b>${QIRAAT.length}</b>موضعًا</div><div><b>${QIRAAT.filter(e => e.k === "f").length}</b>منها فرش</div></div>
        <p>المصحف كله. قوبل ${QIRAAT.filter(e => e.v === 1).length} موضعًا بمصدر ثانٍ أو بنص الكتاب مباشرة، والباقي استُخرج من نص الكتاب ولم يوجد له مقابل، ويظهر ذلك في بطاقة الكلمة. وما قال فيه الكتاب «جلي» أو «لا يخفى» دون تفصيل لم يُضف إلا إذا سبق شرح الكلمة نفسها.</p>
        <p class="source">المصدر: ${esc(REF)}.</p>
      </section>`;
  }

  // ---------- قائمة الأوراد ----------
  function viewWirds() {
    setTab("wirds");
    app.innerHTML = ready.map(w => `
      <div class="lesson-row" role="button" tabindex="0" data-open="${w.wird}">
        <div class="wird-num">${w.wird}</div>
        <div class="info"><strong>${esc(titleOf(w))}</strong><small>${esc(place(w))}</small></div>
        ${progress.done[w.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
      </div>`).join("");
  }

  // ---------- القرّاء ----------
  function viewQaris() {
    setTab("qaris");
    app.innerHTML = `<p class="hint">القرّاء العشرة ورواتهم العشرون، بنص الكتاب (ص 7–9).</p>` + QIRAAT_BIOS.map(([n, a, b], i) => `
      <section class="card qari" style="--c:${QARIS[i].c}"><h3>${n}</h3><p>${esc(a)}</p><details><summary>راوياه: ${QARIS[i].r.map(x => x[1]).join(" و")}</summary><p>${esc(b)}</p></details></section>`).join("") + `<p class="source">المصدر: ${esc(REF)}.</p>`;
  }

  // ---------- التنقل ----------
  function act(target) {
    const p = target.closest("[data-p]");
    if (p) return openPlaces(p.dataset.p);
    const w = target.closest("[data-open]");
    if (w) { viewWird(+w.dataset.open); return window.scrollTo(0, 0); }
    const q = target.closest("[data-q]"), r = target.closest("[data-r]"), k = target.closest("[data-kind]");
    if (q) setLook({ q: +q.dataset.q, r: 0 });
    else if (r) setLook({ r: +r.dataset.r });
    else if (k) {
      const t = k.dataset.kind, on = look.k.includes(t) ? look.k.replace(t, "") : look.k + t;
      setLook({ k: on || t });
    } else return;
    redraw();
  }
  app.addEventListener("click", e => act(e.target));
  app.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button") { e.preventDefault(); act(e.target); }
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, wirds: viewWirds, qaris: viewQaris })[t.dataset.view]();
    window.scrollTo(0, 0);
  }));

  // رابط مباشر من بقية الموقع: ‎#wird-2 يفتح الورد
  function route() {
    const m = /^wird-(\d+)$/.exec(location.hash.slice(1));
    if (m) viewWird(+m[1]); else viewHome();
  }
  applyLook();
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
