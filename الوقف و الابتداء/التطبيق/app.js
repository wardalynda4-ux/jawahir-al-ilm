// تطبيق الوقف والابتداء — جواهر العلم
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "waqf-progress-v1";

  const lessons = [...LESSONS].sort((a, b) => a.wird - b.wird);
  // إضافات المشرفة (data/extras.js): فيديوهات يوتيوب وبطاقة لكل ورد — اختيارية
  const extras = (typeof EXTRAS !== "undefined" && EXTRAS) ? EXTRAS : {};
  const extraOf = w => extras[w] || extras[String(w)] || {};
  // البطاقات الأسبوعية تضعها المشرفة من لوحة المشرفة (EXTRA_WEEKS في extras.js).
  // WEEK_CARDS القديمة داخل lessons.js لا تُعرض (قرار 2026-12-13: الأسبوعية مفتوحة للأخت).
  const weekCards = (typeof EXTRA_WEEKS !== "undefined" && Array.isArray(EXTRA_WEEKS)) ? EXTRA_WEEKS : [];
  const hasCard = c => c && (c.title || c.content || c.image);
  const cardImg = c => c.image && /^data:image\/|^media\//.test(c.image) ? `<img class="card-img" src="${esc(c.image)}" alt="${esc(c.title || "بطاقة")}" loading="lazy">` : "";

  // ---------- حفظ التقدم ----------
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { done: {}, quiz: {} }; }
    catch (e) { return { done: {}, quiz: {} }; }
  }
  function saveProgress(p) { localStorage.setItem(STORE, JSON.stringify(p)); }
  let progress = loadProgress();

  // ---------- درس اليوم ----------
  function todayLesson() {
    if (!lessons.length) return null;
    if (SETTINGS.startDate) {
      const start = new Date(SETTINGS.startDate + "T00:00:00");
      const days = Math.floor((Date.now() - start) / 86400000);
      const idx = Math.max(0, Math.min(lessons.length - 1, days * (SETTINGS.lessonsPerDay || 1)));
      return lessons[idx];
    }
    return lessons.find(l => !progress.done[l.wird]) || lessons[lessons.length - 1];
  }

  // ---------- أدوات ----------
  // موضع الورد: «سورة البقرة · الآيات 1–7» أو «التكوير 1 – الانفطار 19» (ورد يجمع أكثر من سورة)
  function wirdPlace(l) {
    if (l.fromAyah == null) return l.surah;
    if (l.range) return l.range;
    return "سورة " + l.surah + " · " + ayahRange(l);
  }
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function ayahRange(l) {
    if (l.fromAyah == null) return "";
    if (l.range) return l.range;
    if (l.fromAyah === l.toAyah) return "الآية " + l.fromAyah;
    return "الآيات " + l.fromAyah + "–" + l.toAyah;
  }

  function mdToHtml(text) {
    if (!text) return "";
    return text
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/^## (.+)$/gm, "<h3>$1</h3>")
      .replace(/^### (.+)$/gm, "<h4>$1</h4>")
      .replace(/^---$/gm, "<hr>")
      .replace(/\n/g, "<br>");
  }

  function youtubeId(url) {
    const m = String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : "";
  }

  // الآيات بالرسم العثماني (ٱ، ۡ، ۛ ...) غير موجودة في خط Tajawal؛ فيستبدل المتصفح الخطَّ وسط الكلمة فتظهر الحروف متقطعة
  // (خصوصًا في الآيباد والهاتف). الحل: كل نص بين ﴿ ﴾ يُعرض كاملًا بخط Amiri Quran.
  function wrapVerses(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.includes("\uFD3F")) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const parts = node.nodeValue.split(/(\uFD3F[^\uFD3E]*\uFD3E)/);
      const frag = document.createDocumentFragment();
      parts.forEach(p => {
        if (!p) return;
        if (p.charAt(0) === "\uFD3F") {
          const span = document.createElement("span");
          span.className = /[\u06E1\u0671\u08F0-\u08F2]/.test(p) ? "qv mq" : "qv";
          span.textContent = p;
          frag.appendChild(span);
        } else frag.appendChild(document.createTextNode(p));
      });
      node.parentNode.replaceChild(frag, node);
    });
  }
  new MutationObserver(() => wrapVerses(app)).observe(app, { childList: true });

  function setActiveTab(name) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.view === name));
  }

  // ---------- الصفحة الرئيسية ----------
  function viewHome() {
    setActiveTab("home");
    backBtn.hidden = true;
    const t = todayLesson();
    const doneCount = lessons.filter(l => progress.done[l.wird]).length;
    const pct = lessons.length ? Math.round(doneCount * 100 / lessons.length) : 0;

    app.innerHTML = `
      ${t ? `
      <section class="card hero">
        <div class="label">درس اليوم</div>
        <h2>${esc(t.title)}</h2>
        <div class="meta">الورد ${t.wird} · ${esc(wirdPlace(t))}</div>
        <button class="btn" data-open="${t.wird}">ابدئي الدرس</button>
      </section>` : `<div class="empty">لم تُضف دروس بعد.</div>`}

      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${doneCount} من ${lessons.length} درسًا (${pct}%)</small>
      </section>

      <section class="card">
        <strong>عن هذا العلم</strong>
        <p>معرفة مواضع الوقف الصحيح والابتداء المناسب أثناء التلاوة، حتى يستقيم المعنى. الدروس مرتبة على الورد اليومي من الفاتحة إلى الناس.</p>
        <small class="source">المستوى: ${esc(SETTINGS.level)} · المرجع: ${esc(SETTINGS.reference)}</small>
      </section>`;
  }

  // ---------- قائمة الدروس ----------
  function viewLessons(filter = "") {
    setActiveTab("lessons");
    backBtn.hidden = true;
    const t = todayLesson();
    const list = lessons.filter(l => !filter || (l.surah + l.title).includes(filter));
    app.innerHTML = `
      <input class="search" id="search" placeholder="ابحثي باسم السورة أو الدرس" value="${esc(filter)}">
      ${list.map(l => `
        <div class="lesson-row ${t && t.wird === l.wird ? "today" : ""}" data-open="${l.wird}">
          <div class="wird-num">${l.wird}</div>
          <div class="info">
            <strong>${esc(l.title)}</strong>
            <small>${esc(wirdPlace(l))}</small>
          </div>
          ${t && t.wird === l.wird ? `<span class="tag">اليوم</span>` : ""}
          ${progress.done[l.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
        </div>`).join("") || `<div class="empty">لا توجد نتائج.</div>`}`;
    const s = document.getElementById("search");
    s.addEventListener("input", () => {
      const pos = s.selectionStart;
      viewLessons(s.value.trim());
      const n = document.getElementById("search");
      n.focus(); n.setSelectionRange(pos, pos);
    });
  }

  // ---------- محتوى الدرس ----------
  function renderBlock(b) {
    const title = b.title ? `<h3>${esc(b.title)}</h3>` : "";
    switch (b.type) {
      case "text":
        return `<div class="card block">${title}<div class="text-content">${mdToHtml(b.content)}</div></div>`;
      case "image":
        return `<div class="card block">${title}<img src="${esc(b.src)}" alt="${esc(b.caption)}" loading="lazy">${b.caption ? `<p class="caption">${esc(b.caption)}</p>` : ""}</div>`;
      case "youtube": {
        const id = youtubeId(b.url);
        return id ? `<div class="card block">${title}<iframe src="https://www.youtube-nocookie.com/embed/${id}" allowfullscreen loading="lazy"></iframe></div>` : "";
      }
      case "video":
        return `<div class="card block">${title}<video src="${esc(b.src)}" controls preload="metadata"></video></div>`;
      case "audio":
        return `<div class="card block">${title}<audio src="${esc(b.src)}" controls preload="none"></audio></div>`;
      case "table":
        return `<div class="card block">${title}<div class="table-wrap"><table>
          <thead><tr>${(b.headers || []).map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
          <tbody>${(b.rows || []).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table></div></div>`;
      default:
        return "";
    }
  }

  function renderExtras(wird) {
    const e = extraOf(wird);
    const vids = (e.videos || []).filter(v => v && v.url);
    let html = "";
    if (vids.length) html += `<section class="card extras-videos">
        ${vids.map(v => `<a class="btn video-btn" href="${esc(v.url)}" target="_blank" rel="noopener">&#9654; ${esc(v.title || "شاهدي الدرس")}</a>`).join("")}
      </section>`;
    if (hasCard(e.card)) html += `<section class="week-card wird-card">
        <h3>&#10022; ${esc(e.card.title || "بطاقة الورد")}</h3>
        ${cardImg(e.card)}
        ${e.card.content ? `<div>${mdToHtml(e.card.content)}</div>` : ""}
      </section>`;
    return html;
  }

  function viewLesson(wird) {
    const l = lessons.find(x => x.wird === wird);
    if (!l) return viewLessons();
    setActiveTab("lessons");
    backBtn.hidden = false;
    backBtn.onclick = () => viewLessons();
    window.scrollTo(0, 0);

    const contentBlocks = (l.blocks || []).filter(b => b.type !== "quiz");
    const quizBlocks = (l.blocks || []).filter(b => b.type === "quiz");

    app.innerHTML = `
      <section class="card hero">
        <div class="label">الورد ${l.wird}</div>
        <h2>${esc(l.title)}</h2>
        <div class="meta">${esc(wirdPlace(l))}</div>
      </section>
      ${l.ayahText ? `<div class="card"><div class="ayah">${esc(l.ayahText)}</div></div>` : ""}
      ${renderExtras(l.wird)}
      ${contentBlocks.map(renderBlock).join("")}
      ${quizBlocks.length ? `
        <section class="card" id="quiz">
          <h3>اختبري نفسك</h3>
          ${quizBlocks.map((q, i) => `
            <div class="q" data-q="${i}">
              <p>${i + 1}. ${esc(q.q)}</p>
              ${q.options.map((o, j) => `<button class="opt" data-q="${i}" data-o="${j}">${esc(o)}</button>`).join("")}
              <div class="explain" hidden></div>
            </div>`).join("")}
          <div class="score" id="score"></div>
        </section>` : ""}
      ${l.source ? `<p class="source">المصدر: ${esc(l.source)}</p>` : ""}
      <div style="text-align:center;margin-top:1.5rem">
        <button class="btn ${progress.done[l.wird] ? "ghost" : ""}" id="doneBtn">
          ${progress.done[l.wird] ? "أكملتُ هذا الدرس &#10003;" : "أكملتُ الدرس"}
        </button>
      </div>`;

    let answered = 0, correct = 0;
    app.querySelectorAll(".opt").forEach(btn => {
      btn.addEventListener("click", () => {
        const qi = +btn.dataset.q, oi = +btn.dataset.o, q = quizBlocks[qi];
        const box = app.querySelector(`.q[data-q="${qi}"]`);
        box.querySelectorAll(".opt").forEach((b, j) => {
          b.disabled = true;
          if (j === q.answer) b.classList.add("correct");
        });
        if (oi !== q.answer) btn.classList.add("wrong"); else correct++;
        answered++;
        if (q.explain) { const e = box.querySelector(".explain"); e.textContent = q.explain; e.hidden = false; }
        if (answered === quizBlocks.length) {
          document.getElementById("score").textContent = `نتيجتك: ${correct} من ${quizBlocks.length}`;
          progress.quiz[l.wird] = correct; saveProgress(progress);
        }
      });
    });

    document.getElementById("doneBtn").addEventListener("click", () => {
      progress.done[l.wird] = !progress.done[l.wird];
      saveProgress(progress);
      viewLesson(wird);
    });
  }

  // ---------- البطاقات الأسبوعية ----------
  function viewCards() {
    setActiveTab("cards");
    backBtn.hidden = true;
    const week = weekCards.filter(hasCard).map(c => `
      <div class="week-card">
        <h3>الأسبوع ${c.week}${c.title ? " · " + esc(c.title) : ""}</h3>
        ${cardImg(c)}
        ${c.points ? `<ul>${c.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
        ${c.content ? `<div>${mdToHtml(c.content)}</div>` : ""}
      </div>`).join("");
    const wirdCards = Object.keys(extras).map(Number).sort((a, b) => a - b)
      .filter(w => hasCard(extraOf(w).card))
      .map(w => { const c = extraOf(w).card, l = lessons.find(x => x.wird === w);
        return `<div class="week-card wird-card" data-open="${w}">
          <h3>الورد ${w}${c.title ? " · " + esc(c.title) : ""}</h3>
          ${l ? `<small>${esc(l.title)}</small>` : ""}
          ${cardImg(c)}
          ${c.content ? `<div>${mdToHtml(c.content)}</div>` : ""}
        </div>`; }).join("");
    app.innerHTML = (week || wirdCards) ? week + wirdCards : `<div class="empty">ستظهر هنا البطاقات التي تضعها الأخت المشرفة بإذن الله.</div>`;
  }

  // ---------- التنقل ----------
  app.addEventListener("click", e => {
    const el = e.target.closest("[data-open]");
    if (el) viewLesson(+el.dataset.open);
  });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, lessons: () => viewLessons(), cards: viewCards })[t.dataset.view]();
  }));

  viewHome();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
