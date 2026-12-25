/**
 * exercises.js — نظام التدريبات
 * تطبيق علوم الحديث — المرحلة 2
 */

const Exercises = (() => {
  'use strict';

  let exercises = [];
  let current = null;
  let currentIndex = 0;
  let userAnswers = {};
  let container = null;

  async function load() {
    try {
      const res = await fetch('data/exercises.json');
      if (!res.ok) throw new Error('فشل تحميل exercises.json');
      const data = await res.json();
      exercises = data.exercises || [];
      return exercises;
    } catch (e) {
      console.error('Exercises: فشل التحميل', e);
      exercises = [];
      return [];
    }
  }

  function renderList(containerEl, unitId = null) {
    container = containerEl;
    if (!container) return;

    const filtered = unitId ? exercises.filter(e => e.unit === unitId) : exercises;

    container.innerHTML = `
      <div class="exercises-header">
        <h2>📝 التدريبات</h2>
        <p>${filtered.length} تدريب ${unitId ? `في ${unitId}` : ''}</p>
      </div>
      <div class="exercises-list">
        ${filtered.map((e, i) => `
          <div class="exercise-item" data-exercise-id="${e.id}">
            <div class="exercise-item-header">
              <span class="exercise-type">${typeLabel(e.type)}</span>
              <span class="exercise-unit">${e.unit}</span>
            </div>
            <p class="exercise-question">${e.question}</p>
            <button class="btn btn-primary" data-action="start" data-id="${e.id}">
              ابدئي
            </button>
          </div>
        `).join('')}
      </div>
    `;

    container.querySelectorAll('[data-action="start"]').forEach(btn => {
      btn.addEventListener('click', () => start(btn.dataset.id));
    });
  }

  function start(exerciseId) {
    const idx = exercises.findIndex(e => e.id === exerciseId);
    if (idx < 0) return;
    currentIndex = idx;
    userAnswers = {};
    renderCurrent(container);
  }

  function renderCurrent(containerEl) {
    current = exercises[currentIndex];
    if (!current) return;

    containerEl.innerHTML = `
      <div class="exercise-view">
        <div class="exercise-view-header">
          <button class="btn btn-ghost" id="ex-back">← عودة</button>
          <span>${currentIndex + 1} / ${exercises.length}</span>
        </div>
        <div class="exercise-body">
          <span class="exercise-type">${typeLabel(current.type)}</span>
          <h3>${current.question}</h3>
          <div id="ex-input-area"></div>
          <div class="exercise-actions">
            <button class="btn btn-primary" id="ex-submit">تحقّقي</button>
            <button class="btn btn-ghost" id="ex-hint">تلميح</button>
          </div>
          <div class="exercise-feedback" id="ex-feedback" hidden></div>
          <div class="exercise-hint" id="ex-hint-box" hidden>💡 ${current.hint || '—'}</div>
        </div>
        <div class="exercise-nav">
          <button class="btn btn-ghost" id="ex-prev" ${currentIndex === 0 ? 'disabled' : ''}>السابق</button>
          <button class="btn btn-ghost" id="ex-next" ${currentIndex === exercises.length - 1 ? 'disabled' : ''}>التالي</button>
        </div>
      </div>
    `;

    renderInput(containerEl.querySelector('#ex-input-area'));

    containerEl.querySelector('#ex-back').addEventListener('click', () => renderList(containerEl));
    containerEl.querySelector('#ex-submit').addEventListener('click', () => checkAnswer(containerEl));
    containerEl.querySelector('#ex-hint').addEventListener('click', () => {
      const box = containerEl.querySelector('#ex-hint-box');
      box.hidden = !box.hidden;
    });
    containerEl.querySelector('#ex-prev').addEventListener('click', () => {
      if (currentIndex > 0) { currentIndex--; renderCurrent(containerEl); }
    });
    containerEl.querySelector('#ex-next').addEventListener('click', () => {
      if (currentIndex < exercises.length - 1) { currentIndex++; renderCurrent(containerEl); }
    });
  }

  function renderInput(area) {
    if (!area || !current) return;

    if (current.type === 'multiple_choice') {
      area.innerHTML = `
        <div class="ex-options">
          ${current.options.map((opt, i) => `
            <label class="ex-option">
              <input type="radio" name="ex-opt" value="${i}" />
              <span>${opt}</span>
            </label>
          `).join('')}
        </div>
      `;
    } else if (current.type === 'true_false') {
      area.innerHTML = `
        <div class="ex-options">
          <label class="ex-option"><input type="radio" name="ex-tf" value="true" /><span>صح</span></label>
          <label class="ex-option"><input type="radio" name="ex-tf" value="false" /><span>خطأ</span></label>
        </div>
      `;
    } else if (current.type === 'fill_blank') {
      area.innerHTML = `<input type="text" class="ex-input" id="ex-fill" placeholder="اكتبي إجابتك..." />`;
    } else if (current.type === 'ordering') {
      area.innerHTML = `
        <ul class="ex-ordering" id="ex-ordering">
          ${shuffle([...current.options]).map(opt => `
            <li draggable="true" class="ex-order-item">${opt}</li>
          `).join('')}
        </ul>
        <p class="ex-ordering-hint">رتّبي العناصر بالسحب والإفلات.</p>
      `;
      initDragAndDrop(area.querySelector('#ex-ordering'));
    } else {
      area.innerHTML = `<textarea class="ex-textarea" id="ex-open" placeholder="اكتبي إجابتك..."></textarea>`;
    }
  }

  function checkAnswer(containerEl) {
    if (!current) return;
    let isCorrect = false;
    let userAnswer = null;

    if (current.type === 'multiple_choice') {
      const sel = containerEl.querySelector('input[name="ex-opt"]:checked');
      if (sel) { userAnswer = parseInt(sel.value, 10); isCorrect = userAnswer === current.answer; }
    } else if (current.type === 'true_false') {
      const sel = containerEl.querySelector('input[name="ex-tf"]:checked');
      if (sel) { userAnswer = sel.value === 'true'; isCorrect = userAnswer === current.answer; }
    } else if (current.type === 'fill_blank') {
      const val = (containerEl.querySelector('#ex-fill')?.value || '').trim();
      userAnswer = val;
      isCorrect = normalize(val) === normalize(current.answer);
    } else if (current.type === 'ordering') {
      const items = [...containerEl.querySelectorAll('#ex-ordering .ex-order-item')].map(el => el.textContent);
      userAnswer = items;
      isCorrect = JSON.stringify(items) === JSON.stringify(current.answer);
    } else {
      const val = (containerEl.querySelector('#ex-open')?.value || '').trim();
      userAnswer = val;
      isCorrect = val.length >= (current.minLength || 3);
    }

    const fb = containerEl.querySelector('#ex-feedback');
    fb.hidden = false;
    fb.className = 'exercise-feedback ' + (isCorrect ? 'is-correct' : 'is-wrong');
    fb.innerHTML = `
      <strong>${isCorrect ? '✅ إجابة صحيحة!' : '❌ حاولي مرة أخرى'}</strong>
      <p>${current.explanation || ''}</p>
    `;

    if (isCorrect && window.Progress) {
      window.Progress.markExerciseDone(current.id);
    }
  }

  function typeLabel(type) {
    return ({
      multiple_choice: 'اختيار من متعدد',
      true_false: 'صح / خطأ',
      fill_blank: 'إكمال',
      ordering: 'ترتيب',
      open: 'سؤال مفتوح'
    })[type] || type;
  }

  function normalize(s) {
    return (s || '').trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function initDragAndDrop(list) {
    if (!list) return;
    let dragging = null;
    list.addEventListener('dragstart', e => {
      if (e.target.classList.contains('ex-order-item')) dragging = e.target;
    });
    list.addEventListener('dragover', e => {
      e.preventDefault();
      const target = e.target.closest('.ex-order-item');
      if (target && target !== dragging) {
        const rect = target.getBoundingClientRect();
        const before = (e.clientY - rect.top) < rect.height / 2;
        list.insertBefore(dragging, before ? target : target.nextSibling);
      }
    });
  }

  return { load, renderList, start, getExercises: () => exercises };
})();

window.Exercises = Exercises;