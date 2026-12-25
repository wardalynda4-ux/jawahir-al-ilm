// تطبيق المتشابه اللفظي — جواهر العلم
// البيانات كلها محلية: data/mutashabih.js (المتشابهات والتوجيه والدروس) و data/quran-hafs.js (نص الآيات وتقسيم الأوراد)، ويعمل دون إنترنت
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "mutashabih-progress-v1";
  const SETTINGS = { startDate: null, lessonsPerDay: 1 };
  const SURAHS = QURAN_SURAH_NAMES.map((n, i) => [n, QURAN_TEXT[i].length]);
  const wirds = QURAN_WIRDS.map((parts, wird) => ({ wird, parts })).filter(w => w.parts && w.parts.length);
  let tabView = "g";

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
  const LOOK = "mutashabih-look-v1";
  const look = { zoom: 100, font: "Naskh" };
  try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK))); } catch (e) {}
  const READER = `<div class="reader"><div class="tools">
      <button data-zoom="-1" aria-label="تصغير الخط">أ−</button><output class="zoom"></output><button data-zoom="1" aria-label="تكبير الخط">أ+</button>
      <select class="font" aria-label="نوع الخط"><option value="Naskh">خط النسخ</option><option value="Scheherazade">خط شهرزاد</option><option value="Amiri Local">الخط الأميري</option></select></div></div>`;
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

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plain = s => String(s).normalize("NFC").replace(/[إأآ]/g, "ا").replace(/[\u064B-\u0652]/g, "");
  const name = s => SURAHS[s - 1][0];
  const titleOf = w => w.parts.map(p => name(p[0])).join(" · ");
  const place = w => w.parts.map(([s, a, b]) => w.parts.length > 1 ? `${name(s)} ${a}–${b}` : `سورة ${name(s)} · الآيات ${a}–${b}`).join(" · ");
  const inParts = (parts, s, a, b = a) => parts.some(p => p[0] === s && a <= p[2] && b >= p[1]);
  const clock = t => { const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = String(t % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; };

  function setTab(view, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === view));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // ---------- البيانات ----------
  // MUTA_GROUPS: t العنوان من نص المصحف، a المواضع [سورة، آية، إلى آية]، n الضابط، k توجيه الكرماني، v الدروس، q عبارات للمطابقة
  // MUTA_KIRMANI: [السورة التي ورد فيها الكلام في الكتاب، النص، الآيات] — MUTA_VIDEOS: [المقطع، البداية، النهاية، الآيات، السؤال، رقم الحلقة]
  const words = ([s, a, b = a]) => { const r = []; for (let i = a; i <= b; i++) r.push(...QURAN_TEXT[s - 1][i - 1].split(" "), "\u0001" + i); return r; };
  const firstIn = (list, parts) => {
    let best = Infinity;
    list.forEach(x => parts.forEach(([s, a, b], p) => { if (x[0] === s && x[1] <= b && (x[2] || x[1]) >= a) best = Math.min(best, p * 1000 + Math.max(x[1], a)); }));
    return best;
  };
  const pick = (arr, get, parts) => arr.map((x, i) => [firstIn(get(x), parts), i]).filter(x => x[0] < Infinity).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[1]);
  const groupsIn = parts => pick(MUTA_GROUPS, g => g.a, parts);
  const kirmaniIn = parts => pick(MUTA_KIRMANI, k => k[2], parts);
  const videosIn = parts => pick(MUTA_VIDEOS, v => v[3], parts);

  // ---------- دروس الدكتور فاضل السامرائي ----------
  const ytUrl = v => `https://www.youtube.com/watch?v=${v[0]}&t=${v[1]}s`;
  const ayatNames = list => list.map(([s, a]) => `${name(s)} ${a}`).join("، ");
  function videoHtml(i) {
    const v = MUTA_VIDEOS[i], len = v[2] > v[1] ? Math.max(1, Math.round((v[2] - v[1]) / 60)) : 0;
    const dur = len ? (len === 1 ? "دقيقة تقريبًا" : len === 2 ? "دقيقتان تقريبًا" : len <= 10 ? `${len} دقائق تقريبًا` : `${len} دقيقة تقريبًا`) : "";
    return `<a class="yt" href="${ytUrl(v)}" target="_blank" rel="noopener"><i aria-hidden="true">&#9654;</i><span>${esc(v[4] || `كلام الدكتور فاضل السامرائي على: ${ayatNames(v[3])}`)}
      <small>${v[4] ? esc(ayatNames(v[3])) + " · " : ""}لمسات بيانية${v[5] ? `، الحلقة ${v[5]}` : ""} · يبدأ من ${clock(v[1])}${dur ? " · " + dur : ""}</small></span></a>`;
  }
  const listLink = (id, text, small) => `<a class="yt list" href="https://www.youtube.com/playlist?list=${id}" target="_blank" rel="noopener"><i aria-hidden="true">&#9654;</i><span>${esc(text)}<small>${esc(small)}</small></span></a>`;
  const CHANNEL = "قناة «لمسات بيانية - أ.د. فاضل السامرائي»";
  function videosHtml(parts) {
    const ids = videosIn(parts);
    return `${ids.length ? `<p class="hint">يفتح كل رابط المقطع في يوتيوب عند الموضع الذي يتكلم فيه الدكتور على الآية.</p>${ids.map(videoHtml).join("")}` : `<p class="note">لا يوجد في بياناتنا مقطع محدد لآيات هذا الورد.</p>`}
      <h2 class="surah-h">قوائم التشغيل</h2>
      ${[...new Set(parts.map(p => p[0]))].filter(s => MUTA_PLAYLISTS[s]).map(s => listLink(MUTA_PLAYLISTS[s], `د. فاضل السامرائي: سورة ${name(s)}`, CHANNEL)).join("")}
      ${listLink(MUTA_META.series, "حلقات لمسات بيانية مرتبة", CHANNEL)}`;
  }

  // ---------- الكرماني ----------
  // العبارات القرآنية في الكتاب بين { }
  const quoted = t => esc(t).replace(/\{([^{}]*)\}/g, '<span class="qv">﴿$1﴾</span>');
  const kirmaniHtml = i => { const k = MUTA_KIRMANI[i]; return `<p class="where">من كلامه على سورة ${esc(name(k[0]))} · ${esc(ayatNames(k[2]))}</p><p>${quoted(k[1])}</p>`; };

  // ---------- مجموعة متشابهات ----------
  function marks(g, main) {
    const W = g.a.map(words), clean = W.map(w => w.filter(x => x[0] !== "\u0001")), H = clean.map(w => MutaAlign.hints(w, g.q));
    const M = clean.map(w => w.map(() => "o")), up = (row, i, v) => { if (v === "d" || (v === "s" && row[i] === "o")) row[i] = v; };
    g.a.forEach((_, y) => {
      if (y === main) return;
      const r = MutaAlign.compare(clean[main], clean[y], H[main], H[y]);
      if (!r.n) return;
      r.a.forEach((v, i) => up(M[main], i, v)); r.b.forEach((v, i) => up(M[y], i, v));
    });
    H.forEach((h, y) => h.forEach((on, i) => { if (on) up(M[y], i, "s"); }));
    return W.map((w, y) => {
      if (!M[y].includes("s") && !M[y].includes("d")) M[y].fill("s");
      let k = 0, h = "", open = "";
      const to = c => { if (c !== open) { if (open === "d" || open === "o") h = h.trimEnd() + "</span> "; if (c === "d" || c === "o") h += `<span class="${c}">`; open = c; } };
      for (const x of w) { if (x[0] === "\u0001") { to("s"); h += `<span class="num">﴿${x.slice(1)}﴾</span> `; } else { to(M[y][k++]); h += esc(x) + " "; } }
      to("s");
      return h;
    });
  }
  const spot = ([s, a, b]) => `${name(s)} ${b ? `${a}–${b}` : a}`;
  function bodyHtml(g, parts) {
    const main = Math.max(0, g.a.findIndex(x => inParts(parts, x[0], x[1], x[2] || x[1]))), html = marks(g, main);
    const order = [main, ...g.a.keys()].filter((x, i, l) => l.indexOf(x) === i);
    return `<div class="pair">${order.map(i => {
      const [s, a, b = a] = g.a[i], v = MUTA_VIDEOS.findIndex(v => v[3].some(x => x[0] === s && x[1] >= a && x[1] <= b));
      return `<section class="side${i === main ? " main" : ""}"><header><span>سورة ${esc(name(s))}، ${b > a ? `الآيات ${a}–${b}` : `الآية ${a}`}</span>${v >= 0 ? `<a class="mini" href="${ytUrl(MUTA_VIDEOS[v])}" target="_blank" rel="noopener" aria-label="كلام الدكتور فاضل السامرائي على آية من سورة ${esc(name(s))}">&#9654; السامرائي</a>` : ""}</header><p lang="ar">${html[i]}</p></section>`;
    }).join("")}</div>
      ${g.n ? `<section class="box"><h3>الضابط</h3><p>${esc(g.n)}</p></section>` : ""}
      ${g.k ? `<section class="box"><h3>توجيه الكرماني</h3>${g.k.map(kirmaniHtml).join("")}</section>` : ""}
      ${g.v ? `<section class="box"><h3>شرح الدكتور فاضل السامرائي</h3>${g.v.map(videoHtml).join("")}</section>` : ""}`;
  }
  function groupHtml(i) {
    const g = MUTA_GROUPS[i], max = 6;
    return `<details class="grp" data-g="${i}"><summary>${g.t ? `<span class="g-t">${esc(g.t)}</span>` : `<span class="g-t plain">${esc((g.n || "").split("\n")[0].slice(0, 90))}</span>`}
      <span class="chips">${g.a.slice(0, max).map(x => `<span class="chip">${esc(spot(x))}</span>`).join("")}${g.a.length > max ? `<span class="chip">و${g.a.length - max} غيرها</span>` : ""}${g.k ? `<span class="chip k">الكرماني</span>` : ""}${g.v ? `<span class="chip y">&#9654; السامرائي</span>` : ""}</span></summary><div class="g-b"></div></details>`;
  }

  // ---------- عرض الورد أو السورة ----------
  function viewReading(opts) {
    setTab(opts.tab, opts.back);
    const G = groupsIn(opts.parts), K = kirmaniIn(opts.parts), V = videosIn(opts.parts);
    const draw = () => {
      const btn = (k, t, n) => `<button data-tv="${k}" aria-pressed="${tabView === k}">${t} (${n})</button>`;
      app.innerHTML = `<section class="card hero"><div class="label">${esc(opts.label)}</div><h2>${esc(opts.title)}</h2><div class="meta">${esc(opts.meta)}</div></section>
        <div class="filter">${btn("g", "المتشابهات", G.length)}${btn("k", "توجيه الكرماني", K.length)}${btn("v", "&#9654; دروس السامرائي", V.length)}</div>
        ${tabView === "v" ? "" : READER}
        ${tabView === "g" ? (G.length ? `<p class="hint">اضغطي على العبارة لعرض آياتها متجاورة. <span class="key">المظلَّل</span> هو موضع الاختلاف بينها.</p>${G.map(groupHtml).join("")}` : `<p class="note">لا توجد في بياناتنا متشابهات لهذه الآيات.</p>`)
        : tabView === "k" ? (K.map(i => `<section class="box">${kirmaniHtml(i)}</section>`).join("") || `<p class="note">لم يذكر الكرماني شيئًا في هذه الآيات.</p>`)
        : videosHtml(opts.parts)}
        <p class="source">${SOURCES[tabView]}</p>
        ${opts.footer ? opts.footer() : ""}`;
      app.querySelectorAll("[data-tv]").forEach(b => b.addEventListener("click", () => { tabView = b.dataset.tv; draw(); }));
      app.querySelectorAll(".grp").forEach(d => d.addEventListener("toggle", () => {
        const b = d.querySelector(".g-b");
        if (d.open && !b.innerHTML) b.innerHTML = bodyHtml(MUTA_GROUPS[+d.dataset.g], opts.parts);
      }));
      const first = app.querySelector(".grp"); if (first && opts.openFirst !== false) first.open = true;
      applyLook();
      if (opts.bind) opts.bind();
    };
    draw();
    window.scrollTo(0, 0);
  }
  const SOURCES = {
    g: `المصدر: المتشابهات من <a href="https://quranpedia.net" target="_blank" rel="noopener">الموسوعة القرآنية</a>. تظليل الفروق آلي.`,
    k: "المصدر: «البرهان في متشابه القرآن» (أسرار التكرار في القرآن)، محمود بن حمزة الكرماني.",
    v: `المصدر: برنامج «لمسات بيانية» للدكتور فاضل صالح السامرائي، ${CHANNEL}. تحتاج الروابط إلى إنترنت.`
  };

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
    const pct = Math.round(done * 100 / wirds.length), n = groupsIn(t.parts).length;
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ورد اليوم</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(place(t))}</div>
        <div class="meta">المتشابهات: ${n}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${wirds.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا القسم</strong>
        <p>الآيات التي تتشابه ألفاظها في القرآن الكريم، تُعرض متجاورة مع تظليل موضع الاختلاف، ومعها توجيه الكرماني وروابط دروس الدكتور فاضل السامرائي.</p>
        <div class="stats"><div><b>${MUTA_META.groups}</b>مجموعة متشابهات</div><div><b>${MUTA_META.kirmani}</b>توجيهًا للكرماني</div><div><b>${MUTA_META.videos}</b>مقطعًا للسامرائي</div></div>
        <p class="source">${SOURCES.g}<br>${SOURCES.k}<br>${SOURCES.v}</p>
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
    const n = groupsIn(parts).length;
    return n ? `<span class="count">${n} متشابهات</span>` : "";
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

  // رابط مباشر من بقية الموقع: ‎#2:255 يفتح متشابهات الآية، و ‎#wird-7 يفتح الورد
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let m;
    if ((m = /^(\d+):(\d+)$/.exec(h)) && SURAHS[m[1] - 1] && +m[2] >= 1 && +m[2] <= SURAHS[m[1] - 1][1]) {
      const s = +m[1], a = +m[2];
      tabView = "g";
      return viewReading({ tab: "surahs", back: () => viewSurah(s), label: "آية", title: `سورة ${name(s)}، الآية ${a}`, meta: "متشابهات هذه الآية", parts: [[s, a, a]] });
    }
    if ((m = /^wird-(\d+)$/.exec(h)) && wirds.some(w => w.wird === +m[1])) return viewWird(+m[1]);
    if (/^\d+$/.test(h) && SURAHS[h - 1]) return viewSurah(+h);
    viewHome();
  }
  applyLook();
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
