"use strict";

let currentTab = 'today';
let detailWird = null;

function getProgress() {
  try { return JSON.parse(localStorage.getItem('tajweed_progress') || '{}'); } catch { return {}; }
}
function saveProgress(p) { localStorage.setItem('tajweed_progress', JSON.stringify(p)); }

function getTodayWird() {
  const p = getProgress();
  const lessons = LESSONS.filter(l => l.fromAyah !== null);
  for (const l of lessons) {
    if (!p[l.wird]) return l;
  }
  return lessons[lessons.length - 1];
}

// ── توثيق المصدر (2026-12-13) ──────────────────────────────────────────────
function renderSourceNote(wird) {
  if (typeof SOURCE_STATUS === 'undefined' || !wird.source) return '';
  const st = SOURCE_STATUS[wird.source];
  if (!st || !st.text) return '';
  return `<div class="source-note ${st.verified ? 'ok' : 'warn'}">${st.text}</div>`;
}

function getRuleObj(id) { return TAJWEED_RULES.find(r => r.id === id); }

function renderHukmCards(wird) {
  if (wird.details && wird.details.length > 0) {
    return wird.details.map(d => {
      const r = getRuleObj(d.rule);
      const color = r ? r.color : '#666';
      const name = r ? r.name : d.rule;
      const words = d.examples.map(e => `<span class="hukm-word">${e}</span>`).join(' ');
      return `<div class="hukm-card">
        <div class="hukm-header">
          <span class="hukm-dot" style="background:${color}"></span>
          <span class="hukm-name" style="color:${color}">${name}</span>
        </div>
        <div class="hukm-body">
          <div class="hukm-words">${words}</div>
          <div class="hukm-row"><span class="hl">↩ كيف تَقرئين:</span> ${d.howTo}</div>
          <div class="hukm-row"><span class="hl">◉ لماذا:</span> ${d.why}</div>
        </div>
      </div>`;
    }).join('');
  }
  if (!wird.rules || wird.rules.length === 0) {
    return `<div class="empty-state"><div class="icon">📖</div><p>هذا الورد قيد الإعداد.<br>ستظهر أحكام التجويد هنا قريباً.</p></div>`;
  }
  return `
    <div class="rules-grid">
      ${wird.rules.map(rid => { const r = getRuleObj(rid); return r ? `<span class="rule-badge" style="background:${r.color}">${r.name}</span>` : ''; }).join('')}
    </div>
    ${wird.notes ? `<p class="wird-notes">${wird.notes}</p>` : ''}
  `;
}

// ── Render today ─────────────────────────────────────────────────────────────
function renderToday() {
  const p = getProgress();
  const wird = getTodayWird();
  const done = p[wird.wird];
  const doneCount = LESSONS.filter(l => l.fromAyah !== null && p[l.wird]).length;
  const total = LESSONS.filter(l => l.fromAyah !== null).length;

  const range = wird.range || (wird.fromAyah ? `الآيات ${wird.fromAyah}–${wird.toAyah}` : '');

  document.getElementById('today-screen').innerHTML = `
    <div class="wird-header">
      <div class="day-label">ورد اليوم</div>
      <div class="wird-num">الورد ${wird.wird}</div>
      <div class="surah-name">${wird.surah}</div>
      ${range ? `<div class="ayah-range">${range}</div>` : ''}
    </div>
    <div class="progress-bar"><div class="progress-fill" style="width:${Math.round(doneCount/total*100)}%"></div></div>
    <div class="card-title" style="margin-bottom:8px">أحكام التجويد في هذا الورد</div>
    ${renderHukmCards(wird)}
    ${renderSourceNote(wird)}
    <button class="done-btn ${done ? 'unmark' : 'mark'}" onclick="toggleDone(${wird.wird})" style="margin-top:14px">
      ${done ? '✓ تم — اضغطي للتراجع' : 'تمت التلاوة بحمد الله'}
    </button>
  `;
}

function toggleDone(wirdNum) {
  const p = getProgress();
  if (p[wirdNum]) delete p[wirdNum]; else p[wirdNum] = 1;
  saveProgress(p);
  renderToday();
}

// ── Render list ───────────────────────────────────────────────────────────────
function renderList() {
  const p = getProgress();
  const today = getTodayWird();
  const doneCount = LESSONS.filter(l => l.fromAyah !== null && p[l.wird]).length;
  const total = LESSONS.filter(l => l.fromAyah !== null).length;

  let html = `
    <div class="progress-bar"><div class="progress-fill" style="width:${Math.round(doneCount/total*100)}%"></div></div>
    <p style="text-align:center;font-size:0.8rem;color:var(--muted);margin-bottom:12px">${doneCount} من ${total} ورداً مكتملاً</p>
  `;

  for (const l of LESSONS) {
    if (l.fromAyah === null) continue;
    const done = p[l.wird];
    const isToday = l.wird === today.wird;
    const range = l.range || `الآيات ${l.fromAyah}–${l.toAyah}`;
    const rulesCount = l.rules ? l.rules.length : 0;
    html += `
      <div class="wird-item ${isToday ? 'today' : ''} ${done ? 'done' : ''}" onclick="showDetail(${l.wird})">
        <div class="wird-num-badge">${l.wird}</div>
        <div class="wird-info">
          <div class="title">${l.surah}</div>
          <div class="meta">${range}${rulesCount > 0 ? ` · ${rulesCount} حكم` : ''}${l.source === 'pending' ? ' · <span class="src-pending">⚠ لم يُستخرج من الكتاب بعد</span>' : ''}</div>
        </div>
        <div class="wird-status">${done ? '✓' : isToday ? '▶' : ''}</div>
      </div>
    `;
  }
  document.getElementById('list-screen').innerHTML = html;
}

// ── Detail view ───────────────────────────────────────────────────────────────
function showDetail(wirdNum) {
  detailWird = wirdNum;
  const wird = LESSONS.find(l => l.wird === wirdNum);
  const p = getProgress();
  const done = p[wirdNum];

  const html = `
    <button class="back-btn" onclick="closeDetail()">← العودة</button>
    <div class="detail-header">
      <div class="dh-title">الورد ${wird.wird} — ${wird.surah}</div>
      ${wird.fromAyah ? `<div class="dh-range">${wird.range || `الآيات ${wird.fromAyah}–${wird.toAyah}`}</div>` : ''}
    </div>
    <div class="section-label" style="margin-bottom:8px">أحكام التجويد</div>
    ${renderHukmCards(wird)}
    ${renderSourceNote(wird)}
    <button class="done-btn ${done ? 'unmark' : 'mark'}" onclick="toggleDoneDetail(${wirdNum})" style="margin-top:14px">
      ${done ? '✓ تم — اضغطي للتراجع' : 'تمت التلاوة بحمد الله'}
    </button>
  `;

  document.getElementById('list-screen').innerHTML = html;
}

function closeDetail() { detailWird = null; renderList(); }

function toggleDoneDetail(wirdNum) {
  const p = getProgress();
  if (p[wirdNum]) delete p[wirdNum]; else p[wirdNum] = 1;
  saveProgress(p);
  showDetail(wirdNum);
}

// ── النظري / الجزرية ─────────────────────────────────────────────────────────
let theoryChapter = null;

function renderTheory() {
  jazStop();
  const el = document.getElementById('theory-screen');
  if (theoryChapter !== null) {
    renderTheoryChapter(el);
  } else {
    renderTheoryIndex(el);
  }
}

// تلاوة المتن: ملف واحد داخل التطبيق يعمل دون إنترنت، وv.t = [بداية البيت، نهايته] بالثواني فيه
const JAZ_AUDIO = { file: 'media/jazariyya.mp3', by: 'بصوت الشيخ سعد الغامدي' };

function renderTheoryIndex(el) {
  const header = `
    <div class="theory-header">
      <div class="th-title">${JAZARIYYA.title}</div>
      <div class="th-sub">${JAZARIYYA.author} · ${JAZARIYYA.total} بيتاً</div>
    </div>
    ${JAZARIYYA.source && !JAZARIYYA.source.verified ? `<div class="source-note warn">${JAZARIYYA.source.note}</div>` : ''}
    ${JAZARIYYA.source && JAZARIYYA.source.edition ? `<div class="source-note ok">المصدر: ${JAZARIYYA.source.edition}</div>` : ''}
    <button class="jaz-audio" data-all="1">
      <span class="jaz-play" aria-hidden="true">▶</span>
      <span><b>استمعي للمتن كاملًا</b><small>${JAZ_AUDIO.by}</small></span>
    </button>
  `;
  const chapters = JAZARIYYA.chapters.map(ch => `
    <div class="chapter-item" onclick="openChapter(${ch.id})">
      <div class="chapter-num">${ch.id === 0 ? 'م' : ch.id}</div>
      <div class="chapter-info">
        <div class="chapter-name">${ch.title}</div>
        <div class="chapter-range">الأبيات ${ch.from}–${ch.to} · ${ch.verses.length} بيت</div>
      </div>
      <div class="chapter-arrow">‹</div>
    </div>
  `).join('');
  el.innerHTML = header + chapters;
  jazBind(el, null);
}

function renderTheoryChapter(el) {
  const ch = JAZARIYYA.chapters.find(c => c.id === theoryChapter);
  if (!ch) { theoryChapter = null; renderTheoryIndex(el); return; }
  const verses = ch.verses.map(v => `
    <div class="verse-item">
      <button class="jaz-v" data-n="${v.n}" data-from="${v.t[0]}" data-to="${v.t[1]}" aria-label="${v.extra ? 'استمعي للبيت الزائد' : 'استمعي للبيت ' + v.n}">▶</button>
      <div class="verse-text">
        <span class="verse-num">${v.extra ? '+' : v.n}</span>
        ${v.text} <span class="verse-sep">●</span> ${v.text2}
        ${v.extra ? '<small class="verse-extra">بيت يُسمع في التلاوة وليس في هذه الطبعة، ونصه من طبعة دار المغني.</small>' : ''}
      </div>
    </div>
  `).join('');
  el.innerHTML = `
    <button class="theory-back" onclick="closeChapter()">← الأبواب</button>
    <div class="theory-header">
      <div class="th-title">${ch.title}</div>
      <div class="th-sub">الأبيات ${ch.from}–${ch.to}</div>
    </div>
    ${JAZARIYYA.source && !JAZARIYYA.source.verified ? `<div class="source-note warn">${JAZARIYYA.source.note}</div>` : ''}
    <button class="jaz-audio" data-all="1">
      <span class="jaz-play" aria-hidden="true">▶</span>
      <span><b>استمعي للباب كاملًا</b><small>${JAZ_AUDIO.by} · أو اضغطي ▶ بجانب بيت لتسمعيه وحده</small></span>
    </button>
    <p class="jaz-hint" id="jazHint" role="status" hidden></p>
    <div class="card">${verses}</div>
  `;
  jazBind(el, ch);
}

// ── صوت الجزرية (2026-12-25): بيت وحده، أو باب كامل، أو المتن كله ─────────────
const jazAudio = new Audio();
jazAudio.preload = 'none';
jazAudio.src = JAZ_AUDIO.file;
let jazKey = null, jazEnd = Infinity, jazFrame = 0; // jazKey: رقم البيت أو 'all'

function jazStop() {
  cancelAnimationFrame(jazFrame);
  jazAudio.pause();
  jazKey = null;
  jazPaint();
}
function jazPaint() {
  const t = jazAudio.currentTime;
  document.querySelectorAll('.jaz-v').forEach(b => {
    const on = jazKey === b.dataset.n || (jazKey === 'all' && t >= +b.dataset.from && t < +b.dataset.to);
    if (b.classList.contains('on') === on) return;
    b.classList.toggle('on', on);
    b.textContent = on ? '⏸' : '▶';
    b.closest('.verse-item').classList.toggle('playing', on);
    if (on && jazKey === 'all') b.closest('.verse-item').scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  const all = document.querySelector('.jaz-audio .jaz-play');
  if (all) all.textContent = jazKey === 'all' ? '⏸' : '▶';
}
function jazTick() {
  if (jazAudio.currentTime >= jazEnd || jazAudio.ended) { jazStop(); return; }
  jazPaint();
  jazFrame = requestAnimationFrame(jazTick);
}
async function jazPlay(key, from, to) {
  if (jazKey === key) { jazStop(); return; }
  jazStop();
  if (typeof stopShahid === 'function') stopShahid();
  jazKey = key; jazEnd = to;
  const hint = document.getElementById('jazHint');
  if (hint) hint.hidden = true;
  try {
    jazAudio.currentTime = from;
    await jazAudio.play();
    if (jazKey === key) { cancelAnimationFrame(jazFrame); jazTick(); }
  } catch (e) {
    if (e.name === 'AbortError') return;
    jazStop();
    if (hint) { hint.hidden = false; hint.textContent = 'تعذّر تشغيل الصوت. تأكدي أن الملف media/jazariyya.mp3 في مجلد التطبيق.'; }
  }
}
function jazBind(el, ch) {
  el.querySelector('.jaz-audio').addEventListener('click', () =>
    ch ? jazPlay('all', ch.verses[0].t[0], ch.verses.at(-1).t[1]) : jazPlay('all', 0, Infinity));
  el.querySelectorAll('.jaz-v').forEach(b => b.addEventListener('click', () => jazPlay(b.dataset.n, +b.dataset.from, +b.dataset.to)));
}

function openChapter(id) {
  theoryChapter = id;
  renderTheory();
}

function closeChapter() {
  theoryChapter = null;
  renderTheory();
}


// ── المكتبة: كتب التجويد النظرية (تُحمَّل عند الفتح) — أضيف 2026-12-13 ───────
const TJW_BOOK_LIST = (typeof TJW_BOOKS !== 'undefined' && Array.isArray(TJW_BOOKS)) ? TJW_BOOKS : [];
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function libEl() { return document.getElementById('lib-screen'); }
function loadBook(meta, cb) {
  const L = window.TJW_LIBRARY || {};
  if (L[meta.id]) return cb(L[meta.id]);
  libEl().innerHTML = '<div class="empty-state"><p>جارٍ فتح الكتاب…</p></div>';
  const sc = document.createElement('script');
  sc.src = meta.file;
  sc.onload = () => { const b = (window.TJW_LIBRARY || {})[meta.id]; b ? cb(b) : (libEl().innerHTML = '<div class="empty-state"><p>تعذّر فتح الكتاب.</p></div>'); };
  sc.onerror = () => { libEl().innerHTML = '<div class="empty-state"><p>تعذّر فتح ملف الكتاب.</p></div>'; };
  document.body.appendChild(sc);
}
function bookIndex(book) {
  if (!book._idx) { book._idx = {}; book.collections.forEach(c => c.items.forEach(it => book._idx[it.id] = it)); }
  return book._idx;
}
function bookMetaLine(m) {
  return [m.author, m.editor, m.publisher, m.year].filter(Boolean).map(esc).join(' · ');
}
function renderLib() {
  libEl().innerHTML = `
    <div class="theory-header">
      <div class="th-title">مكتبة التجويد</div>
      <div class="th-sub">كل كتاب مستقل بمادته، ومنسوب إلى مؤلفه وصفحاته</div>
    </div>
    ${TJW_BOOK_LIST.map(b => `
      <div class="chapter-item" onclick="openBook('${esc(b.id)}')">
        <div class="chapter-num">📖</div>
        <div class="chapter-info">
          <div class="chapter-name">${esc(b.title)}</div>
          <div class="chapter-range">${bookMetaLine(b)}</div>
          <div class="chapter-range">${esc(b.counts)} · <span class="src-pending">${esc(b.status_tag)}</span></div>
        </div>
        <div class="chapter-arrow">‹</div>
      </div>`).join('') || '<div class="empty-state"><p>لا توجد كتب بعد.</p></div>'}`;
}
function openBook(id, tab, q) {
  const meta = TJW_BOOK_LIST.find(b => b.id === id); if (!meta) return renderLib();
  loadBook(meta, book => {
    const tabs = [];
    if (book.lessons && book.lessons.length) tabs.push({ key: 'lessons', title: 'الدروس', n: book.lessons.length });
    book.collections.forEach(c => tabs.push({ key: c.key, title: c.title, n: c.items.length }));
    tab = tab || tabs[0].key;
    const qq = (q || '').trim();
    let body = '';
    if (tab === 'lessons') {
      const p = getProgress(); const list = book.lessons.filter(l => !qq || (l.title + ' ' + l.explanation).includes(qq));
      body = list.map(l => `
        <div class="wird-item ${p['lib:' + l.id] ? 'done' : ''}" onclick="openBookLesson('${esc(id)}','${esc(l.id)}')">
          <div class="wird-num-badge">${book.lessons.indexOf(l) + 1}</div>
          <div class="wird-info"><div class="title">${esc(l.title)}</div><div class="meta">${l.records.length} سجل مرتبط</div></div>
          <div class="wird-status">${p['lib:' + l.id] ? '✓' : ''}</div>
        </div>`).join('');
    } else {
      const col = book.collections.find(c => c.key === tab) || book.collections[0];
      const list = col.items.filter(r => !qq || [r.title, r.text, r.section, (r.extra || []).join(' ')].join(' ').includes(qq));
      let last = null;
      body = list.slice(0, 200).map(r => { const h = r.section !== last ? `<div class="section-label lib-sec">${esc(r.section || '')}</div>` : ''; last = r.section; return h + recCard(r); }).join('');
      body = `<p class="lib-count">${list.length} سجلًا${list.length > 200 ? ' (يظهر أول 200، ضيّقي البحث)' : ''}</p>` + body;
    }
    libEl().innerHTML = `
      <button class="theory-back" onclick="renderLib()">← المكتبة</button>
      <div class="theory-header"><div class="th-title">${esc(book.meta.title)}</div><div class="th-sub">${bookMetaLine(book.meta)}</div></div>
      <div class="source-note warn">⚠ ${esc(book.warn)}<br><small>${esc(book.note)}</small></div>
      <div class="lib-tabs">${tabs.map(t => `<button class="${tab === t.key ? 'on' : ''}" onclick="openBook('${esc(id)}','${t.key}')">${esc(t.title)} (${t.n})</button>`).join('')}</div>
      <input class="lib-search" id="libSearch" placeholder="ابحثي…" value="${esc(qq)}">
      ${body}`;
    const s = document.getElementById('libSearch');
    let t; s.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => {
      const pos = s.selectionStart; openBook(id, tab, s.value);
      const n = document.getElementById('libSearch'); n.focus(); n.setSelectionRange(pos, pos); }, 300); });
  });
}
function recCard(r) {
  return `<div class="lib-rec">
    ${r.title ? `<strong>${esc(r.title)}</strong>` : ''}
    ${r.text ? `<p>${esc(r.text)}</p>` : ''}
    ${(r.extra || []).map(x => `<p class="lib-extra">${esc(x)}</p>`).join('')}
    <div class="lib-meta">المصدر: ${esc(r.page || '')}</div>
    ${r.status || r.note || r.scope ? `<details><summary>حالة التحقق</summary>
      ${r.status ? `<div class="lib-meta">${esc(r.status)}</div>` : ''}
      ${r.scope ? `<div class="lib-meta">النطاق: ${esc(r.scope)}</div>` : ''}
      ${r.note ? `<div class="lib-meta">ملاحظة: ${esc(r.note)}</div>` : ''}</details>` : ''}
  </div>`;
}
function openBookLesson(id, lid) {
  const meta = TJW_BOOK_LIST.find(b => b.id === id);
  loadBook(meta, book => {
    const l = book.lessons.find(x => x.id === lid); if (!l) return openBook(id);
    const ix = bookIndex(book); const recs = l.records.map(r => ix[r]).filter(Boolean);
    const p = getProgress(); const done = p['lib:' + l.id];
    window.scrollTo(0, 0);
    libEl().innerHTML = `
      <button class="theory-back" onclick="openBook('${esc(id)}','lessons')">← ${esc(book.meta.title)}</button>
      <div class="theory-header"><div class="th-title">${esc(l.title)}</div><div class="th-sub">الدرس ${book.lessons.indexOf(l) + 1} · ${recs.length} سجل مرتبط</div></div>
      <div class="source-note warn">⚠ درس تعليمي أولي لم يُعتمد بعد. عند الاختلاف، الملخص العلمي في السجلات أدناه مقدَّم على الشرح.</div>
      <div class="card"><div class="card-title">الشرح</div><p class="lib-p">${esc(l.explanation)}</p>
        ${l.beginner ? `<p class="lib-extra">للمبتدئة: ${esc(l.beginner)}</p>` : ''}</div>
      ${l.question ? `<div class="card"><div class="card-title">سؤال</div><p class="lib-p">${esc(l.question)}</p>
        <details><summary>إظهار الإجابة</summary><p class="lib-p">${esc(l.answer || '')}</p></details></div>` : ''}
      ${l.activity ? `<div class="card"><div class="card-title">نشاط</div><p class="lib-p">${esc(l.activity)}</p></div>` : ''}
      <div class="card"><div class="card-title">السجلات العلمية المرتبطة</div>${recs.map(recCard).join('')}</div>
      <div class="source-note ok">المصدر: ${esc(book.meta.title)} — ${bookMetaLine(book.meta)}. ${esc(l.status || '')}</div>
      <button class="done-btn ${done ? 'unmark' : 'mark'}" onclick="toggleLibDone('${esc(id)}','${esc(l.id)}')">${done ? '✓ قرأتُ هذا الدرس — اضغطي للتراجع' : 'قرأتُ هذا الدرس'}</button>`;
  });
}
function toggleLibDone(id, lid) {
  const p = getProgress(); const k = 'lib:' + lid;
  if (p[k]) delete p[k]; else p[k] = 1;
  saveProgress(p); openBookLesson(id, lid);
}

// ── المخارج والصفات (قيد الإعداد — يُملأ بالفيديوهات من data/videos.js) ─────
function renderMakharij() {
  const el = document.getElementById('makharij-screen');
  const vids = (typeof TJW_VIDEOS !== 'undefined' && Array.isArray(TJW_VIDEOS)) ? TJW_VIDEOS : [];
  const header = `
    <div class="theory-header">
      <div class="th-title">مخارج الحروف وصفاتها</div>
      <div class="th-sub">شواهد قرآنية لنطق كل حرف، ومقاطع فيديو قصيرة لمخرجه وصفاته</div>
    </div>
    <section id="shawahid-box"></section>`;
  if (!vids.length) {
    el.innerHTML = header + `
      <div class="card soon-hero">
        <svg class="big-gem" viewBox="0 0 100 100" aria-hidden="true">
          <polygon points="22,34 38,18 62,18 78,34" fill="#e9c46a"/>
          <polygon points="22,34 50,86 50,34" fill="#e8a0b4"/>
          <polygon points="78,34 50,86 50,34" fill="#d4789a"/>
          <polygon points="22,34 38,18 62,18 78,34 50,86" fill="none" stroke="#c9900a" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="40" cy="26" r="2.4" fill="#fff"/>
        </svg>
        <div class="soon-title">قيد الإعداد</div>
        <p>هنا ستُعرض فيديوهات قصيرة لمخارج الحروف وصفاتها وغيرها من الجزء التعليمي.</p>
        <span class="soon-badge">قريباً بإذن الله</span>
      </div>`;
    renderShawahid();
    return;
  }
  const groups = [];
  vids.forEach(v => { let g = groups.find(x => x.name === (v.group || '')); if (!g) groups.push(g = { name: v.group || '', items: [] }); g.items.push(v); });
  el.innerHTML = header + groups.map(g => `
    ${g.name ? `<div class="section-label">${esc(g.name)}</div>` : ''}
    ${g.items.map(v => `<div class="vid-card"><div class="vt">${esc(v.title)}</div>
      <video controls preload="metadata" playsinline src="${esc(v.file)}"></video>
      ${v.note ? `<div class="vs">${esc(v.note)}</div>` : ''}</div>`).join('')}`).join('');
  renderShawahid();
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
let ahkamPane = 'today';
function switchPane(pane) {
  ahkamPane = pane;
  detailWird = null;
  document.querySelectorAll('.subtab').forEach(b => b.classList.toggle('on', b.dataset.pane === pane));
  document.querySelectorAll('#ahkam-screen .pane').forEach(s => s.classList.toggle('active', s.id === pane + '-screen'));
  if (pane === 'today') renderToday(); else renderList();
}

function switchTab(tab) {
  jazStop();
  stopShahid();
  currentTab = tab;
  detailWird = null;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === tab + '-screen'));
  if (tab === 'makharij') renderMakharij();
  else if (tab === 'ahkam') switchPane(ahkamPane);
  else if (tab === 'theory') renderTheory();
  else if (tab === 'lib') renderLib();
  window.scrollTo(0, 0);
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  document.querySelectorAll('.subtab').forEach(b => b.addEventListener('click', () => switchPane(b.dataset.pane)));
  switchTab('ahkam');
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
});
