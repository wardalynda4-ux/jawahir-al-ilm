/* ===== بطاقات المستوى الثاني: «ثبّتي الدرس» =====
   يُحمَّل بعد encyclopedia.js (يستعمل elx و fillText) وقبل app.js.
   المادة في data/cards_level2.js: flash سؤال وجواب، irab جملة تُعرب، quiz اختيار من متعدد. */

function cardBtn(cls, text, onClick) {
  const b = elx('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

// العدد مع المعدود: بطاقة واحدة، بطاقتان، 5 بطاقات، 12 بطاقة
function countCards(n) {
  if (n === 1) return 'بطاقة واحدة';
  if (n === 2) return 'بطاقتان';
  return n + (n <= 10 ? ' بطاقات' : ' بطاقة');
}

// مجموعة بطاقات تُقلب واحدة واحدة؛ ما لم تتقنه الأخت يعود في آخر المجموعة
function renderDeck(items, type) {
  const box = elx('div', 'rv-deck');
  let queue, known;

  const start = () => { queue = items.slice(); known = 0; draw(false); };
  const focusMain = () => {
    const b = box.querySelector('.rv-main');
    if (b) b.focus({ preventScroll: true });
  };

  function draw(open) {
    box.innerHTML = '';
    if (!queue.length) {
      const end = elx('div', 'rv-card rv-end');
      end.appendChild(elx('div', 'rv-front', 'أحسنتِ، أتممتِ ' + countCards(items.length)));
      box.appendChild(end);
      const row = elx('div', 'rv-actions');
      row.appendChild(cardBtn('rv-btn rv-main', 'ابدئي من جديد', () => { start(); focusMain(); }));
      box.appendChild(row);
      return;
    }
    const item = queue[0];
    const status = elx('div', 'rv-status', `أتقنتِ ${known} من ${items.length}`);
    status.setAttribute('role', 'status');
    box.appendChild(status);

    const reveal = () => { draw(true); focusMain(); };
    const card = elx('div', 'rv-card' + (open ? ' open' : ''));
    card.appendChild(elx('div', 'rv-kind', type === 'irab' ? (item[2] ? 'أعربي: ' + item[2] : 'أعربي الجملة') : 'سؤال'));
    card.appendChild(fillText(elx('div', 'rv-front'), item[0]));
    if (open) card.appendChild(type === 'irab' ? irabBack(item[1]) : fillText(elx('div', 'rv-back'), item[1]));
    else card.addEventListener('click', reveal);
    box.appendChild(card);

    const row = elx('div', 'rv-actions');
    if (open) {
      row.appendChild(cardBtn('rv-btn rv-main', 'أتقنتُها', () => { queue.shift(); known++; draw(false); focusMain(); }));
      row.appendChild(cardBtn('rv-btn ghost', 'أعيديها لاحقا', () => { queue.push(queue.shift()); draw(false); focusMain(); }));
    } else {
      row.appendChild(cardBtn('rv-btn rv-main', type === 'irab' ? 'أظهري الإعراب' : 'أظهري الجواب', reveal));
    }
    box.appendChild(row);
  }

  start();
  return box;
}

// صفوف الإعراب؛ الصف الذي لا كلمة له ملاحظة بعرض البطاقة
function irabBack(rows) {
  const back = elx('div', 'rv-back rv-irab');
  rows.forEach(([word, parse]) => {
    const row = elx('div', word ? 'rv-row' : 'rv-note');
    if (word) row.appendChild(elx('b', '', word));
    row.appendChild(elx('span', '', parse));
    back.appendChild(row);
  });
  return back;
}

function renderCardsQuiz(quiz) {
  const box = elx('div', 'rv-quiz');
  const score = elx('div', 'rv-status');
  score.setAttribute('role', 'status');
  let answered = 0, right = 0;

  quiz.forEach((q, i) => {
    const card = elx('div', 'quiz-card');
    card.appendChild(fillText(elx('div', 'q', `${i + 1}. `), q.q));
    const opts = elx('div', 'quiz-opts');
    q.opts.forEach((text, oi) => {
      opts.appendChild(cardBtn('quiz-opt', text, e => {
        const chosen = e.currentTarget;
        if (chosen.classList.contains('disabled')) return;
        [...opts.children].forEach((b, bi) => {
          b.classList.add('disabled');
          b.setAttribute('aria-disabled', 'true');
          if (bi === q.ans) b.classList.add('correct');
        });
        if (oi !== q.ans) chosen.classList.add('wrong');
        else right++;
        const why = elx('div', 'rv-why');
        why.setAttribute('role', 'status');
        why.appendChild(elx('b', '', oi === q.ans ? 'أحسنتِ. ' : 'راجعي: '));
        card.appendChild(fillText(why, q.why));
        if (++answered === quiz.length) score.textContent = `نتيجتك: ${right} من ${quiz.length}`;
      }));
    });
    card.appendChild(opts);
    box.appendChild(card);
  });
  box.appendChild(score);
  return box;
}

function renderReviewCards(container, lesson) {
  const data = CARDS_L2[lesson.id];
  if (!data) return;
  const kinds = [
    ['flash', 'سؤال وجواب', () => renderDeck(data.flash, 'flash')],
    ['irab', 'أعربي بنفسك', () => renderDeck(data.irab, 'irab')],
    ['quiz', 'اختبري نفسك', () => renderCardsQuiz(data.quiz)],
  ].filter(([key]) => (data[key] || []).length);

  const section = elx('section', 'rv');
  section.id = 'review-cards';
  section.appendChild(elx('h3', 'rv-title', 'ثبّتي الدرس'));
  const tabs = elx('div', 'rv-tabs');
  const panels = kinds.map(([key, label, build], i) => {
    const panel = elx('div', 'rv-panel');
    panel.hidden = i > 0;
    panel.appendChild(build());
    const tab = cardBtn('rv-tab', label, () => {
      panels.forEach(p => { p.hidden = p !== panel; });
      [...tabs.children].forEach(t => t.setAttribute('aria-pressed', String(t === tab)));
    });
    tab.appendChild(elx('small', '', String(data[key].length)));
    tab.setAttribute('aria-pressed', String(i === 0));
    tabs.appendChild(tab);
    return panel;
  });
  section.appendChild(tabs);
  panels.forEach(p => section.appendChild(p));
  section.appendChild(elx('div', 'rv-src', 'البطاقات والخريطة مستخرجة من نص الكتاب، وتحتاج إلى مراجعة المشرفة.'));
  container.appendChild(section);
}

// زر في أول الدرس يوصل إلى البطاقات مباشرة
function renderReviewJump(container, lesson) {
  if (!CARDS_L2[lesson.id]) return;
  container.appendChild(cardBtn('rv-jump', 'إلى بطاقات الدرس ↓', () => {
    document.getElementById('review-cards').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}
