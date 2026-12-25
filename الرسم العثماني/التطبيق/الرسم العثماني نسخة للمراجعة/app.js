// تطبيق الرسم العثماني — جواهر العلم
(function () {
  const app = document.getElementById("app");
  const backBtn = document.getElementById("backBtn");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "rasim-progress-v1";

  const lessons = [...LESSONS].sort((a, b) => a.wird - b.wird);
  const NOTES = (typeof RASM_NOTES === "object" && RASM_NOTES) ? RASM_NOTES : {};
  // أبواب الرسم الستة (كما في سمير الطالبين والميسر)
  const TYPES = {
    hadf: "الحذف", ziad: "الزيادة", hamz: "الهمز", badal: "البدل", fasl: "الوصل والفصل", qiraat: "ما فيه قراءتان", dabt: "الضبط"
  };
  function wirdNotes(w) {
    const n = NOTES[w] || NOTES[String(w)];
    if (!n) return { intro: "", items: [] };
    if (Array.isArray(n)) return { intro: "", items: n };
    return { intro: n.intro || "", items: n.items || [], image: n.image || "", card: n.card || null };
  }

  // ---------- حفظ التقدم ----------
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { done: {}, quiz: {}, wird: {} }; }
    catch (e) { return { done: {}, quiz: {}, wird: {} }; }
  }
  function saveProgress(p) { localStorage.setItem(STORE, JSON.stringify(p)); }
  let progress = loadProgress();
  if (!progress.wird) progress.wird = {};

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

  function wirdPlace(l) {
    if (l.fromAyah == null) return l.surah;
    if (l.range) return l.range;
    return "سورة " + l.surah + " · " + ayahRange(l);
  }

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

      ${t ? (() => { const wn = wirdNotes(t.wird); return `
      <section class="card">
        <strong>ورد اليوم التطبيقي</strong>
        <p style="margin:4px 0">${wn.items.length
          ? `بيّنت المشرفة <b>${wn.items.length}</b> ${wn.items.length > 10 ? "موضعًا" : "مواضع"} من خصائص الرسم في ورد اليوم (${esc(wirdPlace(t))}).`
          : `ستضيف الأخت المشرفة مواضع الرسم في آيات هذا الورد قريبًا بإذن الله.`}</p>
        <button class="btn ${wn.items.length ? "" : "ghost"}" data-wird="${t.wird}">افتحي ورد اليوم</button>
      </section>`; })() : ""}

      <section class="card">
        <strong>تقدمك</strong>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <small>${doneCount} من ${lessons.length} درسًا (${pct}%)</small>
      </section>

      <section class="card">
        <strong>عن هذا العلم</strong>
        <p>دراسة الرسم العثماني: كيفية كتابة كلمات القرآن الكريم كما رسمها الصحابة رضي الله عنهم في المصحف العثماني. الدروس مرتبة على الورد اليومي من الفاتحة إلى الناس.</p>
        <small class="source">المستوى: ${esc(SETTINGS.level)} · المصادر: الميسر (د. غانم قدوري الحمد) + سمير الطالبين (علي الضباع)</small>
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
        return `<div class="card block">${title}<img src="${esc(b.src)}" alt="${esc(b.caption || "")}" loading="lazy">${b.caption ? `<p class="caption">${esc(b.caption)}</p>` : ""}</div>`;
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

  function viewLesson(wird) {
    const l = lessons.find(x => x.wird === wird);
    if (!l) return viewLessons();
    setActiveTab("lessons");
    backBtn.hidden = false;
    backBtn.onclick = () => { backBtn.hidden = true; viewLessons(); };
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
      ${wirdNotes(l.wird).items.length ? `<div class="card" style="text-align:center">
        <strong>تطبيق على آيات الورد</strong><br>
        <button class="btn ghost" data-wird="${l.wird}">مواضع الرسم في ${esc(wirdPlace(l))} (${wirdNotes(l.wird).items.length})</button>
      </div>` : ""}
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

  // ---------- ورد اليوم: مواضع الرسم في آيات الورد (تضيفها المشرفة) ----------
  // ---------- نص الورد الملوَّن (كلمات الرسم من كتابي المشرفة: الميسر وسمير الطالبين + ملاحظات المشرفة) ----------
  // ألوان الأبواب في نص الآيات (مفتاح الألوان)
  const WTYPES = {
    hadf: "الحذف والإثبات", ziad: "الزيادة", hamz: "الهمز", badal: "البدل", fasl: "الوصل والفصل",
    qiraat: "ما فيه قراءتان", dabt: "الضبط"
  };
  const BOOK_SHORT = { "muyassar": "الميسر في علم رسم المصحف وضبطه (د. غانم قدوري الحمد)", "samir": "سمير الطالبين في رسم وضبط الكتاب المبين (علي محمد الضباع)" };
  let wtState = { on: true, only: "" };
  const pending = {};
  function loadScripts(files, cb) {
    const need = files.filter(f => !f.ok());
    if (!need.length) return cb(true);
    let left = need.length, ok = true;
    need.forEach(f => {
      // الملف الواحد يُحمَّل مرة واحدة ولو طلبته شاشتان معًا
      let sc = pending[f.src];
      if (!sc) {
        sc = pending[f.src] = document.createElement("script");
        sc.src = f.src;
        document.body.appendChild(sc);
      }
      sc.addEventListener("load", () => { if (--left === 0) cb(ok); });
      sc.addEventListener("error", () => { delete pending[f.src]; ok = false; if (--left === 0) cb(false); });
    });
  }
  function wirdTextData(cb) {
    loadScripts([
      { src: "data/quran-hafs.js", ok: () => typeof QURAN_TEXT !== "undefined" },
      { src: "data/rasm_words.js", ok: () => typeof RASM_WORDS !== "undefined" }
    ], cb);
  }
  // تطبيع للمطابقة فقط: حذف الحركات والعلامات والألفات والهمزات
  const qnorm = t => String(t || "").replace(/[ىئی]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ت")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u0621\u0627\u0671\u0622\u0623\u0625\s]/g, "");
  function surahNo(name) {
    const n = x => String(x || "").replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/^سوره\s*/, "").replace(/^ال/, "").trim();
    return QURAN_SURAH_NAMES.findIndex(x => n(x) === n(name)) + 1;
  }
  // يحدّد كلمات ملاحظات المشرفة داخل الآية (مطابقة الحروف دون الحركات)
  function sisterMarks(l, wn) {
    const parts = QURAN_WIRDS[l.wird] || [];
    const out = [];
    wn.items.forEach(n => {
      if (!n.ayah || !n.word) return;
      let su = n.surah ? surahNo(n.surah) : (parts.length === 1 ? parts[0][0] : 0);
      if (!su) { const p = parts.find(p => n.ayah >= p[1] && n.ayah <= p[2]); su = p ? p[0] : 0; }
      if (!su || !QURAN_TEXT[su - 1] || !QURAN_TEXT[su - 1][n.ayah - 1]) return;
      const words = QURAN_TEXT[su - 1][n.ayah - 1].split(" ");
      const target = qnorm(n.word).split(/\s+/).join("");
      if (!target) return;
      let full = "", owner = [];
      words.forEach((w, i) => { const x = qnorm(w); full += x; for (let k = 0; k < x.length; k++) owner.push(i); });
      const k = full.indexOf(target);
      if (k < 0) return;
      out.push({ s: su, a: n.ayah, w: [owner[k], owner[k + target.length - 1]], t: [n.char], sister: n });
    });
    return out;
  }
  function renderWirdText(l, wn) {
    const box = document.getElementById("wirdText");
    if (!box) return;
    const parts = (typeof QURAN_WIRDS !== "undefined" && QURAN_WIRDS[l.wird]) || [];
    if (!parts.length) { box.remove(); return; }
    // ملاحظات المشرفة أولًا: لونها وتسطيرها مقدَّمان على المستخرج آليًا
    const marks = sisterMarks(l, wn).concat(((typeof RASM_WORDS !== "undefined" && RASM_WORDS[l.wird]) || []).map(e => ({ ...e })));
    const byWord = {};   // "s:a:i" -> قائمة المواضع
    marks.forEach((m, mi) => { for (let i = m.w[0]; i <= m.w[1]; i++) (byWord[m.s + ":" + m.a + ":" + i] = byWord[m.s + ":" + m.a + ":" + i] || []).push(mi); });
    const counts = {};
    marks.forEach(m => { const t = m.t[0]; counts[t] = (counts[t] || 0) + 1; });
    const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
    const show = m => wtState.on && (!wtState.only || m.t.includes(wtState.only));
    let html = "";
    parts.forEach(([su, from, to]) => {
      if (from === 1) {
        html += `<div class="sura-band">سورة ${esc(QURAN_SURAH_NAMES[su - 1])}</div>`;
        if (su !== 1 && su !== 9) html += `<div class="basmala">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>`;
      }
      html += `<p class="mushaf">`;
      for (let a = from; a <= to; a++) {
        const words = (QURAN_TEXT[su - 1][a - 1] || "").split(" ");
        words.forEach((w, i) => {
          const ms = (byWord[su + ":" + a + ":" + i] || []).filter(mi => show(marks[mi]));
          if (ms.length) {
            const m = marks[ms[0]];
            html += `<span class="rw w-${esc(m.t[0])}${m.sister ? " sis" : ""}" data-m="${ms.join(",")}">${esc(w)}</span> `;
          } else html += esc(w) + " ";
        });
        html += `<span class="ayah-no">﴿${ar(a)}﴾</span> `;
      }
      html += `</p>`;
    });
    const nBooks = marks.filter(m => !m.sister).length, nSis = marks.length - nBooks;
    box.innerHTML = `
      <div class="wt-head">
        <h3>نص الورد ملوّنًا</h3>
        <label class="wt-toggle"><input type="checkbox" id="wtOn" ${wtState.on ? "checked" : ""}> التلوين</label>
      </div>
      <div class="legend">
        ${Object.keys(WTYPES).filter(k => counts[k]).map(k => `<button class="lg w-${k} ${wtState.only === k ? "on" : ""} ${counts[k] ? "" : "zero"}" data-lg="${k}"><i></i>${WTYPES[k]}${counts[k] ? ` (${counts[k]})` : ""}</button>`).join("")}
        ${wtState.only ? `<button class="lg all" data-lg="">إظهار الكل</button>` : ""}
      </div>
      <small class="wt-note">${marks.length ? `اضغطي على الكلمة الملوّنة لترَي حكمها ومصدره. ${nBooks} موضعًا من كتابي الميسر وسمير الطالبين${nSis ? ` و${nSis} من المشرفة (مسطَّرة)` : ""}.` : "لم يُذكر في الكتابين موضع في آيات هذا الورد بعد."}</small>
      ${html}
      <small class="wt-note">&#9888; الكلمات منقولة من الكتابين، ومواضعها في المصحف حُدّدت آليًا؛ ما لم تُراجعه المشرفة فهو للاستئناس.</small>`;
    document.getElementById("wtOn").onchange = e => { wtState.on = e.target.checked; renderWirdText(l, wn); };
    box.querySelectorAll("[data-lg]").forEach(b => b.onclick = () => { wtState.only = wtState.only === b.dataset.lg ? "" : b.dataset.lg; renderWirdText(l, wn); });
    box.querySelectorAll(".rw").forEach(sp => sp.onclick = () => openWordCard(sp.dataset.m.split(",").map(i => marks[+i]), sp.textContent));
  }
  function refHtml(rid, m) {
    const r = (typeof RASM_WORD_REFS !== "undefined" && RASM_WORD_REFS[rid]) || null;
    if (!r) return "";
    const key = m.s + ":" + m.a + ":" + m.w[0];
    const txt = r.text || (r.lines && (r.lines[key] || Object.values(r.lines)[0])) || "";
    const search = String(r.text ? r.text : txt).replace(/\s+/g, " ").slice(0, 40);
    return `<div class="wc-ref">
      <div class="wc-book">&#128214; ${esc(BOOK_SHORT[r.b] || r.b)}</div>
      ${r.sec ? `<div class="wc-sec">${esc(r.sec)}</div>` : ""}
      ${r.title ? `<strong>${esc(r.title)}</strong>` : ""}
      ${r.word ? `<div class="rec-meta">لفظه في الكتاب: <span class="qv">${esc(r.word)}</span></div>` : ""}
      ${txt ? `<p>${esc(txt)}</p>` : ""}
      ${r.note && r.b !== "al_muqni_al_dani" ? `<p class="rec-meta">${esc(r.note)}</p>` : ""}
      <div class="rec-meta">${r.by ? "القائل: " + esc(r.by) + " · " : ""}${esc(r.page || "")}</div>
      ${(typeof RASM_BOOKS !== "undefined" && Array.isArray(RASM_BOOKS) && RASM_BOOKS.some(b => b.id === r.b)) ? `<button class="btn ghost small" data-golib="${esc(r.b)}" data-gocol="records" data-goq="${esc(search)}">فتح في المكتبة</button>` : ""}
    </div>`;
  }
  function openWordCard(list, word) {
    closeWordCard();
    const m0 = list[0];
    const types = [...new Set(list.flatMap(m => m.t))];
    const ov = document.createElement("div");
    ov.className = "wc-overlay";
    ov.innerHTML = `<div class="wc-sheet" role="dialog" aria-modal="true">
      <button class="wc-close" aria-label="إغلاق">&#10005;</button>
      <div class="wc-word">${esc(word)}</div>
      <div class="wc-where">سورة ${esc(QURAN_SURAH_NAMES[m0.s - 1])} · الآية ${m0.a}</div>
      <div>${types.map(t => `<span class="lg w-${esc(t)} on"><i></i>${esc(WTYPES[t] || TYPES[t] || t)}</span>`).join("")}</div>
      ${list.map(m => m.sister
        ? `<div class="wc-ref sis"><div class="wc-book">&#10047; ملاحظة الأخت المشرفة</div><div class="qv">${esc(m.sister.word)}</div>${m.sister.note ? `<p>${esc(m.sister.note)}</p>` : ""}</div>`
        : m.r.map(rid => refHtml(rid, m)).join("")).join("")}
      <p class="wc-warn">الكلمة كما كتبها المؤلف، ونُقلت من صور صفحات الكتاب؛ يُرجع إلى المصحف والمشرفة عند الشك.</p>
    </div>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", e => {
      if (e.target === ov || e.target.closest(".wc-close")) return closeWordCard();
      const g = e.target.closest("[data-golib]");
      if (g) { closeWordCard(); window.scrollTo(0, 0); viewBook(g.dataset.golib, g.dataset.gocol, g.dataset.goq); }
    });
  }
  function closeWordCard() { document.querySelectorAll(".wc-overlay").forEach(x => x.remove()); }
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeWordCard(); });

  // ---------- قائمة الأوراد: مثل باقي التطبيقات (رقم الورد، السورة والآيات، عدد المواضع، علامة «تم») ----------
  function viewWirds(filter = "") {
    setActiveTab("wird");
    backBtn.hidden = true;
    let t = todayLesson(); const f = qnorm(filter);
    if (t && t.fromAyah == null) t = lessons.find(l => l.fromAyah != null);   // «المقدمة» درس بلا آيات
    const names = l => l.parts ? l.parts.map(p => p.surah).join(" · ") : l.surah;
    const place = l => l.parts ? l.parts.map(p => `${p.surah} ${p.from}–${p.to}`).join(" · ") : wirdPlace(l);
    const count = l => ((typeof RASM_WORDS !== "undefined" && RASM_WORDS[l.wird]) || []).length + wirdNotes(l.wird).items.length;
    const list = lessons.filter(l => l.fromAyah != null && (!f || qnorm(names(l)).includes(f)));
    app.innerHTML = `
      <input class="search" id="search" placeholder="ابحثي باسم السورة" aria-label="ابحثي باسم السورة" value="${esc(filter)}">
      ${list.map(l => `
        <div class="lesson-row ${t && t.wird === l.wird ? "today" : ""}" role="button" tabindex="0" data-wird="${l.wird}">
          <div class="wird-num">${l.wird}</div>
          <div class="info"><strong>${esc(names(l))}</strong><small>${esc(place(l))}</small></div>
          <span class="count" data-n="${l.wird}">${count(l) ? places(count(l)) : ""}</span>
          ${t && t.wird === l.wird ? `<span class="tag">اليوم</span>` : ""}
          ${progress.wird[l.wird] ? `<span class="done-mark">&#10003;</span>` : ""}
        </div>`).join("") || `<div class="empty">لا توجد نتائج.</div>`}`;
    const s = document.getElementById("search");
    s.addEventListener("input", () => {
      const pos = s.selectionStart;
      viewWirds(s.value);
      const n = document.getElementById("search");
      n.focus(); n.setSelectionRange(pos, pos);
    });
    loadScripts([{ src: "data/rasm_words.js", ok: () => typeof RASM_WORDS !== "undefined" }], ok => {
      if (ok) app.querySelectorAll(".count[data-n]").forEach(c => { const n = count({ wird: +c.dataset.n }); c.textContent = n ? places(n) : ""; });
    });
  }
  const places = n => n === 1 ? "موضع واحد" : n === 2 ? "موضعان" : n + (n % 100 >= 3 && n % 100 <= 10 ? " مواضع" : n % 100 >= 11 ? " موضعًا" : " موضع");

  function viewWird(wird, filter) {
    setActiveTab("wird");
    const t = todayLesson();
    if (wird == null) wird = t ? t.wird : 0;
    const l = lessons.find(x => x.wird === wird) || lessons[0];
    if (!l) { app.innerHTML = `<div class="empty">لا توجد أوراد.</div>`; return; }
    const isToday = t && t.wird === l.wird;
    backBtn.hidden = false;
    backBtn.onclick = () => { window.scrollTo(0, 0); viewWirds(); };
    const wn = wirdNotes(l.wird);
    // في الأوراد التي تجمع أكثر من سورة تحمل الملاحظة اسم السورة (n.surah) مع رقم الآية
    const partNames = (l.parts || []).map(p => p.surah);
    const order = n => (n.ayah ? (partNames.indexOf(n.surah) + 1) * 1000 + n.ayah : 0);
    const items = wn.items.map((n, i) => ({ ...n, _i: i }))
      .sort((a, b) => order(a) - order(b) || a._i - b._i);
    const counts = {};
    items.forEach(n => counts[n.char] = (counts[n.char] || 0) + 1);
    const shown = filter ? items.filter(n => n.char === filter) : items;
    const groups = [];
    shown.forEach(n => {
      const key = n.ayah ? (n.surah || "") + "|" + n.ayah : "0";
      let g = groups.find(x => x.key === key);
      if (!g) groups.push(g = { key, ayah: n.ayah || 0, surah: n.ayah && partNames.length ? n.surah || "" : "", list: [] });
      g.list.push(n);
    });
    const idx = lessons.indexOf(l);

    app.innerHTML = `
      <section class="card hero">
        <div class="label">${isToday ? "ورد اليوم · " : ""}الورد ${l.wird}</div>
        <h2>${l.fromAyah == null || l.range ? "" : "سورة "}${esc(l.surah)}</h2>
        <div class="meta">${ayahRange(l) ? esc(ayahRange(l)) + " · " : ""}خصائص الرسم في آيات الورد</div>
        <div class="wird-nav">
          <button id="wPrev" ${idx <= 0 ? "disabled" : ""}>&#8594; السابق</button>
          <select id="wSel">${lessons.map(x => `<option value="${x.wird}" ${x.wird === l.wird ? "selected" : ""}>${x.wird} — ${esc(x.range || (x.surah + " " + ayahRange(x)))}${wirdNotes(x.wird).items.length ? " ✦" : ""}</option>`).join("")}</select>
          <button id="wNext" ${idx >= lessons.length - 1 ? "disabled" : ""}>التالي &#8592;</button>
        </div>
      </section>

      ${l.fromAyah == null ? "" : `<div class="card wird-text" id="wirdText" data-w="${l.wird}"><div class="empty">جارٍ تحميل نص الورد…</div></div>`}

      ${wn.intro ? `<div class="card"><div class="intro">${esc(wn.intro)}</div></div>` : ""}

      ${wn.image ? `<div class="card wird-img"><a href="${esc(wn.image)}" target="_blank"><img src="${esc(wn.image)}" alt="الورد ${l.wird} مشارًا فيه إلى الكلمات بالألوان" loading="lazy" onerror="this.closest('.wird-img').remove()"></a><p class="caption">اضغطي على الصورة لتكبيرها</p></div>` : ""}

      ${items.length ? `
        <div class="card">
          <div class="chips">
            <button class="chip all ${!filter ? "on" : ""}" data-f="">الكل (${items.length})</button>
            ${Object.keys(TYPES).filter(k => counts[k]).map(k =>
              `<button class="chip t-${k} ${filter === k ? "on" : ""}" data-f="${k}">${TYPES[k]} (${counts[k]})</button>`).join("")}
          </div>
        </div>
        ${groups.map(g => `
          <div class="ayah-group">
            <div class="ayah-head">${g.ayah ? `<span>${g.surah ? esc(g.surah) + " · " : ""}الآية ${g.ayah}</span>` : `<span>مواضع عامة</span>`}</div>
            ${g.list.map(n => `
              <div class="note-card">
                <div class="qword">${esc(n.word)}</div>
                <div class="note-body">
                  <span class="badge t-${esc(n.char)}">${esc(TYPES[n.char] || n.char)}</span>
                  ${n.note ? `<p>${esc(n.note)}</p>` : ""}
                </div>
              </div>`).join("")}
          </div>`).join("")}
        <div style="text-align:center;margin-top:1rem">
          <button class="btn ${progress.wird[l.wird] ? "ghost" : ""}" id="wDone">
            ${progress.wird[l.wird] ? "راجعتُ مواضع هذا الورد &#10003;" : "راجعتُ مواضع هذا الورد"}
          </button>
        </div>`
      : ""}

      ${wn.card && (wn.card.title || wn.card.text) ? `<div class="sum-card">
          <div class="sum-orn">&#10047; بطاقة &#10047;</div>
          ${wn.card.title ? `<h3>${esc(wn.card.title)}</h3>` : ""}
          ${wn.card.text ? `<div class="intro">${esc(wn.card.text)}</div>` : ""}
        </div>` : ""}

      ${(items.length || wn.image) ? "" : `<div class="card empty">لم تُضف الأخت المشرفة ملاحظاتها لهذا الورد بعد.<br>ستظهر هنا بإذن الله، وتُلوَّن كلماتها في نص الورد أعلاه.</div>`}

      <div style="text-align:center">
        <button class="btn ghost" data-open="${l.wird}">الدرس النظري لهذا الورد: ${esc(l.title)}</button>
      </div>`;

    document.getElementById("wPrev").onclick = () => viewWird(lessons[idx - 1].wird);
    document.getElementById("wNext").onclick = () => viewWird(lessons[idx + 1].wird);
    document.getElementById("wSel").onchange = e => viewWird(+e.target.value);
    app.querySelectorAll(".chip").forEach(c => c.onclick = () => viewWird(l.wird, c.dataset.f || ""));
    const d = document.getElementById("wDone");
    if (d) d.onclick = () => { progress.wird[l.wird] = !progress.wird[l.wird]; saveProgress(progress); viewWird(l.wird, filter); };
    if (l.fromAyah != null) wirdTextData(ok => {
      const box = document.getElementById("wirdText");
      if (!box || box.dataset.done || +box.dataset.w !== l.wird) return;
      if (!ok || typeof QURAN_TEXT === "undefined") { box.innerHTML = `<div class="empty">تعذّر تحميل نص الآيات.</div>`; return; }
      box.dataset.done = "1";
      renderWirdText(l, wn);
    });
  }

  // ---------- صفحة الخلاصة (الخصائص الخمس) ----------
  function viewRef() {
    setActiveTab("ref");
    backBtn.hidden = true;

    const chars = [
      {
        name: "الحذف", color: "", type: "",
        def: "حرف يُنطق ولا يُكتب",
        words: ["الرحمن","الكتب","الذين","قال","كان","ذلك","الصلوة (الألف)"],
        note: "الألف هي أكثر الحروف حذفاً"
      },
      {
        name: "الزيادة", color: "lav", type: "lav",
        def: "حرف يُكتب ولا يُنطق",
        words: ["مائة","أولئك","أولو","أولات","لأذبحنه","بأييد"],
        note: "الواو المزيدة في أولئك لا تُنطق"
      },
      {
        name: "البدل", color: "sage", type: "sage",
        def: "كتابة حرف مكان حرف آخر",
        words: ["الصلوة","الزكوة","الحيوة","موسى","عيسى","رحمت","نعمت"],
        note: "الألف تُبدَّل واواً أو ياءً"
      },
      {
        name: "الهمزة", color: "", type: "",
        def: "ترسم بحسب حركتها وموضعها",
        words: ["مؤمن (على واو)","سئل (على ياء)","سأل (على ألف)","شيء (على ياء)"],
        note: "المبتدأة، المتوسطة، المتطرفة"
      },
      {
        name: "الفصل والوصل", color: "sage", type: "sage",
        def: "توصيل أو تفصيل الكلمات",
        words: ["مما (موصولة)","فيما (موصولة)","أن لا (مفصولة)","عن من (مفصولة)"],
        note: "يُتّبع كما جاء في المصحف"
      }
    ];

    app.innerHTML = `
      <section class="card hero">
        <div class="label">خلاصة المنهج</div>
        <h2>الخصائص الخمس للرسم العثماني</h2>
        <div class="meta">مرجع سريع للكلمات والقواعد</div>
      </section>
      ${chars.map((c, i) => `
        <div class="ref-card">
          <h3>${i + 1}. ${esc(c.name)}</h3>
          <p><strong>التعريف:</strong> ${esc(c.def)}</p>
          <p style="margin-top:8px"><strong>أمثلة:</strong></p>
          <div>${c.words.map(w => `<span class="kw ${esc(c.type)}">${esc(w)}</span>`).join("")}</div>
          <p style="margin-top:8px;font-size:.88rem;color:var(--muted)">📌 ${esc(c.note)}</p>
        </div>`).join("")}
      <div class="card" style="text-align:center;color:var(--muted);font-size:.9rem">
        <strong>القاعدة الذهبية:</strong><br>الرسم العثماني توقيفي — يُتّبع ولا يُغيَّر.<br>
        <span style="font-size:.8rem">📚 الميسر (د. غانم قدوري الحمد) · سمير الطالبين (علي الضباع)</span>
      </div>`;
  }

  // ---------- المكتبة: كتب مستقلة (تُحمَّل عند الفتح) ----------
  const BOOKS = (typeof RASM_BOOKS !== "undefined" && Array.isArray(RASM_BOOKS)) ? RASM_BOOKS : [];
  function loadBook(meta, cb) {
    const L = window.RASM_LIBRARY || {};
    if (L[meta.id]) return cb(L[meta.id]);
    app.innerHTML = `<div class="empty">جارٍ فتح الكتاب…</div>`;
    const sc = document.createElement("script");
    sc.src = meta.file;
    sc.onload = () => { const b = (window.RASM_LIBRARY || {})[meta.id]; b ? cb(b) : (app.innerHTML = `<div class="empty">تعذّر فتح الكتاب.</div>`); };
    sc.onerror = () => { app.innerHTML = `<div class="empty">تعذّر فتح ملف الكتاب.</div>`; };
    document.body.appendChild(sc);
  }
  function itemIndex(book) {
    if (!book._idx) { book._idx = {}; book.collections.forEach(c => c.items.forEach(it => book._idx[it.id] = it)); }
    return book._idx;
  }
  function viewLib() {
    setActiveTab("lib");
    backBtn.hidden = true;
    app.innerHTML = `
      <section class="card hero">
        <div class="label">المكتبة</div>
        <h2>كتب الرسم العثماني</h2>
        <div class="meta">كل كتاب مستقل بمادته، ومنسوب إلى مؤلفه ومحققه</div>
      </section>
      ${BOOKS.map(b => `
        <div class="lesson-row" data-book="${esc(b.id)}">
          <div class="wird-num">&#128214;</div>
          <div class="info">
            <strong>${esc(b.title)}${b.part ? ` — ${esc(b.part)}` : ""}</strong>
            <small>${esc(b.author)}${b.editor ? ` · تحقيق ${esc(b.editor)}` : ""}</small><br>
            <small>${esc(b.counts)}</small>
          </div>
          <span class="tag rev">${esc(b.status_tag || "قيد المراجعة")}</span>
        </div>`).join("") || `<div class="empty">لا توجد كتب بعد.</div>`}
      <p class="source">الدروس النظرية في تبويب «الدروس» مبنية على: الميسر (د. غانم قدوري الحمد) + سمير الطالبين (علي الضباع).</p>`;
  }
  function viewBook(id, tab, q) {
    const meta = BOOKS.find(b => b.id === id); if (!meta) return viewLib();
    loadBook(meta, book => {
      setActiveTab("lib");
      backBtn.hidden = false; backBtn.onclick = () => viewLib();
      const tabs = [];
      if (book.lessons && book.lessons.length) tabs.push({ key: "lessons", title: "الدروس", n: book.lessons.length });
      book.collections.forEach(c => tabs.push({ key: c.key, title: c.title, n: c.items.length }));
      tab = tab || tabs[0].key;
      const m = book.meta;
      let body = "";
      if (tab === "lessons") {
        body = book.lessons.map((l, i) => `
          <div class="lesson-row" data-blesson="${esc(l.id)}">
            <div class="wird-num">${i + 1}</div>
            <div class="info"><strong>${esc(l.title)}</strong><small>${l.records.length} سجلًا مرتبطًا</small></div>
            ${progress.lib && progress.lib[l.id] ? `<span class="done-mark">&#10003;</span>` : ""}
          </div>`).join("");
      } else {
        const col = book.collections.find(c => c.key === tab) || book.collections[0];
        const qq = (q || "").trim();
        const list = col.items.filter(r => !qq || [r.title, r.text, r.text2, r.section, r.ref].join(" ").includes(qq));
        const secs = [];
        list.slice(0, 200).forEach(r => { let s = secs[secs.length - 1]; if (!s || s.name !== r.section) secs.push(s = { name: r.section, list: [] }); s.list.push(r); });
        body = `<input class="search" id="recSearch" placeholder="ابحثي في «${esc(col.title)}»" value="${esc(qq)}">
          <small class="source" style="display:block;border:0">${list.length} سجلًا${list.length > 200 ? " (يظهر أول 200، ضيّقي البحث)" : ""}</small>
          ${secs.map(s => `<h3 class="sec-h">${esc(s.name || "")}</h3>${s.list.map(recCard).join("")}`).join("")}`;
      }
      app.innerHTML = `
        <section class="card hero">
          <div class="label">المكتبة${m.part ? " · " + esc(m.part) : ""}</div>
          <h2>${esc(m.title)}</h2>
          <div class="meta">${esc(m.author)}${m.editor ? ` · تحقيق ${esc(m.editor)}` : ""}<br>${esc(m.publisher || "")}${m.year ? ` · ${esc(m.year)}` : ""}</div>
        </section>
        <div class="lib-warn">&#9888; ${esc(book.warn)}<br><small>${esc(book.note)}</small></div>
        <div class="seg">${tabs.map(t => `<button class="${tab === t.key ? "on" : ""}" data-btab="${t.key}">${esc(t.title)} (${t.n})</button>`).join("")}</div>
        ${body}`;
      app.querySelectorAll("[data-btab]").forEach(b => b.onclick = () => viewBook(id, b.dataset.btab));
      const s = document.getElementById("recSearch");
      if (s) {
        let t; s.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => {
          const pos = s.selectionStart; viewBook(id, tab, s.value);
          const n = document.getElementById("recSearch"); n.focus(); n.setSelectionRange(pos, pos); }, 300); });
      }
      app.querySelectorAll("[data-blesson]").forEach(el => el.onclick = () => viewBookLesson(id, el.dataset.blesson));
    });
  }
  function recCard(r) {
    return `<div class="rec">
      ${r.title ? `<strong>${esc(r.title)}</strong>` : ""}
      ${r.verse ? `<div class="rec-verse">${esc(r.verse)}</div>` : ""}
      <p>${esc(r.text)}</p>
      ${r.text2 ? `<p class="rec-alt"><b>قراءة المراجعة الأولى:</b> ${esc(r.text2)}</p>` : ""}
      <div class="rec-meta">${r.by ? `القائل: ${esc(r.by)} · ` : ""}${esc(r.page || "")}</div>
      ${r.ref ? `<div class="rec-meta">الإحالات كما وردت: ${esc(r.ref)}</div>` : ""}
      ${r.foot && r.foot.length ? `<details><summary>الحواشي (${r.foot.length})</summary>${r.foot.map(f => `<div class="rec-meta">${esc(f)}</div>`).join("")}</details>` : ""}
      <details><summary>حالة التحقق</summary>
        <div class="rec-meta">${esc(r.status || "")}</div>
        ${r.note ? `<div class="rec-meta">ملاحظة: ${esc(r.note)}</div>` : ""}
      </details>
    </div>`;
  }
  function viewBookLesson(id, lid) {
    const meta = BOOKS.find(b => b.id === id);
    loadBook(meta, book => {
      const l = book.lessons.find(x => x.id === lid); if (!l) return viewBook(id);
      backBtn.hidden = false; backBtn.onclick = () => viewBook(id, "lessons");
      window.scrollTo(0, 0);
      const ix = itemIndex(book);
      const recs = l.records.map(rid => ix[rid]).filter(Boolean);
      if (!progress.lib) progress.lib = {};
      const m = book.meta;
      app.innerHTML = `
        <section class="card hero">
          <div class="label">${esc(m.title)} · الدرس ${book.lessons.indexOf(l) + 1}</div>
          <h2>${esc(l.title)}</h2>
          <div class="meta">${recs.length} سجلًا مرتبطًا${l.source_pdf_pages ? ` · صفحات PDF: ${esc(l.source_pdf_pages)}` : ""}</div>
        </section>
        <div class="lib-warn">&#9888; درس تعليمي أولي لم يُعتمد بعد. عند الاختلاف، نص السجل المصحَّح أدناه مقدَّم على الشرح.</div>
        <div class="card block"><h3>الشرح</h3><div class="text-content">${esc(l.explanation)}</div></div>
        ${l.question ? `<div class="card block"><h3>سؤال</h3><p>${esc(l.question)}</p>
          <details><summary class="btn ghost" style="display:inline-block">إظهار الإجابة</summary><p class="explain">${esc(l.answer || "")}</p></details></div>` : ""}
        ${l.activity ? `<div class="card block"><h3>نشاط</h3><p>${esc(l.activity)}</p></div>` : ""}
        <div class="card block"><h3>السجلات العلمية المرتبطة (${recs.length})</h3>${recs.map(recCard).join("")}</div>
        <p class="source">المصدر: ${esc(m.title)}${m.part ? " — " + esc(m.part) : ""}، ${esc(m.author)}، تحقيق ${esc(m.editor)}، ${esc(m.publisher)}. ${esc(l.status || "")}</p>
        <div style="text-align:center;margin-top:1rem">
          <button class="btn ${progress.lib[l.id] ? "ghost" : ""}" id="libDone">${progress.lib[l.id] ? "قرأتُ هذا الدرس &#10003;" : "قرأتُ هذا الدرس"}</button>
        </div>`;
      document.getElementById("libDone").onclick = () => { progress.lib[l.id] = !progress.lib[l.id]; saveProgress(progress); viewBookLesson(id, lid); };
    });
  }

  // ---------- التنقل ----------
  app.addEventListener("click", e => {
    const bk = e.target.closest("[data-book]");
    if (bk) { window.scrollTo(0, 0); return viewBook(bk.dataset.book); }
    const w = e.target.closest("[data-wird]");
    if (w) { window.scrollTo(0, 0); return viewWird(+w.dataset.wird); }
    const el = e.target.closest("[data-open]");
    if (el) { setActiveTab("lessons"); viewLesson(+el.dataset.open); }
  });
  app.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-wird][role=button]")) { e.preventDefault(); e.target.click(); } });
  tabs.forEach(t => t.addEventListener("click", () => {
    ({ home: viewHome, wird: () => viewWirds(), lessons: () => viewLessons(), ref: viewRef, lib: viewLib })[t.dataset.view]?.();
  }));

  viewHome();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
