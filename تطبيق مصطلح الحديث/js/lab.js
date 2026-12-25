/**
 * lab.js — مختبر الحديث
 * تطبيق علوم الحديث — المرحلة 2
 */

const Lab = (() => {
  'use strict';

  const STEPS = [
    { id: 'takhrij',   title: '1. جمع الطرق',        hint: 'ابحثي عن كل طرق الحديث في المصادر.' },
    { id: 'isnad',     title: '2. دراسة الإسناد',    hint: 'متصل؟ منقطع؟ معلق؟ مرسل؟ عالٍ؟ نازل؟' },
    { id: 'ruwat',     title: '3. دراسة الرواة',     hint: 'من حيث العدالة والضبط والجرح والتعديل.' },
    { id: 'illah',     title: '4. دراسة العلة',      hint: 'هل هناك علة خفية؟ راجعي جمع الطرق.' },
    { id: 'matn',      title: '5. دراسة المتن',      hint: 'شذوذ؟ نكارة؟ إدراج؟ قلب؟' },
    { id: 'taarud',    title: '6. دراسة التعارض',    hint: 'هل هناك معارض؟ راجعي مختلف الحديث.' },
    { id: 'hukm',      title: '7. الحكم',            hint: 'صحيح؟ حسن؟ ضعيف؟ مع ذكر السبب.' }
  ];

  let hadiths = [];
  let current = null;
  let currentStep = 0;
  let container = null;

  async function load() {
    try {
      const res = await fetch('data/lab-hadiths.json');
      if (!res.ok) throw new Error('فشل تحميل lab-hadiths.json');
      const data = await res.json();
      hadiths = data.hadiths || [];
      return hadiths;
    } catch (e) {
      console.error('Lab: فشل التحميل', e);
      hadiths = [];
      return [];
    }
  }

  function renderList(containerEl) {
    container = containerEl;
    if (!container) return;

    container.innerHTML = `
      <div class="lab-header">
        <h2>🔬 مختبر الحديث</h2>
        <p class="lab-intro">اختاري حديثًا لتطبيق خطوات التحليل السبع.</p>
      </div>
      <div class="lab-grid">
        ${hadiths.map(h => `
          <div class="lab-card" data-hadith-id="${h.id}">
            <h3>${h.title}</h3>
            <p class="lab-card-text">${truncate(h.matn, 100)}</p>
            <div class="lab-card-meta">
              <span class="lab-level">${h.level || ''}</span>
              <span class="lab-source">${h.source || ''}</span>
            </div>
            <button class="btn btn-primary" data-action="open" data-hadith-id="${h.id}">
              ابدئي التحليل
            </button>
          </div>
        `).join('')}
      </div>
    `;

    container.querySelectorAll('[data-action="open"]').forEach(btn => {
      btn.addEventListener('click', () => openHadith(btn.dataset.hadithId));
    });
  }

  function openHadith(hadithId) {
    current = hadiths.find(h => h.id === hadithId);
    if (!current) return;
    currentStep = 0;
    renderAnalysis(container);
  }

  function renderAnalysis(containerEl) {
    if (!containerEl || !current) return;

    const step = STEPS[currentStep];

    containerEl.innerHTML = `
      <div class="lab-analysis">
        <div class="lab-analysis-header">
          <button class="btn btn-ghost" id="lab-back">← عودة</button>
          <h2>${current.title}</h2>
        </div>

        <div class="lab-hadith-card">
          <div class="lab-hadith-section">
            <h3>السند</h3>
            <p class="lab-isnad">${current.isnad}</p>
          </div>
          <div class="lab-hadith-section">
            <h3>المتن</h3>
            <p class="lab-matn">${current.matn}</p>
          </div>
        </div>

        <div class="lab-steps-nav">
          ${STEPS.map((s, i) => `
            <button class="lab-step-btn ${i === currentStep ? 'is-active' : ''} ${i < currentStep ? 'is-done' : ''}"
                    data-step="${i}">${s.title}</button>
          `).join('')}
        </div>

        <div class="lab-step-content">
          <h3>${step.title}</h3>
          <p class="lab-hint">💡 ${step.hint}</p>
          <textarea id="lab-answer" class="lab-textarea"
                    placeholder="اكتبي إجابتك هنا...">${current.userAnswers?.[step.id] || ''}</textarea>
          <div class="lab-step-actions">
            <button class="btn btn-ghost" id="lab-show-model">عرض التحليل النموذجي</button>
            <button class="btn btn-primary" id="lab-next-step">
              ${currentStep < STEPS.length - 1 ? 'الخطوة التالية' : 'إنهاء التحليل'}
            </button>
          </div>
          <div class="lab-model" id="lab-model" hidden>
            <h4>التحليل النموذجي:</h4>
            <p>${current.analysis?.[step.id] || '—'}</p>
          </div>
        </div>
      </div>
    `;

    containerEl.querySelector('#lab-back').addEventListener('click', () => renderList(containerEl));
    containerEl.querySelectorAll('.lab-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        saveCurrentAnswer();
        currentStep = parseInt(btn.dataset.step, 10);
        renderAnalysis(containerEl);
      });
    });
    containerEl.querySelector('#lab-show-model').addEventListener('click', () => {
      const el = containerEl.querySelector('#lab-model');
      el.hidden = !el.hidden;
    });
    containerEl.querySelector('#lab-next-step').addEventListener('click', () => {
      saveCurrentAnswer();
      if (currentStep < STEPS.length - 1) {
        currentStep += 1;
        renderAnalysis(containerEl);
      } else {
        finishAnalysis(containerEl);
      }
    });
  }

  function saveCurrentAnswer() {
    const ta = container?.querySelector('#lab-answer');
    if (!ta || !current) return;
    if (!current.userAnswers) current.userAnswers = {};
    current.userAnswers[STEPS[currentStep].id] = ta.value;
  }

  function finishAnalysis(containerEl) {
    if (window.Progress && current) {
      window.Progress.addLabSession(current.id, 'completed');
    }
    containerEl.innerHTML = `
      <div class="lab-complete">
        <h2>✅ أتممتِ تحليل حديث: ${current.title}</h2>
        <p>يمكنك مراجعة إجاباتك أو اختيار حديث آخر.</p>
        <div class="lab-complete-actions">
          <button class="btn btn-primary" id="lab-again">تحليل حديث آخر</button>
          <button class="btn btn-ghost" id="lab-review">مراجعة إجاباتي</button>
        </div>
      </div>
    `;
    containerEl.querySelector('#lab-again').addEventListener('click', () => renderList(containerEl));
    containerEl.querySelector('#lab-review').addEventListener('click', () => {
      const summary = STEPS.map(s => `
        <div class="lab-review-item">
          <h4>${s.title}</h4>
          <p class="lab-user-answer">${current.userAnswers?.[s.id] || '—'}</p>
          <p class="lab-model-answer">${current.analysis?.[s.id] || '—'}</p>
        </div>
      `).join('');
      containerEl.innerHTML = `
        <div class="lab-review">
          <h2>مراجعة إجاباتك — ${current.title}</h2>
          ${summary}
          <button class="btn btn-primary" id="lab-again2">تحليل حديث آخر</button>
        </div>
      `;
      containerEl.querySelector('#lab-again2').addEventListener('click', () => renderList(containerEl));
    });
  }

  function truncate(str, n) {
    if (!str) return '';
    return str.length > n ? str.slice(0, n) + '…' : str;
  }

  return { load, renderList, openHadith, STEPS };
})();

window.Lab = Lab;