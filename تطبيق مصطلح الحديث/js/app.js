/**
 * app.js — النسخة النهائية المصححة
 */

(function () {
  'use strict';

  let curriculum = null;
  let sources = null;
  let termsCount = 0;

  function el(id) { return document.getElementById(id); }

  function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') return [val];
    if (typeof val === 'object') return Object.values(val);
    return [String(val)];
  }

  function updateProgressBar() {
    if (!window.Progress) return;
    const totalUnits = curriculum?.units?.length || 27;
    const pct = window.Progress.getCompletionPercentage(totalUnits, 100);
    const bar = el('global-progress-bar');
    if (bar) bar.style.width = pct + '%';
  }

  // ─── الرئيسية ───
  function renderHome(container) {
    const stats = window.Progress ? window.Progress.getStats() : {};
    const units = curriculum?.units || [];

    container.innerHTML = `
      <section class="home-hero">
        <h1 class="home-title">📖 تطبيق علوم الحديث</h1>
        <p class="home-subtitle">
          رحلة تعليمية تفاعلية في مصطلح الحديث — من المفاهيم الأساسية
          إلى مهارة التحليل التطبيقي.
        </p>
        <div class="home-stats">
          <div class="stat-card">
            <span class="stat-number">${units.length || 27}</span>
            <span class="stat-label">وحدة</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">${termsCount || 210}</span>
            <span class="stat-label">مصطلح</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">${sources?.sources?.length || 9}</span>
            <span class="stat-label">مصدر</span>
          </div>
          <div class="stat-card">
            <span class="stat-number">${stats.streak?.current || 0}</span>
            <span class="stat-label">يوم متتابع</span>
          </div>
        </div>
      </section>

      <section class="home-actions">
        <h2>ابدئي الآن</h2>
        <div class="action-grid">
          <button class="action-card" data-view="curriculum">
            <span class="action-icon">📚</span>
            <h3>المنهج الكامل</h3>
            <p>27 وحدة في 6 مستويات</p>
          </button>
          <button class="action-card" data-view="dictionary">
            <span class="action-icon">📖</span>
            <h3>القاموس</h3>
            <p>~210 مصطلح مع البحث</p>
          </button>
          <button class="action-card" data-view="lab">
            <span class="action-icon">🔬</span>
            <h3>مختبر الحديث</h3>
            <p>طبّقي التحليل التطبيقي</p>
          </button>
          <button class="action-card" data-view="exercises">
            <span class="action-icon">📝</span>
            <h3>التدريبات</h3>
            <p>40+ سؤال تفاعلي</p>
          </button>
          <button class="action-card" data-view="review">
            <span class="action-icon">🧠</span>
            <h3>المراجعة الذكية</h3>
            <p>بطاقات تعليمية</p>
          </button>
          <button class="action-card" data-view="quiz">
            <span class="action-icon">🏆</span>
            <h3>اختبار التحليل</h3>
            <p>اختبارات شاملة</p>
          </button>
          <button class="action-card action-card--external" data-href="titles.html">
            <span class="action-icon">🏅</span>
            <h3>ألقاب المحدثين</h3>
            <p>دليل شامل مع المصادر</p>
          </button>
        </div>
      </section>
    `;

    // ربط الأزرار الداخلية
    container.querySelectorAll('.action-card[data-view]').forEach(card => {
      card.addEventListener('click', () => {
        window.Router.navigate(card.dataset.view);
      });
    });

    // ربط الأزرار الخارجية
    container.querySelectorAll('.action-card[data-href]').forEach(card => {
      card.addEventListener('click', () => {
        window.location.href = card.dataset.href;
      });
    });
  }

  // ─── المنهج ───
  function renderCurriculum(container) {
    if (!curriculum) {
      container.innerHTML = `<p class="error-state">⚠️ لم يتم تحميل المنهج</p>`;
      return;
    }

    const units = curriculum.units || [];
    const levels = curriculum.levels || [];

    container.innerHTML = `
      <section class="curriculum-header">
        <h2>📚 المنهج الكامل</h2>
        <p>${units.length} وحدة في ${levels.length || 6} مستويات</p>
      </section>

      <section class="curriculum-levels">
        ${(levels.length ? levels : [{id:'all', name:'كل الوحدات'}]).map(level => {
          const levelUnits = level.id === 'all'
            ? units
            : units.filter(u => u.level === level.id);
          if (!levelUnits.length) return '';
          return `
            <div class="level-section">
              <h3 class="level-title">${escapeHTML(level.name)}</h3>
              <div class="units-grid">
                ${levelUnits.map(u => {
                  const done = window.Progress?.getState()?.units?.[u.id]?.completed;
                  return `
                    <div class="unit-card ${done ? 'is-done' : ''}" data-unit-id="${u.id}">
                      <div class="unit-card-header">
                        <span class="unit-number">${u.number || ''}</span>
                        ${done ? '<span class="unit-done-badge">✓</span>' : ''}
                      </div>
                      <h4>${escapeHTML(u.title || u.id)}</h4>
                      <p class="unit-skill">${escapeHTML(u.skill || '')}</p>
                      <button class="btn btn-primary" data-open-unit="${u.id}">
                        افتحي الوحدة
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </section>
    `;

    container.querySelectorAll('[data-open-unit]').forEach(btn => {
      btn.addEventListener('click', () => openUnit(btn.dataset.openUnit));
    });
  }

  // ─── عرض وحدة ───
  async function openUnit(unitId) {
    const container = el('app-main');
    container.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>جارٍ تحميل الوحدة…</p></div>`;

    try {
      const unit = await window.DataLoader.loadUnit(unitId);
      if (!unit) throw new Error('الوحدة غير موجودة');

      // دعم بنيتين: unit-01.json القديمة و unit-02.json الجديدة
      const unitTitle = unit.title || unit.unit_name || unitId;
      const unitNumber = unit.number || '';
      const unitSkill = unit.skill || unit.final_skill || '';
      const lessons = unit.lessons || [];

      container.innerHTML = `
        <section class="unit-view">
          <div class="unit-view-header">
            <button class="btn btn-ghost" id="unit-back">← عودة للمنهج</button>
            <span class="unit-badge">الوحدة ${unitNumber}</span>
          </div>
          <h2 class="unit-view-title">${escapeHTML(unitTitle)}</h2>
          <p class="unit-view-skill">🎯 ${escapeHTML(unitSkill)}</p>

          <div class="unit-lessons">
            ${lessons.map((lesson, li) => {
              const lessonTitle = lesson.title || lesson.lesson_name || `الدرس ${li + 1}`;
              const lessonId = lesson.id || lesson.lesson_id || `lesson-${li}`;
              const terms = lesson.terms || [];
              return `
              <article class="lesson-card" data-lesson-id="${lessonId}">
                <h3 class="lesson-title">${li + 1}. ${escapeHTML(lessonTitle)}</h3>

                <div class="lesson-terms">
                  ${terms.map(term => {
                    const defText = typeof term.definition === 'string'
                      ? term.definition
                      : (term.definition?.text || '');
                    const defType = typeof term.definition === 'object'
                      ? (term.definition?.type || 'موثق')
                      : 'موثق';
                    const sourceObj = typeof term.definition === 'object'
                      ? term.definition?.source
                      : null;
                    const explanation = typeof term.explanation === 'string'
                      ? term.explanation
                      : (term.explanation?.text || term.simplified || '');
                    const example = typeof term.example === 'string'
                      ? term.example
                      : (term.example?.text || '');

                    return `
                    <div class="term-block">
                      <h4 class="term-name">${escapeHTML(term.name)}</h4>

                      <div class="term-definition">
                        <span class="term-type term-type--${typeClass(defType)}">
                          ${escapeHTML(defType)}
                        </span>
                        <p>${escapeHTML(defText)}</p>
                        ${sourceObj ? `
                          <p class="term-source">
                            المصدر: ${escapeHTML(sourceObj.code || '')} —
                            ${escapeHTML(sourceObj.name || '')}
                            ${sourceObj.page ? `، ${escapeHTML(sourceObj.page)}` : ''}
                          </p>
                        ` : (term.source ? `<p class="term-source">المصدر: ${escapeHTML(term.source)}</p>` : '')}
                      </div>

                      ${explanation ? `
                        <div class="term-explanation">
                          <h5>💡 الشرح</h5>
                          <p>${escapeHTML(explanation)}</p>
                        </div>
                      ` : ''}

                      ${example ? `
                        <div class="term-example">
                          <h5>📌 المثال</h5>
                          <p>${escapeHTML(example)}</p>
                        </div>
                      ` : ''}

                      ${toArray(term.common_errors).length ? `
                        <div class="term-errors">
                          <h5>⚠️ أخطاء شائعة</h5>
                          <ul>${toArray(term.common_errors).map(e => `<li>${escapeHTML(e)}</li>`).join('')}</ul>
                        </div>
                      ` : ''}

                      ${toArray(term.questions).length ? `
                        <div class="term-questions">
                          <h5>❓ أسئلة للمراجعة</h5>
                          <ul>${toArray(term.questions).map(q => `<li>${escapeHTML(q)}</li>`).join('')}</ul>
                        </div>
                      ` : ''}
                    </div>
                    `;
                  }).join('')}
                </div>

                <button class="btn btn-success lesson-complete-btn"
                        data-lesson-complete="${lessonId}"
                        data-unit="${unitId}">
                  ✓ أتممتُ هذا الدرس
                </button>
              </article>
              `;
            }).join('')}
          </div>

          ${unit.final_skill ? `
            <div class="unit-final-skill">
              <h3>🎓 المهارة النهائية</h3>
              <p>${escapeHTML(typeof unit.final_skill === 'string' ? unit.final_skill : JSON.stringify(unit.final_skill))}</p>
            </div>
          ` : ''}

          ${toArray(unit.activities).length ? `
            <div class="unit-activities">
              <h3>📝 الأنشطة</h3>
              ${toArray(unit.activities).map(a => `
                <div class="activity-item">
                  <span class="activity-type">${escapeHTML(a.type || '')}</span>
                  <p>${escapeHTML(a.question || a.description || String(a))}</p>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </section>
      `;

      container.querySelector('#unit-back')?.addEventListener('click', () => {
        window.Router.navigate('curriculum');
      });

      container.querySelectorAll('[data-lesson-complete]').forEach(btn => {
        btn.addEventListener('click', () => {
          const unitId = btn.dataset.unit;
          const lessonId = btn.dataset.lessonComplete;
          window.Progress.markLessonComplete(unitId, lessonId);
          btn.textContent = '✓ تم';
          btn.disabled = true;
          btn.classList.add('is-done');
          updateProgressBar();
        });
      });

    } catch (e) {
      console.error(e);
      container.innerHTML = `
        <div class="error-state">
          <h2>⚠️ تعذّر تحميل الوحدة</h2>
          <p>${escapeHTML(e.message)}</p>
          <button class="btn btn-primary" id="unit-back-err">← عودة للمنهج</button>
        </div>
      `;
      container.querySelector('#unit-back-err')?.addEventListener('click', () => {
        window.Router.navigate('curriculum');
      });
    }
  }

  function typeClass(t) {
    if (!t) return 'unknown';
    if (t.includes('موثق')) return 'documented';
    if (t.includes('تعليمي')) return 'educational';
    if (t.includes('مراجعة')) return 'review';
    return 'unknown';
  }

  // ─── القاموس ───
  async function renderDictionary(container) {
    if (!window.Dictionary.getTerms().length) {
      await window.Dictionary.load();
    }
    window.Dictionary.render(container);
  }

  // ─── الشبكة ───
  async function renderNetwork(container) {
    if (!window.Network.getNetwork()) {
      await window.Network.load();
    }
    window.Network.render(container, { height: 600 });
  }

  // ─── المختبر ───
  async function renderLab(container) {
    if (!window.Lab) return;
    await window.Lab.load();
    window.Lab.renderList(container);
  }

  // ─── التدريبات ───
  async function renderExercises(container) {
    await window.Exercises.load();
    window.Exercises.renderList(container);
  }

  // ─── المراجعة ───
  async function renderReview(container) {
    await window.Review.load();
    window.Review.render(container);
  }

  // ─── الخرائط الذهنية ───
  async function renderMindmap(container) {
    await window.MindMap.load();
    window.MindMap.renderList(container);
  }

  // ─── الاختبار ───
  async function renderQuiz(container) {
    await window.Quiz.load();
    window.Quiz.renderList(container);
  }

  // ─── التقدم ───
  function renderProgress(container) {
    const stats = window.Progress.getStats();
    const pct = window.Progress.getCompletionPercentage(
      curriculum?.units?.length || 27,
      100
    );

    container.innerHTML = `
      <section class="progress-view">
        <h2>📊 تقدمك</h2>

        <div class="progress-overview">
          <div class="progress-circle">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" class="progress-circle-bg"/>
              <circle cx="60" cy="60" r="52" class="progress-circle-fill"
                      style="stroke-dasharray: ${pct * 3.27} 327;"/>
            </svg>
            <span class="progress-percent">${pct}%</span>
          </div>
          <div class="progress-numbers">
            <div><strong>${stats.unitsCompleted}</strong> وحدة مكتملة</div>
            <div><strong>${stats.lessonsCompleted}</strong> درسًا</div>
            <div><strong>${stats.termsViewed}</strong> مصطلحًا</div>
            <div><strong>${stats.exercisesDone}</strong> تدريبًا</div>
            <div><strong>${stats.quizCount}</strong> اختبارًا</div>
            <div><strong>${stats.labSessions}</strong> جلسة مختبر</div>
          </div>
        </div>

        <div class="streak-card">
          <h3>🔥 سلسلة الأيام</h3>
          <p>الحالية: <strong>${stats.streak.current}</strong> يوم</p>
          <p>الأطول: <strong>${stats.streak.longest}</strong> يوم</p>
        </div>

        <div class="progress-actions">
          <button class="btn btn-ghost" id="export-progress">⬇️ تصدير التقدم</button>
          <button class="btn btn-danger" id="reset-progress">🗑️ إعادة تعيين</button>
        </div>
      </section>
    `;

    container.querySelector('#export-progress')?.addEventListener('click', () => {
      const data = window.Progress.exportData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hadith-progress.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    container.querySelector('#reset-progress')?.addEventListener('click', () => {
      window.Progress.reset();
      renderProgress(container);
      updateProgressBar();
    });
  }

  // ─── التهيئة ───
  async function init() {
    const main = el('app-main');
    if (!main) return;

    try {
      const [curr, srcs, tms] = await Promise.all([
        window.DataLoader.loadCurriculum().catch(() => null),
        window.DataLoader.loadSources().catch(() => null),
        window.DataLoader.loadTerms().catch(() => [])
      ]);

      curriculum = curr;
      sources = srcs;
      termsCount = (tms || []).length;

      window.Router.register('home', renderHome);
      window.Router.register('curriculum', renderCurriculum);
      window.Router.register('dictionary', renderDictionary);
      window.Router.register('network', renderNetwork);
      window.Router.register('lab', renderLab);
      window.Router.register('exercises', renderExercises);
      window.Router.register('review', renderReview);
      window.Router.register('quiz', renderQuiz);
      window.Router.register('mindmap', renderMindmap);
      window.Router.register('progress', renderProgress);

      const loader = el('loading-state');
      if (loader) loader.remove();

      window.Router.init(main);
      updateProgressBar();

      console.log('✅ التطبيق جاهز');
      console.log('   - الوحدات:', curriculum?.units?.length);
      console.log('   - المصادر:', sources?.sources?.length);
      console.log('   - المصطلحات:', termsCount);

    } catch (e) {
      console.error('❌ فشل التهيئة:', e);
      main.innerHTML = `
        <div class="error-state">
          <h2>⚠️ فشل تحميل التطبيق</h2>
          <p>${escapeHTML(e.message)}</p>
        </div>
      `;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.App = { openUnit, renderHome };
})();