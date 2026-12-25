/**
 * review.js — نظام المراجعة الذكية (البطاقات التعليمية)
 * تطبيق علوم الحديث — المرحلة 2
 *
 * المهام:
 * - عرض بطاقات تعليمية للمصطلحات
 * - قلب البطاقة (تعريف/مصطلح)
 * - التنقل بين البطاقات
 * - اختيار عشوائي للمراجعة
 */

const Review = (() => {
  'use strict';

  let allTerms = [];
  let cards = [];
  let currentIndex = 0;
  let flipped = false;
  let container = null;
  let filterCategory = 'all';

  // ─── تحميل المصطلحات ───
  async function load() {
    try {
      const res = await fetch('data/terms.json');
      if (!res.ok) throw new Error('فشل تحميل terms.json');
      const data = await res.json();
      allTerms = data.terms || [];
      return allTerms;
    } catch (e) {
      console.error('Review: فشل التحميل', e);
      allTerms = [];
      return [];
    }
  }

  // ─── عرض المراجعة ───
  function render(containerEl) {
    container = containerEl;
    if (!container) return;

    // تصفية المصطلحات
    const filtered = filterCategory === 'all'
      ? allTerms
      : allTerms.filter(t => t.category === filterCategory);

    // اختيار 20 بطاقة عشوائية
    cards = shuffle([...filtered]).slice(0, 20);
    currentIndex = 0;
    flipped = false;

    const categories = [...new Set(allTerms.map(t => t.category))].sort();

    container.innerHTML = `
      <div class="review-header">
        <h2>🧠 المراجعة الذكية</h2>
        <p class="review-intro">اختاري فئة، ثم اقلبي البطاقات لمراجعة المصطلحات.</p>
      </div>

      <div class="review-filters">
        <select id="review-category">
          <option value="all">كل التصنيفات (${allTerms.length})</option>
          ${categories.map(c => `
            <option value="${c}" ${filterCategory === c ? 'selected' : ''}>
              ${c} (${allTerms.filter(t => t.category === c).length})
            </option>
          `).join('')}
        </select>
        <button class="btn btn-ghost" id="review-shuffle">🔀 خلط جديد</button>
      </div>

      <div class="review-card-area" id="review-card-area"></div>
    `;

    container.querySelector('#review-category').addEventListener('change', (e) => {
      filterCategory = e.target.value;
      render(container);
    });

    container.querySelector('#review-shuffle').addEventListener('click', () => {
      cards = shuffle([...cards]);
      currentIndex = 0;
      flipped = false;
      renderCard();
    });

    renderCard();
  }

  // ─── عرض البطاقة الحالية ───
  function renderCard() {
    const area = container.querySelector('#review-card-area');
    if (!area) return;

    if (cards.length === 0) {
      area.innerHTML = `
        <p class="empty-state">لا توجد بطاقات للمراجعة في هذه الفئة.</p>
      `;
      return;
    }

    const term = cards[currentIndex];
    const progress = ((currentIndex + 1) / cards.length) * 100;

    area.innerHTML = `
      <div class="review-progress">
        <div class="review-progress-bar" style="width:${progress}%"></div>
      </div>
      <p class="review-counter">البطاقة ${currentIndex + 1} من ${cards.length}</p>

      <div class="flashcard ${flipped ? 'is-flipped' : ''}" id="flashcard">
        <div class="flashcard-inner">
          <div class="flashcard-front">
            <span class="flashcard-label">المصطلح</span>
            <h3>${term.name}</h3>
            <span class="flashcard-category-badge">${term.category}</span>
            <p class="flashcard-hint">انقري لعرض التعريف</p>
          </div>
          <div class="flashcard-back">
            <span class="flashcard-label">التعريف</span>
            <p class="flashcard-definition">${term.short_definition}</p>
            <span class="flashcard-unit-badge">${term.unit}</span>
          </div>
        </div>
      </div>

      <div class="review-nav">
        <button class="btn btn-ghost" id="review-prev" ${currentIndex === 0 ? 'disabled' : ''}>
          ← السابق
        </button>
        <button class="btn btn-warning" id="review-flip">
          🔄 اقلب البطاقة
        </button>
        <button class="btn btn-primary" id="review-next" ${currentIndex === cards.length - 1 ? 'disabled' : ''}>
          التالي →
        </button>
      </div>

      <div class="review-jump">
        <input type="range" id="review-slider" min="0" max="${cards.length - 1}" value="${currentIndex}" />
      </div>
    `;

    // ربط الأحداث
    area.querySelector('#flashcard').addEventListener('click', flipCard);
    area.querySelector('#review-flip').addEventListener('click', flipCard);

    area.querySelector('#review-prev')?.addEventListener('click', () => {
      if (currentIndex > 0) {
        currentIndex--;
        flipped = false;
        renderCard();
      }
    });

    area.querySelector('#review-next')?.addEventListener('click', () => {
      if (currentIndex < cards.length - 1) {
        currentIndex++;
        flipped = false;
        renderCard();
      }
    });

    area.querySelector('#review-slider').addEventListener('input', (e) => {
      currentIndex = parseInt(e.target.value, 10);
      flipped = false;
      renderCard();
    });

    // تسجيل المشاهدة
    if (window.Progress && term.id) {
      window.Progress.markTermViewed(term.id);
    }
  }

  // ─── قلب البطاقة ───
  function flipCard() {
    flipped = !flipped;
    const card = container.querySelector('#flashcard');
    if (card) {
      card.classList.toggle('is-flipped', flipped);
    }
    if (window.Sounds) window.Sounds.flip();
  }

  // ─── خلط مصفوفة ───
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ─── واجهة برمجية ───
  return {
    load,
    render,
    flipCard,
    getCards: () => cards,
    getAllTerms: () => allTerms
  };
})();

window.Review = Review;