/**
 * dictionary.js — قاموس المصطلحات
 * تطبيق علوم الحديث — النسخة المُصلحة
 *
 * الإصلاحات:
 * - عرض أسماء الوحدات العربية بدلًا من "unit-01"
 * - معالجة المصطلحات المفقودة في "related" (تُعرض فقط إن وُجدت)
 * - تحسين عرض التفاصيل
 */

const Dictionary = (() => {
  'use strict';

  let terms = [];
  let curriculum = null;
  let unitsMap = {};           // { "unit-01": "المدخل: مفاهيم أساسية" }
  let termsIndex = {};         // { "term-hadith": {...} }
  let container = null;
  let currentFilter = { unit: 'all', category: 'all', search: '' };

  // ─── تحميل المصطلحات + المنهج ───
  async function load() {
    try {
      const [termsRes, currRes] = await Promise.all([
        fetch('data/terms.json'),
        fetch('data/curriculum.json').catch(() => null)
      ]);

      if (!termsRes.ok) throw new Error('فشل تحميل terms.json');
      const termsData = await termsRes.json();
      terms = termsData.terms || [];

      // بناء فهرس المصطلحات
      termsIndex = {};
      terms.forEach(t => { termsIndex[t.id] = t; });

      // تحميل المنهج لاستخراج أسماء الوحدات
      if (currRes && currRes.ok) {
        curriculum = await currRes.json();
        unitsMap = {};
        (curriculum.units || []).forEach(u => {
          unitsMap[u.id] = u.title || u.name || u.id;
        });
      }

      console.log('📖 Dictionary: تم تحميل', terms.length, 'مصطلح');
      console.log('📚 وحدات معروفة:', Object.keys(unitsMap).length);

      return terms;
    } catch (e) {
      console.error('Dictionary: فشل التحميل', e);
      terms = [];
      return [];
    }
  }

  // ─── جلب اسم الوحدة العربي ───
  function getUnitName(unitId) {
    if (!unitId) return '';
    // إذا كان في unitsMap
    if (unitsMap[unitId]) return unitsMap[unitId];
    // fallback: تنظيف الاسم
    return unitId
      .replace('unit-', 'الوحدة ')
      .replace(/^0+/, '');
  }

  // ─── عرض القاموس ───
  function render(containerEl) {
    container = containerEl;
    if (!container) return;

    // بناء قوائم الفلاتر
    const unitIds = [...new Set(terms.map(t => t.unit).filter(Boolean))].sort();
    const categories = [...new Set(terms.map(t => t.category).filter(Boolean))].sort();

    container.innerHTML = `
      <div class="dictionary-header">
        <h2>📖 قاموس المصطلحات</h2>
        <p class="dictionary-count">${terms.length} مصطلح</p>
      </div>

      <div class="dictionary-filters">
        <input type="search" id="dict-search" placeholder="🔍 ابحثي عن مصطلح..." />
        <select id="dict-unit">
          <option value="all">كل الوحدات</option>
          ${unitIds.map(u => `
            <option value="${u}">${getUnitName(u)}</option>
          `).join('')}
        </select>
        <select id="dict-category">
          <option value="all">كل التصنيفات</option>
          ${categories.map(c => `
            <option value="${c}">${c}</option>
          `).join('')}
        </select>
      </div>

      <div class="dictionary-results" id="dict-results"></div>
    `;

    // ربط الأحداث
    container.querySelector('#dict-search').addEventListener('input', (e) => {
      currentFilter.search = e.target.value.trim();
      renderResults();
    });
    container.querySelector('#dict-unit').addEventListener('change', (e) => {
      currentFilter.unit = e.target.value;
      renderResults();
    });
    container.querySelector('#dict-category').addEventListener('change', (e) => {
      currentFilter.category = e.target.value;
      renderResults();
    });

    renderResults();
  }

  // ─── عرض النتائج ───
  function renderResults() {
    const results = container.querySelector('#dict-results');
    if (!results) return;

    const filtered = terms.filter(t => {
      if (currentFilter.unit !== 'all' && t.unit !== currentFilter.unit) return false;
      if (currentFilter.category !== 'all' && t.category !== currentFilter.category) return false;
      if (currentFilter.search) {
        const q = currentFilter.search.toLowerCase();
        const inName = (t.name || '').toLowerCase().includes(q);
        const inDef = (t.short_definition || '').toLowerCase().includes(q);
        if (!inName && !inDef) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      results.innerHTML = `<p class="empty-state">لا توجد نتائج مطابقة.</p>`;
      return;
    }

    results.innerHTML = filtered.map(t => `
      <div class="dict-card" data-term-id="${t.id}">
        <div class="dict-card-header">
          <h3>${escapeHTML(t.name)}</h3>
          <span class="dict-category">${escapeHTML(t.category || '')}</span>
        </div>
        <p class="dict-definition">${escapeHTML(t.short_definition || '')}</p>
        <div class="dict-meta">
          <span class="dict-unit">${escapeHTML(getUnitName(t.unit))}</span>
        </div>
      </div>
    `).join('');

    results.querySelectorAll('.dict-card').forEach(card => {
      card.addEventListener('click', () => {
        showTermDetails(card.dataset.termId);
      });
    });
  }

  // ─── عرض تفاصيل مصطلح ───
  function showTermDetails(termId) {
    const term = termsIndex[termId];
    if (!term) {
      console.warn('المصطلح غير موجود:', termId);
      return;
    }

    if (window.Progress) window.Progress.markTermViewed(termId);

    // جمع المصطلحات ذات الصلة — فقط الموجودة
    const relatedIds = term.related || [];
    const relatedFound = relatedIds
      .map(rid => termsIndex[rid])
      .filter(Boolean);
    const relatedMissing = relatedIds.length - relatedFound.length;

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-content">
        <button class="modal-close" aria-label="إغلاق">×</button>
        <h2>${escapeHTML(term.name)}</h2>
        <p class="modal-category">${escapeHTML(term.category || '')} — ${escapeHTML(getUnitName(term.unit))}</p>

        <div class="modal-section">
          <h3>التعريف</h3>
          <p>${escapeHTML(term.short_definition || '')}</p>
        </div>

        ${relatedFound.length ? `
          <div class="modal-section">
            <h3>مصطلحات ذات صلة</h3>
            <div class="related-terms">
              ${relatedFound.map(r => `
                <span class="related-term" data-term-id="${r.id}">${escapeHTML(r.name)}</span>
              `).join('')}
            </div>
          </div>
        ` : (relatedMissing > 0 ? `
          <div class="modal-section">
            <p style="color: var(--text-light); font-size: 14px;">
              ℹ️ يوجد ${relatedMissing} مصطلح ذو صلة غير مدرج حاليًا في القاموس.
            </p>
          </div>
        ` : '')}
      </div>
    `;

    document.body.appendChild(modal);

    // إغلاق المودال
    modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });

    // النقر على مصطلح ذي صلة
    modal.querySelectorAll('.related-term').forEach(el => {
      el.addEventListener('click', () => {
        modal.remove();
        showTermDetails(el.dataset.termId);
      });
    });

    // ESC للإغلاق
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  }

  // ─── البحث ───
  function search(query) {
    currentFilter.search = query;
    renderResults();
  }

  // ─── واجهات ───
  function getTerms() { return terms; }
  function getTerm(id) { return termsIndex[id]; }

  // ─── أداة escape ───
  function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return {
    load,
    render,
    search,
    getTerms,
    getTerm,
    showTermDetails
  };
})();

window.Dictionary = Dictionary;