/* ===== موسوعة الإشكالات النحوية + الخرائط الذهنية =====
   يُحمَّل قبل app.js ويستعمل دواله (showScreen, openLesson, screens...) عند التشغيل. */

// ===== أدوات =====
function elx(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// عناوين الأمثلة الإضافية وجملها، للبحث
function exText(c) {
  return (c.exs || []).map(([label, s]) => label + ' ' + s).join(' ');
}

function irabList(rows) {
  const dl = elx('dl', 'enc-irab');
  rows.forEach(([w, a]) => { dl.appendChild(elx('dt', '', w)); dl.appendChild(elx('dd', '', a)); });
  return dl;
}

// يميّز الأمثلة والآيات داخل النص
function fillText(node, text) {
  text.split(/(«[^»]*»|﴿[^﴾]*﴾)/).forEach(part => {
    if (!part) return;
    if (part[0] === '«' || part[0] === '﴿') node.appendChild(elx('span', 'ex', part));
    else node.appendChild(document.createTextNode(part));
  });
  return node;
}

// ===== البحث =====
function normAr(s) {
  return s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
    .replace(/[^\u0621-\u064A0-9]+/g, ' ').trim();
}
function stemAr(w) {
  let t = w.replace(/^(وال|فال|بال|كال|ال|لل)(?=..)/, '');
  if (t.length > 4) t = t.replace(/(ها|هم|ات|ون|ين|ان)$/, '');
  if (t.length > 3) t = t.replace(/[هي]$/, '');
  return t;
}
const ENC_STOP = new Set(['لماذا', 'لما', 'لم', 'ما', 'ماذا', 'هل', 'كيف', 'متي', 'اين', 'من', 'في', 'علي', 'عن', 'الي', 'هو', 'هي',
  'هذا', 'هذه', 'الفرق', 'فرق', 'بين', 'نقول', 'اقول', 'اعرب', 'اعراب', 'نعرب', 'معني', 'معنا', 'تعريف', 'و', 'او', 'ثم', 'يكون', 'تكون', 'اعرف', 'افرق',
  'كلمه', 'بعد', 'قبل', 'جا', 'سبب', 'حكم', 'يعني', 'اسم', 'النحو'].map(normAr));
let encIndex = null;
function buildEncIndex() {
  const words = s => normAr(s || '').split(' ').filter(Boolean).map(stemAr);
  encIndex = ENCYCLOPEDIA.map(c => ({
    c,
    f: [[words(c.t), 6], [words(c.q), 5], [words(c.k), 4], [words(c.ex), 3], [words(c.def), 2], [words(c.why + ' ' + (c.more || '') + ' ' + exText(c)), 1]],
    raw: normAr([c.t, c.q, c.k, c.ex, c.def, c.why, c.more || '', exText(c)].join(' '))
  }));
}
function searchEnc(q) {
  if (!encIndex) buildEncIndex();
  const all = normAr(q).split(' ').filter(Boolean);
  let toks = all.filter(w => !ENC_STOP.has(w));
  if (!toks.length) toks = all;
  if (!toks.length) return [];
  const stems = toks.map(stemAr);
  const phrase = normAr(q);
  const res = encIndex.map(({ c, f, raw }) => {
    let score = 0, hit = 0;
    stems.forEach(t => {
      let best = 0;
      f.forEach(([ws, wt]) => ws.forEach(w => {
        const m = w === t ? 1 : (t.length >= 3 && w.startsWith(t)) || (w.length >= 3 && t.startsWith(w)) ? .6
          : (t.length >= 4 && w.includes(t)) ? .4 : 0;
        if (m * wt > best) best = m * wt;
      }));
      if (best) { hit++; score += best; }
    });
    if (hit && toks.length > 1 && raw.includes(toks.join(' '))) score += 4;
    if (hit && phrase.length > 5 && normAr(c.q).includes(phrase)) score += 8;
    return { c, hit, score };
  }).filter(r => r.hit);
  const maxHit = Math.max(0, ...res.map(r => r.hit));
  const top = res.filter(r => r.hit === maxHit).sort((a, b) => b.score - a.score);
  return top.filter(r => r.score >= top[0].score * .4).map(r => r.c);
}

// ===== شاشة الموسوعة =====
let encyFrom = 'home';     // من أين فُتحت الموسوعة
let lessonFrom = null;     // 'ency' إذا فُتح الدرس من بطاقة
let encyCat = null;
let encyScroll = 0;
const ENC_BOOKS = { r: 'التطبيق النحوي، الراجحي', u: 'شرح الآجرومية، ابن العثيمين' };

function encRefText(c) {
  return ['r', 'u'].map(b => {
    const ps = c.refs.filter(x => x[0] === b).map(x => x.slice(1).replace('-', '–'));
    return ps.length ? `${ENC_BOOKS[b]}، ص ${ps.join('، ')}` : '';
  }).filter(Boolean);
}

function buildEncBody(c) {
  const b = elx('div', 'enc-body');
  const sec = (title, cls) => {
    const s = elx('div', 'enc-sec' + (cls ? ' ' + cls : ''));
    s.appendChild(elx('h4', '', title));
    b.appendChild(s);
    return s;
  };
  fillText(sec('التعريف').appendChild(elx('p')), c.def);
  fillText(sec('سبب الحكم').appendChild(elx('p')), c.why);
  const ex = sec(c.exs ? 'أمثلة معربة لكل حالة' : 'مثال معرب', 'enc-ex');
  if (c.exs) {
    const all = c.exs.length <= 5; // الكثيرة تُطوى ما عدا الأول، وجملها ظاهرة
    if (!all) ex.appendChild(elx('p', 'enc-hint', 'اضغطي على المثال ليظهر إعرابه.'));
    c.exs.forEach(([label, s, rows], i) => {
      const d = elx('details', 'enc-case');
      d.open = all || i === 0;
      const h = elx('summary');
      h.appendChild(elx('span', 'enc-case-label', label));
      h.appendChild(elx('span', 'enc-sentence', s));
      d.appendChild(h);
      d.appendChild(irabList(rows));
      ex.appendChild(d);
    });
  } else {
    ex.appendChild(elx('div', 'enc-sentence', c.ex));
    ex.appendChild(irabList(c.irab));
  }
  if (c.more) fillText(ex.appendChild(elx('p')), c.more);
  const mis = sec('أخطاء شائعة', 'enc-mis');
  const ul = elx('ul');
  c.mis.forEach(([t, src]) => {
    const li = fillText(elx('li'), t);
    if (src === 'b') li.appendChild(elx('span', 'enc-src', 'نبّه عليه الكتاب'));
    ul.appendChild(li);
  });
  mis.appendChild(ul);
  const ref = sec('المرجع', 'enc-ref');
  encRefText(c).forEach(t => ref.appendChild(elx('p', '', t)));
  const links = [];
  c.l1.forEach(id => { const l = LESSONS_L1.find(x => x.id === id); if (l) links.push([1, l]); });
  c.l2.forEach(id => { const l = LESSONS_L2.find(x => x.id === id); if (l) links.push([2, l]); });
  if (links.length) {
    const s = sec('الدروس المرتبطة');
    const box = elx('div', 'enc-links');
    links.forEach(([lv, l]) => {
      const a = elx('button', 'enc-chip l' + lv, `${lv === 1 ? 'المستوى الأول' : 'المستوى الثاني'}: ${l.title}`);
      a.type = 'button';
      a.addEventListener('click', () => openLessonFromEncy(lv, l));
      box.appendChild(a);
    });
    s.appendChild(box);
  }
  return b;
}

function buildEncItem(c, open) {
  const item = elx('div', 'enc-item');
  item.dataset.id = c.id;
  const head = elx('button', 'enc-head');
  head.type = 'button';
  const info = elx('span', 'enc-info');
  info.appendChild(elx('span', 'enc-t', c.t));
  info.appendChild(elx('span', 'enc-q', c.q));
  head.appendChild(info);
  head.appendChild(elx('span', 'enc-arrow'));
  item.appendChild(head);
  const toggle = on => {
    item.classList.toggle('open', on);
    head.setAttribute('aria-expanded', on);
    const body = item.querySelector('.enc-body');
    if (on && !body) item.appendChild(buildEncBody(c));
    else if (!on && body) body.remove();
  };
  head.addEventListener('click', () => toggle(!item.classList.contains('open')));
  toggle(!!open);
  return item;
}

function renderEncy() {
  const q = document.getElementById('ency-q').value.trim();
  const list = document.getElementById('ency-list');
  const status = document.getElementById('ency-status');
  const cats = document.getElementById('ency-cats');
  list.innerHTML = '';
  cats.innerHTML = '';
  cats.style.display = q ? 'none' : '';
  if (q) {
    const res = searchEnc(q);
    status.textContent = res.length
      ? (res.length === 1 ? 'بطاقة واحدة' : `عدد البطاقات: ${res.length}`)
      : 'لا توجد بطاقة لهذا السؤال. جرّبي كلمة واحدة، مثل: الخبر، أو: المنادى.';
    res.forEach((c, i) => list.appendChild(buildEncItem(c, i === 0)));
    return;
  }
  status.textContent = '';
  ['الكل', ...ENC_CATS].forEach(name => {
    const val = name === 'الكل' ? null : name;
    const b = elx('button', 'enc-cat' + (encyCat === val ? ' on' : ''), name);
    b.type = 'button';
    b.setAttribute('aria-pressed', encyCat === val);
    b.addEventListener('click', () => { encyCat = val; renderEncy(); });
    cats.appendChild(b);
  });
  ENC_CATS.filter(k => !encyCat || k === encyCat).forEach(k => {
    list.appendChild(elx('div', 'part-header', k));
    ENCYCLOPEDIA.filter(c => c.cat === k).forEach(c => list.appendChild(buildEncItem(c)));
  });
}

function showEncyScreen() {
  headerTitle.textContent = 'موسوعة الإشكالات';
  showScreen('ency');
}
function openEncyHome() {
  encyFrom = 'home';
  encyCat = null;
  document.getElementById('ency-q').value = '';
  renderEncy();
  showEncyScreen();
  window.scrollTo(0, 0);
}
function openEncyCard(id) {
  encyScroll = window.scrollY;
  encyFrom = 'lesson';
  encyCat = null;
  document.getElementById('ency-q').value = '';
  renderEncy();
  showEncyScreen();
  const item = document.querySelector(`.enc-item[data-id="${id}"]`);
  item.querySelector('.enc-head').click();
  window.scrollTo(0, item.getBoundingClientRect().top + window.scrollY - 90);
}
function openLessonFromEncy(level, lesson) {
  encyScroll = window.scrollY;
  lessonFrom = 'ency';
  currentLevel = level;
  currentLessons = level === 1 ? LESSONS_L1 : LESSONS_L2;
  openLesson(lesson);
}
// يُستدعى من زر الرجوع في app.js، ويعيد true إذا تولّى الرجوع
function encyHandleBack() {
  if (screens.ency.classList.contains('active')) {
    if (encyFrom !== 'lesson') return false;
    encyFrom = 'home';
    headerTitle.textContent = currentLesson.title;
    showScreen('lesson');
    drawMaps();
    window.scrollTo(0, encyScroll);
    return true;
  }
  if (screens.lesson.classList.contains('active') && lessonFrom === 'ency') {
    lessonFrom = null;
    encyFrom = 'home';
    currentLesson = null;
    currentLevel = null;
    currentLessons = null;
    showEncyScreen();
    window.scrollTo(0, encyScroll);
    return true;
  }
  return false;
}

document.getElementById('ency-count').textContent = `${ENCYCLOPEDIA.length} بطاقة`;
const cardEncy = document.getElementById('card-ency');
cardEncy.addEventListener('click', openEncyHome);
cardEncy.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEncyHome(); }
});
document.getElementById('ency-q').addEventListener('input', renderEncy);

// ===== بطاقات الموسوعة داخل الدرس =====
function renderLessonCards(container, level, lesson) {
  const cards = ENCYCLOPEDIA.filter(c => c['l' + level].includes(lesson.id));
  if (!cards.length) return;
  const box = elx('div', 'lesson-cards');
  box.appendChild(elx('div', 'part-header', 'إشكالات مرتبطة بالدرس'));
  const wrap = elx('div', 'enc-links');
  cards.forEach(c => {
    const b = elx('button', 'enc-chip', c.t);
    b.type = 'button';
    b.addEventListener('click', () => openEncyCard(c.id));
    wrap.appendChild(b);
  });
  box.appendChild(wrap);
  container.appendChild(box);
}

// ===== الخريطة الذهنية =====
const MAP_TYPES = { r: 'القاعدة', c: 'الشروط والأقسام', x: 'استثناء أو تنبيه', e: 'أمثلة' };
function renderLessonMap(container, m, book) {
  if (!m) return;
  const card = elx('div', 'mm-card');
  card.appendChild(elx('div', 'mm-label', 'خريطة الدرس'));
  const map = elx('div', 'mm');
  map.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg')).setAttribute('aria-hidden', 'true');
  map.appendChild(elx('div', 'mm-root', m.root));
  const cols = elx('div', 'mm-cols');
  // توزيع الفروع على عمودين متقاربين في الطول (عمود واحد على الهاتف)
  const size = b => b[2].length + 1.6;
  const half = m.b.reduce((s, b) => s + size(b), 0) / 2;
  const colA = elx('div', 'mm-col'), colB = elx('div', 'mm-col');
  let acc = 0;
  m.b.forEach(b => {
    const target = acc + size(b) / 2 <= half || !colA.childElementCount ? colA : colB;
    acc += size(b);
    const br = elx('div', 'mm-branch t-' + b[0]);
    br.appendChild(elx('div', 'mm-node', b[1]));
    const ul = elx('ul', 'mm-leaves');
    b[2].forEach(t => ul.appendChild(fillText(elx('li'), t)));
    br.appendChild(ul);
    target.appendChild(br);
  });
  cols.appendChild(colA);
  if (colB.childElementCount) cols.appendChild(colB);
  map.appendChild(cols);
  card.appendChild(map);
  const lg = elx('div', 'mm-legend');
  Object.keys(MAP_TYPES).filter(k => m.b.some(b => b[0] === k)).forEach(k => lg.appendChild(elx('span', 't-' + k, MAP_TYPES[k])));
  card.appendChild(lg);
  card.appendChild(elx('div', 'mm-ref', `المرجع: ${book}، ص ${m.p}`));
  container.appendChild(card);
  requestAnimationFrame(drawMaps);
}
// يرسم الخطوط بين العقد حسب أماكنها الفعلية
function drawMaps() {
  document.querySelectorAll('.mm').forEach(map => {
    const svg = map.querySelector('svg'), o = map.getBoundingClientRect();
    if (!o.width) return;
    svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
    svg.innerHTML = '';
    const add = (d, cls) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', cls);
      svg.appendChild(p);
    };
    const box = n => { const r = n.getBoundingClientRect(); return { r: r.right - o.left, l: r.left - o.left, t: r.top - o.top, b: r.bottom - o.top, m: (r.top + r.bottom) / 2 - o.top }; };
    const root = box(map.querySelector('.mm-root')), rx = (root.l + root.r) / 2;
    let last = null;   // آخر عقدة مرسومة، لوصل العمودين إذا صارا تحت بعضهما على الهاتف
    map.querySelectorAll('.mm-col').forEach((col, ci) => {
      const tx = box(col).r - 5;
      if (ci && col.offsetTop === col.parentNode.firstChild.offsetTop) last = null;
      col.querySelectorAll('.mm-branch').forEach(br => {
        const n = box(br.querySelector('.mm-node')), type = br.className.match(/t-\w/)[0];
        if (!last) {
          const y = root.b + 12;
          add(`M${rx} ${root.b} Q${rx} ${y} ${(rx + tx) / 2} ${y} T${tx} ${n.m - 12} Q${tx} ${n.m} ${n.r} ${n.m}`, 'mm-l1');
        } else {
          add(`M${tx} ${last.m - 10} V${n.m - 12} Q${tx} ${n.m} ${n.r} ${n.m}`, 'mm-l1');
        }
        last = n;
        const lx = n.r - 14;
        br.querySelectorAll('li').forEach(li => {
          const k = box(li), y = k.t + Math.min(17, (k.b - k.t) / 2);
          add(`M${lx} ${n.b} V${y - 8} Q${lx} ${y} ${k.r} ${y}`, 'mm-l2 ' + type);
        });
      });
    });
  });
}
window.addEventListener('resize', drawMaps);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawMaps);
