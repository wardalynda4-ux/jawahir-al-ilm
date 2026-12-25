/**
 * router.js — نظام التوجيه
 * تطبيق علوم الحديث — المرحلة 2
 *
 * المهام:
 * - التوجيه بين الصفحات (views)
 * - ربط الأزرار بالعروض
 * - إدارة الحالة (hash routing)
 */

const Router = (() => {
  'use strict';

  const routes = {};
  let currentView = null;
  let container = null;
  let navButtons = [];

  // ─── تسجيل مسار ───
  function register(viewName, renderFn) {
    routes[viewName] = renderFn;
  }

  // ─── التهيئة ───
  function init(containerEl) {
    container = containerEl;
    navButtons = [...document.querySelectorAll('[data-view]')];

    navButtons.forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.view));
    });

    // hash routing
    window.addEventListener('hashchange', () => {
      const view = location.hash.replace('#', '') || 'home';
      navigate(view, false);
    });

    // التوجيه الأولي
    const initial = location.hash.replace('#', '') || 'home';
    navigate(initial, false);
  }

  // ─── التنقل ───
  function navigate(viewName, updateHash = true) {
    if (!routes[viewName]) {
      console.warn('Router: مسار غير معروف', viewName);
      viewName = 'home';
    }

    currentView = viewName;

    if (updateHash) {
      location.hash = viewName;
    }

    // تحديث الزر النشط
    navButtons.forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });

    // تحديث سياق المساعدة
    if (window.HelpSystem) {
      const ctxMap = {
        home: 'home',
        curriculum: 'unit',
        unit: 'unit',
        dictionary: 'dictionary',
        network: 'dictionary',
        lab: 'lab',
        exercises: 'exercises',
        review: 'review',
        quiz: 'quiz',
        progress: 'home'
      };
      window.HelpSystem.setContext(ctxMap[viewName] || 'home');
    }

    // تنفيذ العرض
    try {
      routes[viewName](container);
    } catch (e) {
      console.error('Router: خطأ في العرض', e);
      container.innerHTML = `
        <div class="error-state">
          <h2>⚠️ حدث خطأ</h2>
          <p>${e.message}</p>
          <button class="btn btn-primary" onclick="location.hash='home'">العودة للرئيسية</button>
        </div>
      `;
    }

    // تمرير للأعلى
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getCurrentView() { return currentView; }

  return {
    register,
    init,
    navigate,
    getCurrentView
  };
})();

window.Router = Router;