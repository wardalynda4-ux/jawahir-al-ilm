/**
 * quiz.js — اختبار التحليل
 * تطبيق علوم الحديث — المرحلة 2
 */

const Quiz = (() => {
  'use strict';

  let quizzes = [];
  let current = null;
  let answers = [];
  let currentIndex = 0;
  let timer = null;
  let timeLeft = 0;
  let container = null;

  async function load() {
    try {
      const res = await fetch('data/exercises.json');
      const data = await res.json();
      quizzes = (data.quizzes || []);
      return quizzes;
    } catch (e) {
      console.error('Quiz: فشل التحميل', e);
      quizzes = [];
      return [];
    }
  }

  function renderList(containerEl) {
    container = containerEl;
    if (!container) return;

    container.innerHTML = `
      <div class="quiz-header">
        <h2>🏆 اختبار التحليل</h2>
        <p>اختاري اختبارًا لبدء التقييم.</p>
      </div>
      <div class="quiz-grid">
        ${quizzes.map(q => `
          <div class="quiz-card">
            <h3>${q.title}</h3>
            <p>${q.description || ''}</p>
            <div class="quiz-card-meta">
              <span>${q.questions.length} أسئلة</span>
              <span>${q.duration || 10} دقيقة</span>
            </div>
            <button class="btn btn-primary" data-quiz-id="${q.id}">ابدئي الاختبار</button>
          </div>
        `).join('')}
      </div>
    `;

    container.querySelectorAll('[data-quiz-id]').forEach(btn => {
      btn.addEventListener('click', () => start(btn.dataset.quizId));
    });
  }

  function start(quizId) {
    current = quizzes.find(q => q.id === quizId);
    if (!current) return;
    currentIndex = 0;
    answers = new Array(current.questions.length).fill(null);
    timeLeft = (current.duration || 10) * 60;
    renderQuestion();
    startTimer();
  }

  function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      timeLeft -= 1;
      const el = container?.querySelector('#quiz-timer');
      if (el) el.textContent = formatTime(timeLeft);
      if (timeLeft <= 0) finish();
    }, 1000);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderQuestion() {
    const q = current.questions[currentIndex];
    container.innerHTML = `
      <div class="quiz-view">
        <div class="quiz-view-header">
          <h2>${current.title}</h2>
          <div class="quiz-timer" id="quiz-timer">${formatTime(timeLeft)}</div>
        </div>
        <div class="quiz-progress">
          <div class="quiz-progress-bar" style="width:${((currentIndex + 1) / current.questions.length) * 100}%"></div>
        </div>
        <p class="quiz-counter">السؤال ${currentIndex + 1} من ${current.questions.length}</p>
        <div class="quiz-question">
          <h3>${q.question}</h3>
          <div class="quiz-options">
            ${q.options.map((opt, i) => `
              <label class="quiz-option ${answers[currentIndex] === i ? 'is-selected' : ''}">
                <input type="radio" name="quiz-opt" value="${i}" ${answers[currentIndex] === i ? 'checked' : ''}/>
                <span>${opt}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="quiz-nav">
          <button class="btn btn-ghost" id="quiz-prev" ${currentIndex === 0 ? 'disabled' : ''}>السابق</button>
          ${currentIndex < current.questions.length - 1
            ? `<button class="btn btn-primary" id="quiz-next">التالي</button>`
            : `<button class="btn btn-primary" id="quiz-finish">إنهاء</button>`}
        </div>
      </div>
    `;

    container.querySelectorAll('input[name="quiz-opt"]').forEach(inp => {
      inp.addEventListener('change', () => {
        answers[currentIndex] = parseInt(inp.value, 10);
      });
    });
    container.querySelector('#quiz-prev')?.addEventListener('click', () => {
      if (currentIndex > 0) { currentIndex--; renderQuestion(); }
    });
    container.querySelector('#quiz-next')?.addEventListener('click', () => {
      if (currentIndex < current.questions.length - 1) { currentIndex++; renderQuestion(); }
    });
    container.querySelector('#quiz-finish')?.addEventListener('click', finish);
  }

  function finish() {
    clearInterval(timer);
    let correct = 0;
    current.questions.forEach((q, i) => {
      if (answers[i] === q.answer) correct++;
    });
    const total = current.questions.length;
    const pct = Math.round((correct / total) * 100);

    if (window.Progress) window.Progress.addQuizResult(current.id, correct, total);

    container.innerHTML = `
      <div class="quiz-result">
        <h2>نتيجتك: ${pct}%</h2>
        <p>${correct} من ${total} إجابة صحيحة</p>
        <div class="quiz-result-bar"><div style="width:${pct}%"></div></div>
        <div class="quiz-review">
          ${current.questions.map((q, i) => {
            const ok = answers[i] === q.answer;
            return `
              <div class="quiz-review-item ${ok ? 'is-correct' : 'is-wrong'}">
                <h4>${q.question}</h4>
                <p>إجابتك: ${answers[i] !== null ? q.options[answers[i]] : '—'}</p>
                ${!ok ? `<p>الإجابة الصحيحة: ${q.options[q.answer]}</p>` : ''}
                ${q.explanation ? `<p class="quiz-explanation">${q.explanation}</p>` : ''}
              </div>
            `;
          }).join('')}
        </div>
        <button class="btn btn-primary" id="quiz-again">اختبار آخر</button>
      </div>
    `;
    container.querySelector('#quiz-again').addEventListener('click', () => renderList(container));
  }

  return { load, renderList, start, getQuizzes: () => quizzes };
})();

window.Quiz = Quiz;