/**
 * help-system.js — نظام المساعدة التدريجي
 * تطبيق علوم الحديث — المرحلة 2
 */

const HelpSystem = (() => {
  'use strict';

  const helpContents = {
    'home': { title: 'الرئيسية', tips: ['ابدئي بوحدة "المدخل: مفاهيم أساسية" إذا كنتِ جديدة.', 'استخدمي القاموس للبحث عن أي مصطلح.', 'تابعي تقدمك من خلال شريط التقدم في الأعلى.'] },
    'unit': { title: 'الوحدة', tips: ['اقرئي الدرس كاملًا قبل الانتقال للاختبار.', 'انقري على أي مصطلح لعرض تعريفه.', 'استخدمي زر "المراجعة" لتثبيت المعلومات.'] },
    'dictionary': { title: 'القاموس', tips: ['استخدمي البحث للوصول السريع.', 'صفّي حسب الوحدة أو التصنيف.', 'انقري على المصطلح لعرض تفاصيله.'] },
    'lab': { title: 'مختبر الحديث', tips: ['اقرئي السند والمتن بعناية.', 'طبّقي خطوات التحليل السبع.', 'قارني إجابتك مع التحليل النموذجي.'] },
    'exercises': { title: 'التدريبات', tips: ['حاولي حلّ السؤال قبل عرض الإجابة.', 'استخدمي التلميحات إذا احتجتِ.', 'أعيدي المحاولة على الأسئلة التي أخطأتِ فيها.'] },
    'quiz': { title: 'اختبار التحليل', tips: ['اقرئي السؤال بتمعّن.', 'لا تتعجّلي في الإجابة.', 'راجعي إجاباتك في النهاية.'] },
    'review': { title: 'المراجعة الذكية', tips: ['ركّزي على المصطلحات التي لم تتقنيها.', 'أعيدي المراجعة كل يوم.', 'استخدمي البطاقات التعليمية.'] }
  };

  let currentContext = 'home';
  let helpPanel = null;

  function setContext(context) {
    if (helpContents[context]) currentContext = context;
  }

  function show() {
    if (helpPanel) { helpPanel.remove(); helpPanel = null; return; }

    const content = helpContents[currentContext] || helpContents.home;

    helpPanel = document.createElement('div');
    helpPanel.className = 'help-panel';
    helpPanel.innerHTML = `
      <div class="help-panel-header">
        <h3>💡 مساعدة — ${content.title}</h3>
        <button class="help-close" aria-label="إغلاق">×</button>
      </div>
      <ul class="help-tips">
        ${content.tips.map(t => `<li>${t}</li>`).join('')}
      </ul>
      <div class="help-panel-footer">
        <button class="help-next-tip" hidden>تلميح آخر</button>
      </div>
    `;

    document.body.appendChild(helpPanel);

    helpPanel.querySelector('.help-close').addEventListener('click', () => {
      helpPanel.remove();
      helpPanel = null;
    });
  }

  function progressiveHint(hints, index = 0) {
    if (!Array.isArray(hints) || hints.length === 0) return null;
    const safeIndex = Math.max(0, Math.min(index, hints.length - 1));
    return { text: hints[safeIndex], isLast: safeIndex === hints.length - 1, nextIndex: safeIndex + 1 };
  }

  function attachTooltip(el, text) {
    if (!el || !text) return;
    el.setAttribute('data-tooltip', text);
    el.classList.add('has-tooltip');
  }

  function init() {
    const btn = document.createElement('button');
    btn.className = 'help-fab';
    btn.setAttribute('aria-label', 'المساعدة');
    btn.textContent = '؟';
    btn.addEventListener('click', show);
    document.body.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { setContext, show, progressiveHint, attachTooltip, getContents: () => helpContents };
})();

window.HelpSystem = HelpSystem;