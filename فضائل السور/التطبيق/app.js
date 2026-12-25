// فضائل السور — جواهر العلم
// البيانات كلها محلية: data/fadail.js (الأحاديث) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "fadail-progress-v1", LOOK = "fadail-look-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  const GRADE = { "صحيح": "sahih", "حسن": "hasan", "مختلف فيه": "khilaf" };

  // ---------- ما يُحفظ على الجهاز ----------
  function load(key, base) { try { return Object.assign(base, JSON.parse(localStorage.getItem(key))); } catch (e) { return base; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  const progress = load(STORE, { done: {} });
  const look = load(LOOK, { zoom: 100, font: "Naskh", sahihOnly: false });

  function todayWird() {
    if (SETTINGS.startDate) {
      const days = Math.floor((Date.now() - new Date(SETTINGS.startDate + "T00:00:00")) / 86400000);
      return wirds[Math.max(0, Math.min(wirds.length - 1, days * (SETTINGS.lessonsPerDay || 1)))];
    }
    return wirds.find(w => !progress.done[w.wird]) || wirds[wirds.length - 1];
  }

  // ---------- حجم الخط ونوعه، ومرشّح الدرجة ----------
  const READER = `<div class="reader"><div class="tools">
    <button data-zoom="-1" aria-label="تصغير الخط">أ−</button><output class="zoom"></output><button data-zoom="1" aria-label="تكبير الخط">أ+</button>
    <select class="font" aria-label="نوع الخط"><option value="Naskh">خط النسخ</option><option value="Scheherazade">خط شهرزاد</option><option value="Amiri Local">الخط الأميري</option></select></div></div>`;
  const filterChips = () => `<div class="chips" role="group" aria-label="درجة الأحاديث"><button data-sahih="0" aria-pressed="${!look.sahihOnly}">كل الأحاديث</button><button data-sahih="1" aria-pressed="${look.sahihOnly}">الصحيح والحسن فقط</button></div>`;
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
  const plain = s => String(s).normalize("NFC").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
  const name = s => QURAN_SURAH_NAMES[s - 1];
  const ayat = s => QURAN_TEXT[s - 1].length;
  const info = s => FADAIL_SURAHS[s - 1];
  const item = k => FADAIL_ITEMS[k];
  const shown = k => !look.sahihOnly || item(k).g !== "مختلف فيه";
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");
  const range = (a, b) => a === b ? `الآية ${a}` : `الآيات ${a}–${b}`;
  // عدد الأحاديث بصيغة عربية صحيحة
  const count = n => n === 0 ? "لا فضائل خاصة" : n === 1 ? "فضيلة واحدة" : n === 2 ? "فضيلتان" : n <= 10 ? `${n} فضائل` : `${n} فضيلة`;
  // ألفاظ الآيات بين ﴿ ﴾ بخط المصحف
  const rich = t => esc(t).replace(/﴿[^﴾]*﴾/g, m => `<span class="qv${/\u06E1/.test(m) ? " mq" : ""}">${m}</span>`);
  const SOURCE = `<p class="source">الأحاديث من «الأحاديث الثابتة في فضائل سور وآيات القرآن» لمحمد بن رزق الطرهوني، والتخريج من كتابه الكامل «موسوعة فضائل سور وآيات القرآن، القسم الصحيح» ومن «عقد الدرر فيما صح في فضائل السور» لأيمن أبانمي، وما لا يصح من «فضائل سور القرآن الكريم كما حققها العلامة الألباني» جمع أبي خطاب العوضي.</p>`;

  function hadith(k) {
    const d = item(k);
    const src = d.t ? `<b>التخريج (${esc(d.tb)}):</b> ${d.t.map(esc).join("<br>")}${d.by ? ` <span>(من رواية ${esc(d.by)})</span>` : ""}`
      : `صحّحه الطرهوني في «الأحاديث الثابتة»، ولا تذكر هذه النسخة المختصرة من كتابه من أخرج الحديث.`;
    return `<article class="card hadith" data-k="${k}"><header><h3>${rich(d.h)}</h3><span class="kind ${GRADE[d.g]}">${d.g}</span></header>
      <div class="tafsir">${d.p.map(p => `<p>${rich(p)}</p>`).join("")}</div>
      ${d.note ? `<p class="note">${rich(d.note)}</p>` : ""}${d.w ? `<p class="warn">${rich(d.w)}</p>` : ""}
      <p class="takhrij">${src}${d.x ? `<br>هذا الحديث زيادة من «${esc(d.x)}»، وليس في كتاب الطرهوني.` : ""}</p></article>`;
  }
  const weakCard = w => `<article class="card hadith no"><header><span class="kind daif">${w.g}</span></header>
      <div class="tafsir"><p>${rich(w.p)}</p></div><p class="takhrij">${esc(w.r)}<br><b>نقلًا عن:</b> ${esc(w.b)}</p></article>`;
  function weakBlock(s) {
    const d = info(s);
    if (look.sahihOnly || !d.w.length) return "";
    return `<details class="fold weak"><summary>أحاديث منتشرة لا تصح في سورة ${esc(name(s))} (${d.w.length})</summary>
      <p class="hint">ذُكرت هنا للتنبيه عليها، لا للعمل بها.</p>${d.wn ? `<p class="warn">${esc(d.wn)}</p>` : ""}${d.w.map(weakCard).join("")}</details>`;
  }
  const mainNote = d => d.n ? `<p class="hint">قال الطرهوني: ${esc(d.n)}</p>` : "";
  const nothing = `<p class="hint">ما ورد هنا مختلف في صحته، فلا يظهر مع «الصحيح والحسن فقط».</p>`;
  const cards = ks => { const v = ks.filter(shown); return v.length ? v.map(hadith).join("") : ks.length ? nothing : ""; };
  // فضائل الآيات مجمّعة حسب موضعها
  function ayahGroups(s, from, to) {
    const g = new Map();
    info(s).a.filter(([a, b]) => a <= to && b >= from).forEach(([a, b, k]) => { const id = a + "-" + b; if (!g.has(id)) g.set(id, { a, b, ks: [] }); g.get(id).ks.push(k); });
    return [...g.values()];
  }
  const ayahBlock = (s, g) => `<h3 class="group-h"><span class="gem"></span> فضل ${range(g.a, g.b)} من سورة ${esc(name(s))}</h3>
    ${g.b - g.a < 3 ? `<div class="card ayah">${QURAN_TEXT[s - 1].slice(g.a - 1, g.b).map(esc).join(" ۝ ")}</div>` : ""}${cards(g.ks)}`;

  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }
  // إعادة رسم الصفحة الحالية عند تغيير المرشّح
  let redraw = null;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-sahih]");
    if (!b) return;
    look.sahihOnly = b.dataset.sahih === "1"; save(LOOK, look);
    const y = window.scrollY; if (redraw) redraw(); window.scrollTo(0, y);
  });

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home"); redraw = null;
    const t = todayWird(), done = wirds.filter(w => progress.done[w.wird]).length;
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
        <p>ما ورد عن النبي ﷺ وأصحابه في فضل كل سورة، وفضل آيات مخصوصة منها، مع درجة كل حديث.</p>
        <p><span class="kind sahih">صحيح</span> <span class="kind hasan">حسن</span> أحاديث ثابتة.<br>
        <span class="kind khilaf">مختلف فيه</span> صحّحه بعض العلماء وضعّفه بعضهم، والخلاف مكتوب تحته.<br>
        <span class="kind daif">لا يصح</span> أحاديث منتشرة ضعيفة أو موضوعة، مجموعة وحدها في آخر السورة للتنبيه عليها.</p>
        <p class="note">سقطت من النسخة الرقمية لكتاب الطرهوني ألفاظ الآيات وبعض الرموز، فأُعيدت الآيات من نص المصحف، وقوبلت على كتابه الكامل.</p>
        ${SOURCE}
      </section>`;
  }

  // ---------- الورد ----------
  function viewWird(n) {
    const w = wirds.find(x => x.wird === n);
    if (!w) return viewWirds();
    setTab("wirds", () => viewWirds()); redraw = () => viewWird(n);
    const next = wirds.find(x => x.wird === n + 1);
    app.innerHTML = `<section class="card hero"><div class="label">الورد ${n}</div><h2>${esc(titleOf(w))}</h2><div class="meta">${esc(place(w))}</div></section>${READER}${filterChips()}
      ${w.parts.map(([s, a, b]) => {
        const d = info(s), groups = ayahGroups(s, a, b), general = d.f.filter(shown).length;
        // فضائل السورة تُفتح في أول وردٍ لها، وتبقى مطوية في بقية أورادها حتى لا تتكرر
        const body = mainNote(d) + cards(d.f) + weakBlock(s);
        return `<h2 class="surah-h">سورة ${esc(name(s))}</h2>
          ${groups.map(g => ayahBlock(s, g)).join("")}
          ${groups.length || a === 1 ? "" : `<p class="hint">لم يُذكر في الكتاب فضل خاص لآيات هذا الورد. وهذه فضائل السورة عامة.</p>`}
          <details class="fold" ${a === 1 ? "open" : ""}><summary>فضائل سورة ${esc(name(s))} (${general})</summary>${body}</details>
          <div class="center"><button class="link" data-surah="${s}" data-from="${n}">كل فضائل سورة ${esc(name(s))} وآياتها</button></div>`;
      }).join("")}
      ${SOURCE}
      <div class="center"><button class="btn ${progress.done[n] ? "ghost" : ""}" id="doneBtn"></button></div>
      ${next ? `<div class="center"><button class="link" data-open="${next.wird}">الورد التالي: ${esc(titleOf(next))}</button></div>` : ""}`;
    const btn = document.getElementById("doneBtn");
    const label = () => { btn.classList.toggle("ghost", !!progress.done[n]); btn.innerHTML = progress.done[n] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد"; };
    btn.addEventListener("click", () => { progress.done[n] = !progress.done[n]; save(STORE, progress); label(); });
    label(); applyLook(); window.scrollTo(0, 0);
  }

  // ---------- السورة ----------
  function viewSurah(s, from) {
    setTab(from ? "wirds" : "surahs", from ? () => viewWird(from) : () => viewSurahs()); redraw = () => viewSurah(s, from);
    const d = info(s), groups = ayahGroups(s, 1, ayat(s));
    app.innerHTML = `<section class="card hero"><div class="label">السورة ${s}</div><h2>سورة ${esc(name(s))}</h2><div class="meta">عدد آياتها ${ayat(s)}${groups.length ? ` · فيها فضائل لآيات مخصوصة` : ""}</div></section>
      ${READER}${filterChips()}
      <h3 class="group-h"><span class="gem"></span> فضائل السورة</h3>${mainNote(d)}${cards(d.f)}
      ${groups.map(g => ayahBlock(s, g)).join("")}
      ${weakBlock(s)}
      ${SOURCE}
      ${from ? "" : `<div class="nav2"><button class="link" data-surah="${s - 1}" ${s > 1 ? "" : "hidden"}>&#8594; ${s > 1 ? esc(name(s - 1)) : ""}</button><button class="link" data-surah="${s + 1}" ${s < 114 ? "" : "hidden"}>${s < 114 ? esc(name(s + 1)) : ""} &#8592;</button></div>`}`;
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
    setTab("wirds"); redraw = null;
    const t = todayWird(), f = plain(filter.trim());
    drawList("ابحثي باسم السورة", filter, wirds.filter(w => !f || plain(titleOf(w)).includes(f)).map(w => {
      const special = w.parts.some(([s, a, b]) => ayahGroups(s, a, b).length);
      return `<div class="lesson-row ${t === w ? "today" : ""}" role="button" tabindex="0" data-open="${w.wird}">
        <div class="wird-num">${w.wird}</div>
        <div class="info"><strong>${esc(titleOf(w))}</strong><small>${esc(place(w))}</small></div>
        ${special ? `<span class="tag">فضل آيات</span>` : ""}
        ${t === w ? `<span class="tag">اليوم</span>` : ""}
        ${progress.done[w.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
      </div>`;
    }).join(""), viewWirds);
  }
  // البحث في السور يشمل أسماءها ونصوص الأحاديث
  const hay = {};
  const textOf = s => hay[s] || (hay[s] = plain([...info(s).f, ...info(s).a.map(x => x[2])].map(k => item(k).h + " " + item(k).p.join(" ")).join(" ")));
  function viewSurahs(filter = "") {
    setTab("surahs"); redraw = null;
    const f = plain(filter.trim());
    const all = FADAIL_SURAHS.map((d, k) => ({ s: k + 1, d, byName: !f || plain(name(k + 1)).includes(f) })).filter(x => x.byName || (f.length > 2 && textOf(x.s).includes(f)));
    all.sort((x, y) => (y.byName - x.byName) || (x.s - y.s));
    drawList("ابحثي باسم السورة أو بكلمة من الحديث", filter, all.map(({ s, d, byName }) => {
      const n = d.f.length + d.a.length;
      return `<div class="lesson-row" role="button" tabindex="0" data-surah="${s}">
        <div class="wird-num">${s}</div>
        <div class="info"><strong>سورة ${esc(name(s))}</strong><small>${count(n)}${byName ? "" : " · الكلمة في نص الحديث"}</small></div>
        ${d.a.length ? `<span class="tag">فضل آيات</span>` : ""}
      </div>`;
    }).join(""), viewSurahs);
  }

  // ---------- التنقل ----------
  function act(target) {
    const s = target.closest("[data-surah]");
    if (s) return viewSurah(+s.dataset.surah, +s.dataset.from || 0);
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

  // رابط مباشر من بقية الموقع: ‎#36 يفتح السورة، و ‎#wird-7 يفتح الورد
  function route() {
    const h = location.hash.slice(1);
    let m;
    if (/^\d+$/.test(h) && info(+h)) return viewSurah(+h);
    if ((m = /^wird-(\d+)$/.exec(h)) && wirds.some(w => w.wird === +m[1])) return viewWird(+m[1]);
    viewHome();
  }
  window.addEventListener("hashchange", route);
  applyLook();
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
