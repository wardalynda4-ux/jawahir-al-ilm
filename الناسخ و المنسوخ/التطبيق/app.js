// تطبيق الناسخ والمنسوخ — جواهر العلم
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "naskh-progress-v1";

  const lessons = [...LESSONS].sort((a, b) => a.wird - b.wird);
  const caseOf = id => CASES.find(c => c.id === id);
  const ROLE = { mansukh: "المنسوخة", stage: "مرحلة في التدرج", nasikh: "الناسخة" };
  const hasCases = l => l.cases.length > 0;
  let onlyWithCases = false;

  // ---------- حفظ التقدم ----------
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { done: {} }; }
    catch (e) { return { done: {} }; }
  }
  function saveProgress() { try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) {} }
  const progress = loadProgress();

  function todayLesson() {
    if (SETTINGS.startDate) {
      const days = Math.floor((Date.now() - new Date(SETTINGS.startDate + "T00:00:00")) / 86400000);
      return lessons[Math.max(0, Math.min(lessons.length - 1, days * (SETTINGS.lessonsPerDay || 1)))];
    }
    return lessons.find(l => !progress.done[l.wird]) || lessons[lessons.length - 1];
  }

  // ---------- أدوات ----------
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // النص بين ﴿ ﴾ يُعرض كاملًا بخط المصحف حتى لا تتقطع الحروف
  const rich = s => esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/﴿[^﴾]*﴾/g, m => `<span class="qv${/\u06E1/.test(m) ? " mq" : ""}">${m}</span>`).replace(/\n/g, "<br>");

  // العدد مع المعدود: موضع واحد / موضعان / 3 مواضع / 11 موضعًا
  const count = n => n === 1 ? "موضع واحد" : n === 2 ? "موضعان" : n <= 10 ? n + " مواضع" : n + " موضعًا";

  function place(l) {
    if (l.fromAyah == null) return "";
    return l.range || `سورة ${l.surah} · الآيات ${l.fromAyah}–${l.toAyah}`;
  }
  const titleOf = l => l.title || (l.range ? l.surah : `${l.surah} (${l.fromAyah}–${l.toAyah})`);
  const inWird = (l, v) => l && l.fromAyah != null &&
    (l.parts || [{ surah: l.surah, from: l.fromAyah, to: l.toAyah }]).some(p => same(p.surah, v.surah) && p.from <= v.a && v.a <= p.to);
  const plain = s => String(s).normalize("NFC").replace(/[إأآ]/g, "ا").replace(/[\u064B-\u0652]/g, "");
  const same = (a, b) => plain(a) === plain(b);
  const wirdOfCase = c => lessons.find(l => inWird(l, c.mansukh[0]));

  function setTab(name, back) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === name));
    backBtn.hidden = !back;
    backBtn.onclick = back || null;
  }

  // «البقرة 183، 184» بدل تكرار اسم السورة
  function refs(list) {
    const by = [];
    list.forEach(v => { const x = by.find(y => y.s === v.surah); x ? x.a.push(v.a) : by.push({ s: v.surah, a: [v.a] }); });
    return by.map(x => `${x.s} ${x.a.join("، ")}`).join(" · ");
  }

  // ---------- الرئيسية ----------
  function viewHome() {
    setTab("home");
    const t = todayLesson();
    const done = lessons.filter(l => progress.done[l.wird]).length;
    const pct = Math.round(done * 100 / lessons.length);
    const withCases = lessons.filter(hasCases).length;
    app.innerHTML = `
      <section class="card hero">
        <div class="label">ورد اليوم</div>
        <h2>${esc(titleOf(t))}</h2>
        <div class="meta">الورد ${t.wird}${place(t) ? " · " + esc(place(t)) : ""}</div>
        ${t.wird ? `<div class="meta">${t.cases.length ? "فيه " + count(t.cases.length) + " من مواضع النسخ" : "ليس فيه موضع نسخ في الكتاب"}</div>` : ""}
        <button class="btn" data-open="${t.wird}">ابدئي الورد</button>
      </section>
      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${done} من ${lessons.length} وردًا (${pct}%)</small>
      </section>
      <section class="card">
        <strong>عن هذا العلم</strong>
        <p>النسخ هو رفع الحكم الشرعي بدليل شرعي متأخر. في هذا التطبيق ${count(CASES.length)} ذكرها كتاب قتادة، موزعة على ${withCases} وردًا، وتظهر في ورد الآية المنسوخة وفي ورد الآية الناسخة.</p>
        <p class="note">المعروض هنا هو المروي في هذا الكتاب، وقد اختلف العلماء في عدد المنسوخ (الكتاب ص 8).</p>
        <p class="source">المرجع: ${esc(SETTINGS.reference)}</p>
      </section>`;
  }

  // ---------- قائمة الأوراد ----------
  function viewLessons(filter = "") {
    setTab("lessons");
    const t = todayLesson();
    const names = l => plain([l.surah, l.title || "", ...l.cases.map(c => caseOf(c.id).title)].join(" "));
    const list = lessons.filter(l => (!onlyWithCases || hasCases(l)) && (!filter || names(l).includes(plain(filter))));
    app.innerHTML = `
      <input class="search" id="search" aria-label="بحث" placeholder="ابحثي باسم السورة أو الموضوع" value="${esc(filter)}">
      <div class="filter">
        <button data-only="0" aria-pressed="${!onlyWithCases}">كل الأوراد</button>
        <button data-only="1" aria-pressed="${onlyWithCases}">التي فيها نسخ (${lessons.filter(hasCases).length})</button>
      </div>
      ${list.map(l => `
        <div class="lesson-row ${t.wird === l.wird ? "today" : ""} ${l.wird && !hasCases(l) ? "none" : ""}" data-open="${l.wird}">
          <div class="wird-num">${l.wird}</div>
          <div class="info">
            <strong>${esc(titleOf(l))}</strong>
            <small>${l.wird === 0 ? "معنى النسخ وفضل هذا العلم" : hasCases(l) ? count(l.cases.length) : l.fawaid ? "فائدة من الكتاب" : "لا يوجد موضع نسخ"}</small>
          </div>
          ${t.wird === l.wird ? `<span class="tag">اليوم</span>` : ""}
          ${progress.done[l.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
        </div>`).join("") || `<div class="empty">لا توجد نتائج.</div>`}`;
    const s = document.getElementById("search");
    s.addEventListener("input", () => {
      const pos = s.selectionStart;
      viewLessons(s.value);
      const n = document.getElementById("search");
      n.focus(); n.setSelectionRange(pos, pos);
    });
    app.querySelectorAll("[data-only]").forEach(b => b.addEventListener("click", () => { onlyWithCases = b.dataset.only === "1"; viewLessons(s.value); }));
  }

  // ---------- موضع النسخ ----------
  function verseHtml(v, l) {
    const w = v.text.split(" ");
    const [i, j] = v.hl || [0, w.length - 1];
    const seg = (a, b) => esc(w.slice(a, b).join(" "));
    return `<div class="verse">
      <p>${seg(0, i)} <mark>${seg(i, j + 1)}</mark> ${seg(j + 1)}</p>
      <small>سورة ${esc(v.surah)}، الآية ${v.a}${v.byEditor ? " (عيّنها محقق الكتاب)" : ""}</small>${inWird(l, v) ? `<small class="here">في هذا الورد</small>` : ""}
    </div>`;
  }
  function versesHtml(role, list, l) {
    if (!list || !list.length) return "";
    const h = role === "stage" ? "مرحلة في التدرج" : list.length > 1 ? "الآيات " + ROLE[role] : "الآية " + ROLE[role];
    return `<section class="verses ${role}"><h4>${h}</h4>${list.map(v => verseHtml(v, l)).join("")}</section>`;
  }
  function caseHtml(ref, l, open) {
    const c = caseOf(ref.id);
    return `<details class="card case" ${open ? "open" : ""}>
      <summary><h3>${rich(c.title)}</h3>${ref.roles.map(r => `<span class="role ${r}">${ROLE[r]}</span>`).join("")}</summary>
      <div class="case-body">
        <div class="sum"><p>${rich(c.summary)}</p><small>خلاصة ميسّرة</small></div>
        ${versesHtml("mansukh", c.mansukh, l)}${versesHtml("stage", c.stage, l)}${versesHtml("nasikh", c.nasikh, l)}
        <div class="book"><h4>نص الكتاب</h4>${c.text.map(p => `<p>${rich(p)}</p>`).join("")}</div>
        ${c.explicit ? "" : `<p class="note">تنبيه: أورد الكتاب هذا الموضع في الناسخ والمنسوخ، ولم يرد فيه لفظ النسخ صراحة.</p>`}
        ${c.note ? `<p class="note">${rich(c.note)}</p>` : ""}
        <p class="source">المرجع: الناسخ والمنسوخ عن قتادة، ص ${esc(c.page)}</p>
      </div>
    </details>`;
  }
  const faidaHtml = f => `<section class="card block"><h3>${esc(f.title)}</h3><p>${rich(f.text)}</p><p class="source">المرجع: الناسخ والمنسوخ عن قتادة، ص ${esc(f.page)}</p></section>`;

  function viewLesson(wird, openCase, back) {
    const l = lessons.find(x => x.wird === wird);
    if (!l) return viewLessons();
    setTab(back ? "index" : "lessons", back || (() => viewLessons()));
    window.scrollTo(0, 0);
    const next = lessons.find(x => x.wird > wird && hasCases(x));
    const isOpen = c => openCase ? c.id === openCase : l.cases.length <= 2;
    app.innerHTML = `
      <section class="card hero">
        <div class="label">الورد ${l.wird}</div>
        <h2>${esc(titleOf(l))}</h2>
        <div class="meta">${esc(place(l))}</div>
      </section>
      ${(l.intro || []).map(b => `<section class="card block"><h3>${esc(b.title)}</h3><p>${rich(b.text)}</p><p class="source">المرجع: مقدمة المحقق، ص ${esc(b.page)}</p></section>`).join("")}
      ${l.cases.map(c => caseHtml(c, l, isOpen(c))).join("")}
      ${l.wird && !hasCases(l) ? `<div class="empty">لم يُذكر في كتاب قتادة موضع نسخ في آيات هذا الورد.</div>` : ""}
      ${(l.fawaid || []).map(id => faidaHtml(FAWAID.find(f => f.id === id))).join("")}
      <div style="text-align:center">
        <button class="btn ${progress.done[l.wird] ? "ghost" : ""}" id="doneBtn">${progress.done[l.wird] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد"}</button>
      </div>
      ${next ? `<div style="text-align:center;margin-top:14px"><button class="link" data-open="${next.wird}">الورد التالي الذي فيه نسخ: ${esc(titleOf(next))}</button></div>` : ""}`;
    document.getElementById("doneBtn").addEventListener("click", e => {
      progress.done[l.wird] = !progress.done[l.wird];
      saveProgress();
      e.target.classList.toggle("ghost", progress.done[l.wird]);
      e.target.innerHTML = progress.done[l.wird] ? "أكملتُ هذا الورد &#10003;" : "أكملتُ الورد";
    });
    const el = openCase && app.querySelector("details[open]");
    if (el) el.scrollIntoView({ block: "center" });
  }

  // ---------- جدول النسخ ----------
  function viewIndex() {
    setTab("index");
    let last = "";
    app.innerHTML = `
      <section class="card"><strong>كل مواضع النسخ في الكتاب (${CASES.length})</strong><small>مرتبة على سور المصحف. اضغطي على الموضع لقراءة شرحه.</small></section>
      ${[...CASES].sort((a, b) => a.mansukh[0].s - b.mansukh[0].s || a.mansukh[0].a - b.mansukh[0].a || a.id - b.id).map(c => {
        const s = c.mansukh[0].surah, head = s !== last ? `<h2 class="surah-h">سورة ${esc(s)}</h2>` : "";
        last = s;
        return `${head}<div class="card pair" data-case="${c.id}">
          <strong>${rich(c.title)}</strong>
          <div class="p"><span class="role mansukh">المنسوخة: ${esc(refs(c.mansukh))}</span><span class="role nasikh">الناسخة: ${esc(refs(c.nasikh))}</span></div>
        </div>`;
      }).join("")}
      <h2 class="surah-h">فوائد أخرى في آخر الكتاب</h2>
      ${FAWAID.map(faidaHtml).join("")}`;
  }

  // ---------- التنقل ----------
  app.addEventListener("click", e => {
    const c = e.target.closest("[data-case]");
    if (c) {
      const id = +c.dataset.case, y = window.scrollY;
      return viewLesson(wirdOfCase(caseOf(id)).wird, id, () => { viewIndex(); window.scrollTo(0, y); });
    }
    const el = e.target.closest("[data-open]");
    if (el) viewLesson(+el.dataset.open);
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, lessons: () => viewLessons(), index: viewIndex })[t.dataset.view]();
    window.scrollTo(0, 0);
  }));

  viewHome();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
