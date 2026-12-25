/* ===== النحو — جواهر العلم | app.js ===== */

const STORE_KEY = 'nahw_progress';

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; }
}
function saveProgress(p) {
  localStorage.setItem(STORE_KEY, JSON.stringify(p));
}
function isDone(level, id) {
  const p = loadProgress();
  return !!(p[`l${level}_${id}`]);
}
function markDone(level, id) {
  const p = loadProgress();
  p[`l${level}_${id}`] = 1;
  saveProgress(p);
}
function countDone(level, lessons) {
  const p = loadProgress();
  return lessons.filter(l => p[`l${level}_${l.id}`]).length;
}

// ===== STATE =====
let currentLevel = null;
let currentLesson = null;
let currentLessons = null;

// ===== ELEMENTS =====
const screens = {
  home: document.getElementById('screen-home'),
  list: document.getElementById('screen-list'),
  lesson: document.getElementById('screen-lesson'),
  ency: document.getElementById('screen-ency'),
};
const btnBack = document.getElementById('btn-back');
const headerTitle = document.getElementById('header-title');

// ===== NAVIGATION =====
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
  btnBack.classList.toggle('visible', name !== 'home');
}

btnBack.addEventListener('click', () => {
  if (encyHandleBack()) return;
  if (currentLesson !== null) {
    currentLesson = null;
    renderList();
    showScreen('list');
  } else {
    currentLevel = null;
    currentLessons = null;
    renderHome();
    showScreen('home');
  }
});

// ===== HOME =====
function renderHome() {
  headerTitle.textContent = 'النحو — جواهر العلم';
  const d1 = countDone(1, LESSONS_L1);
  const d2 = countDone(2, LESSONS_L2);
  document.getElementById('l1-done').textContent = `${d1} / ${LESSONS_L1.length} درس`;
  document.getElementById('l2-done').textContent = `${d2} / ${LESSONS_L2.length} درس`;
}

document.getElementById('card-l1').addEventListener('click', () => {
  currentLevel = 1;
  currentLessons = LESSONS_L1;
  renderList();
  showScreen('list');
});
document.getElementById('card-l2').addEventListener('click', () => {
  currentLevel = 2;
  currentLessons = LESSONS_L2;
  renderList();
  showScreen('list');
});

// ===== LIST =====
function renderList() {
  const done = countDone(currentLevel, currentLessons);
  const total = currentLessons.length;
  const pct = Math.round((done / total) * 100);

  headerTitle.textContent = currentLevel === 1
    ? 'المستوى الأول — الآجرومية'
    : 'المستوى الثاني — التطبيق النحوي';

  document.getElementById('level-title').textContent = currentLevel === 1
    ? 'شرح الآجرومية — ابن العثيمين'
    : 'التطبيق النحوي — د. عبده الراجحي';
  document.getElementById('level-subtitle').textContent =
    `${done} من ${total} درس مكتملاً`;
  document.getElementById('progress-fill').style.width = pct + '%';

  const container = document.getElementById('lesson-list');
  container.innerHTML = '';

  let lastPart = null;
  currentLessons.forEach(lesson => {
    const part = lesson.part || '';
    if (part && part !== lastPart) {
      const ph = document.createElement('div');
      ph.className = 'part-header';
      ph.textContent = part;
      container.appendChild(ph);
      lastPart = part;
    }
    const done = isDone(currentLevel, lesson.id);
    const item = document.createElement('div');
    item.className = 'lesson-item' + (done ? ' done' : '');
    item.innerHTML = `
      <div class="num">${lesson.id + 1}</div>
      <div class="info">
        <div class="title">${lesson.title}</div>
        <div class="meta">ص. ${lesson.pages || ''}${currentLevel === 2 && !done ? stepMeta(lesson) : ''}</div>
      </div>
      ${done ? '<div class="check">✓</div>' : ''}
    `;
    item.addEventListener('click', () => openLesson(lesson));
    container.appendChild(item);
  });
}

// ===== LESSON =====
function openLesson(lesson) {
  currentLesson = lesson;
  headerTitle.textContent = lesson.title;
  showScreen('lesson');
  window.scrollTo(0, 0);
  // المستوى الثاني يُعرض خطوة خطوة (steps.js)
  if (currentLevel === 2) renderLessonL2(document.getElementById('lesson-content'), lesson);
  else renderLesson(lesson);
}

function lessonHeader(lesson) {
  const hdr = document.createElement('div');
  hdr.className = 'lesson-header';
  if (lesson.part) {
    const pl = document.createElement('div');
    pl.className = 'part-label';
    pl.textContent = lesson.part;
    hdr.appendChild(pl);
  }
  const h2 = document.createElement('h2');
  h2.textContent = lesson.title;
  hdr.appendChild(h2);
  if (lesson.pages) {
    const pg = document.createElement('div');
    pg.className = 'pages';
    pg.textContent = `صفحة ${lesson.pages}`;
    hdr.appendChild(pg);
  }
  return hdr;
}

function doneButton(level, lesson) {
  const already = isDone(level, lesson.id);
  const doneBtn = document.createElement('button');
  doneBtn.className = 'done-btn' + (already ? ' already' : '');
  doneBtn.textContent = already ? '✓ تم الحفظ' : 'تم — حفظ التقدم';
  doneBtn.addEventListener('click', () => {
    markDone(level, lesson.id);
    doneBtn.textContent = '✓ تم الحفظ';
    doneBtn.classList.add('already');
  });
  return doneBtn;
}

// درس المستوى الأول
function renderLesson(lesson) {
  const container = document.getElementById('lesson-content');
  container.innerHTML = '';
  container.appendChild(lessonHeader(lesson));

  // Matn
  if (lesson.matn) {
    const mb = document.createElement('div');
    mb.className = 'matn-box';
    mb.textContent = lesson.matn;
    container.appendChild(mb);
  }

  // الخريطة الذهنية
  renderLessonMap(container, MAPS_L1[lesson.id], 'شرح الآجرومية، ابن العثيمين');

  // Content blocks
  const blocks = lesson.content || [];
  blocks.forEach((text, idx) => {
    const isRef = text.startsWith('المرجع:');
    if (isRef) {
      const ref = document.createElement('div');
      ref.className = 'ref-block';
      ref.textContent = text;
      container.appendChild(ref);
    } else {
      const cb = document.createElement('div');
      cb.className = 'content-block';
      cb.textContent = text;
      container.appendChild(cb);
    }
  });

  // Quiz
  const quiz = lesson.quiz || [];
  if (quiz.length > 0) {
    const qs = document.createElement('div');
    qs.className = 'quiz-section';
    const qh = document.createElement('h3');
    qh.textContent = 'أسئلة المراجعة';
    qs.appendChild(qh);
    quiz.forEach((q, qi) => {
      const card = document.createElement('div');
      card.className = 'quiz-card';
      card.innerHTML = `<div class="q">${qi + 1}. ${q.q}</div>`;
      const opts = document.createElement('div');
      opts.className = 'quiz-opts';
      q.opts.forEach((opt, oi) => {
        const btn = document.createElement('div');
        btn.className = 'quiz-opt';
        btn.textContent = opt;
        btn.addEventListener('click', () => {
          if (btn.classList.contains('disabled')) return;
          opts.querySelectorAll('.quiz-opt').forEach(b => {
            b.classList.add('disabled');
            if (parseInt(b.dataset.idx) === q.ans) b.classList.add('correct');
          });
          if (oi !== q.ans) btn.classList.add('wrong');
        });
        btn.dataset.idx = oi;
        opts.appendChild(btn);
      });
      card.appendChild(opts);
      qs.appendChild(card);
    });
    container.appendChild(qs);
  }

  // بطاقات الموسوعة المرتبطة بالدرس
  renderLessonCards(container, currentLevel, lesson);

  container.appendChild(doneButton(currentLevel, lesson));
}

// ===== INIT =====
renderHome();
showScreen('home');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
