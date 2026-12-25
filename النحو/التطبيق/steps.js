/* ===== دروس المستوى الثاني: صفحات + إعراب كلمات الآيات =====
   يُحمَّل بعد encyclopedia.js و cards.js وقبل app.js.
   نص الدرس يبقى في data/lessons_level2.js كما هو؛ هذا الملف يصنّف فقراته (عنوان، مثال، إعراب، ملحوظة، تدريب) ويعرضها خطوة خطوة.
   بداية كل خطوة وعنوانها في data/steps_level2.js، وإعراب كلمات الآيات في data/ayat_level2.js. */

// ===== تصنيف فقرات الدرس =====
const L2_MARK = /^(?:\(([٠-٩]+)\) ?[-–]?|([٠-٩]+|هـ|[أ-ي]) ?[-–]) ?/;
const L2_GRAM = /^(?:و?(?:فعل|اسم|حرف|مبتدأ|خبر|فاعل|نائب|مفعول|ضمير|مضاف|صفة|نعت|حال|تمييز|بدل|ظرف|جار|مستثنى|منادى|توكيد|معطوف|نافية|زائدة|عاطفة|شبه|ناسخ|خافض|مركب|عطف|مجرور|مرفوع|منصوب|مصدر|جملة|لا محل|مقول|واو|فاء|لام|حال|أداة|تابع|مقسم|كلمة|لفظ|لا نافية|لا:|الباء|الواو|الفاء|اللام|الكاف|الهمزة|التاء|السين|الهاء|من حرف|[أإ]ن واسمها|كان واسمها|أصلها|مبني|تعرب|يعرب|سد|المخصوص|جواب)(?=[\s:.،؛]|$))/;
const L2_TERMS = /ن واسمها|مبني |مبنية |مرفوع |منصوب |مجرور |مجزوم |محل |فعل ماض|فعل مضارع|فعل أمر|حرف |ضمير |مبتدأ|مفعول |فاعل /;
const L2_NOTE = /^(ملحوظة|ملاحظة|تنبيه|فائدة)/;
const L2_FOLLOW = /^و?(الجملة|المصدر|الكاف|الهاء|الياء|التاء|النون|الألف|الواو|الجار|شبه|جملة|الفاعل|الخبر|المفعول|نائب|فاعل|الاسم|هو مضاف|الضمير)(?=[\s:])/;

const L2_NOTEX = /^(للماضي|فقد |والذي|والتنوين|ويقصد|وكلمات|وهما|على أن|والصواب|وخبر|لأن|لأنك|فإن|بل |أما إذا|ويهم|و?ف?كلمة|ف?جملة|وكذلك|ومن المعلوم|فالأخطاء|والواقع|وعلى|و?الكلمة|والفعل|وهذا|وهذه|وذلك|و?هكذا|أي |أي:|وتقدير|ومعنى|و?تقدير|ولك|لك |وهي|وهو|فهي|فهو|وهنا|ومنه|والأصل|والمعنى|والتقدير|نعود|فلما|ومثل|ولكن ما|أصله|على الإعراب)/;
// إعراب بلا ذكر الكلمة: «اسم استفهام مبني على الفتح...»
const isParse = x => x.length < 230 && L2_GRAM.test(x) && L2_TERMS.test(x + ' ') && !/[:،]$/.test(x);
// تتمة المثال: تقدير الجملة أو معناها أو تعليق قصير بين قوسين
const isTail = x => /^(و?تقدير|و?معنى الجملة|ومعنى|والمعنى|والتقدير|أي:|أي أ|و?الأصل:|وأصل)/.test(x) && x.length < 200 && !/:$/.test(x) || /^\([^()]*(\([^()]*\)[^()]*)*\)\.?$/.test(x) && x.length < 260;

function bareAr(s) { return s.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[^\u0621-\u064A\s]/g, ' ').trim(); }
function bareWord(s) { return bareAr(s).replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' '); }

// كلمات الجملة، ومعها الكلمة بلا واو أو فاء في أولها
function wordSet(s) {
  const w = bareWord(s).split(' ');
  return new Set(w.concat(w.filter(x => /^[وف]..../.test(x)).map(x => x.slice(1)), w.filter(x => /^[وف]../.test(x)).map(x => x.slice(1))));
}
// صف إعراب: «الكلمة: إعرابها»
function asIrab(x, lastWords) {
  const mark = (x.match(L2_MARK) || [''])[0];
  const m = x.slice(mark.length).match(/^([^:.؛]{1,48}?) ?: ?(\S.*)$/s);
  if (!m) return null;
  const heads = bareWord(m[1]).split(' ');
  const known = lastWords && heads.length <= 5 && heads.every(h => lastWords.has(h));
  if (!L2_GRAM.test(m[2]) && !(known && L2_TERMS.test(m[2]))) return null;
  if (heads.length > 6 || !known && /^(و?مثل|نحو|و?ف?تقول|أي|و?كذلك|وتعربها)$/.test(m[1])) return null;
  // تعريف مصطلح لا إعراب كلمة: «الفاعل: اسم...»
  if (!known && !mark && !L2_TERMS.test(m[2] + ' ')) return null;
  return { mark, w: m[1], t: m[2], known };
}

const markOf = x => { const m = x.match(L2_MARK); return m && (m[1] || m[2]); };
const L2_ABJ = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك'];
const L2_NUM = s => /[٠-٩]/.test(s) ? +s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) : 100 + L2_ABJ.indexOf(s);

/* أنواع الفقرات: h1 عنوان، h2 عنوان مرقّم، li قائمة، ex مثال، ir إعراب كلمة، in تتمة إعراب، inl مثال وإعرابه في سطر،
   v بيت، note ملحوظة، xh عنوان تدريب، x سؤال تدريب، p شرح */
function parseLesson(lesson, spots) {
  const src = lesson.content, out = [];
  let words = null, drill = false, count = 0;
  const ayahOnly = i => {
    const x = src[i].replace(L2_MARK, '');
    return !!(spots && spots[i]) && /^\(.*\)?[.؟!]?$/s.test(x) || /^\([^()]*\)[.؟!]*$/.test(x) && spots && spots[i];
  };
  src.forEach((x, i) => {
    const next = src[i + 1] || '', prev = out[i - 1], mark = markOf(x), body = x.replace(L2_MARK, '');
    const b = { i, x };
    out.push(b);
    if (/^(تدريب|تدريبات|تطبيق)(?=[\s:.]|$)/.test(x)) { b.k = 'xh'; drill = true; count = 0; return; }
    if (drill) {
      const n = mark && /[٠-٩]/.test(mark) ? L2_NUM(mark) : 0;
      // ينتهي التدريب عند عنوان الجزء التالي: «(٢) ...» أو رقم لا يتابع أسئلته
      if (!/^\([٠-٩]\)/.test(x) && !(n && n !== count + 1 && !body.includes('('))) { b.k = 'x'; if (n) count = n; return; }
      drill = false;
    }
    const ir = asIrab(x, words);
    const after = prev && /^(ir|in|ex|inl|v)$/.test(prev.k);
    if (ir && !ir.known && !ir.mark && ir.w.split(' ').length > 2 && L2_TERMS.test(ir.t)) {
      b.k = 'inl'; b.s = ir.w.length; words = wordSet(ir.w); return;
    }
    if (ir && !(ir.mark && !ir.known) && (ir.known || (prev && /^(ir|in|ex|inl|v)$/.test(prev.k)) || L2_TERMS.test(ir.t) && ir.w.split(' ').length <= 3)) { b.k = 'ir'; b.ir = ir; return; }
    if (L2_NOTE.test(x)) { b.k = 'note'; return; }
    if (prev && /^(ir|in)$/.test(prev.k) && L2_FOLLOW.test(x) && L2_TERMS.test(x + ' ')) { b.k = 'in'; return; }
    if (after && !ayahOnly(i) && (isTail(x) || isParse(x) && !mark)) { b.k = 'in'; return; }
    if (/ \.\.\.+ /.test(x) && x.length < 130 && !L2_TERMS.test(x)) { b.k = 'v'; words = wordSet(x); return; }
    const inl = body.match(/^(.{4,70}?[.؟!]\)?) (\S.*)$/s);
    if (inl && !L2_TERMS.test(inl[1] + ' ') && L2_TERMS.test(inl[2] + ' ') && !/[:،]$/.test(x) && x.length < 420 && body[0] !== '(' && !L2_NOTEX.test(body)) {
      b.k = 'inl'; b.s = (x.match(L2_MARK) || [''])[0].length + inl[1].length; words = wordSet(inl[1]); return;
    }
    if (ayahOnly(i)) { b.k = 'ex'; words = wordSet(body); return; }
    if (/^\(.*\)?\.?$/s.test(x) && x.length > 60) { b.k = 'note'; return; }
    const nextWords = wordSet(body);
    const nir = asIrab(next, nextWords);
    if (body.length < 130 && !/[:،]$/.test(x) && !L2_NOTEX.test(body) && !L2_TERMS.test(body + ' ') && (nir && nir.known || body.length < 75 && /[.؟!]$/.test(body) && !mark && (isParse(next) || asIrab(next, null) || /^لك (في|فيها)/.test(next)))) { b.k = 'ex'; words = nextWords; return; }
    if (x[0] === '•') { b.k = 'li'; return; }
    if (mark) {
      const sib = (y, d) => { const m = markOf(y); return m && L2_NUM(m) === L2_NUM(mark) + d; };
      const inList = sib(next, 1) || (sib(src[i - 1] || '', -1));
      if (x.length < 90 && !inList) { b.k = 'h2'; return; }
      b.k = inList ? 'li' : 'h2p'; return;
    }
    if (/^(مبني|مرفوع|منصوب|مجرور|مجزوم) /.test(x) && x.length < 25) { b.k = 'li'; return; }
    if (x.length < 48 && (!L2_GRAM.test(x) || /^(جملة|شبه) /.test(x)) && !/\.\.|عبده|الإسكندرية/.test(x) && (!/[.؟!:،؛)»]$/.test(x)) && !/ - |\+/.test(x) && i !== src.length - 1 && !(prev && /[:،]$/.test(prev.x) && !/^(النوع|القسم)/.test(x))) { b.k = 'h1'; return; }
    if (/^(النوع|القسم|أولا|ثانيا|ثالثا|رابعا)/.test(x) && x.length < 80) { b.k = 'h1'; return; }
    // جملة قصيرة تلي «مثل:» أو مثالا آخر
    if (x.length < 75 && !/[:،؛]$/.test(x) && prev && (/[:]$/.test(prev.x) || prev.k === 'ex' || prev.k === 'inl') && !L2_TERMS.test(x + ' ') && !L2_NOTEX.test(x)) {
      b.k = 'ex'; words = nextWords; return;
    }
    if (/^[^وفل:؛]/.test(x) && /[.؟!]$/.test(x) && !/[:؛]/.test(x) && x.split(' ').length <= 5 && !L2_TERMS.test(x + ' ') && !L2_NOTEX.test(x)) { b.k = 'ex'; words = nextWords; return; }
    b.k = 'p';
  });
  return out;
}

// ===== دور الكلمة وحالتها من عبارة الكتاب نفسها =====
const L2_ROLES = /نائب (?:عن )?(?:ال)?فاعل|مفعول به (?:أول|ثان|ثالث)|مفعول (?:به|مطلق|لأجله|معه|فيه)|مضاف إليه|مبتدأ (?:ثان|أول|مؤخر)|مبتدأ|خبر (?:إن|أن|كان|مقدم|ثان)(?=[\s.،؛]|$)|خبر|اسم (?:إن|كان|لا)(?=[\s.،؛]|$)|اسم (?:موصول|إشارة|استفهام|شرط|مجرور|تفضيل|معطوف|فعل)|فعل (?:ماض|مضارع|أمر)|جار ومجرور|حرف (?:جر|نفي|نصب|جزم|عطف|استفهام|شرط|نداء|توكيد|تحقيق|استثناء|جواب|ناسخ|زائد|استقبال|تنبيه|قسم|مصدري)|ظرف (?:زمان|مكان)|(?:لا )?نافية للجنس|ضمير (?:فصل|متصل|منفصل|مستتر)|ضمير|فاعل|منادى|مستثنى|تمييز|حال|بدل|صفة|نعت|توكيد|معطوف|مضاف|مجرور|ظرف|حرف/;
const L2_CASES = [['raf', /مرفوع|محل رفع/], ['nasb', /منصوب|محل نصب/], ['jarr', /مجرور|محل جر/], ['jazm', /مجزوم|محل جزم/], ['mabni', /مبني|لا محل|^.{0,12}حرف|فعل ماض|فعل أمر/]];
const L2_CASE_NAMES = { raf: 'مرفوع', nasb: 'منصوب', jarr: 'مجرور', jazm: 'مجزوم', mabni: 'مبني أو حرف' };

function roleOf(parse) {
  const m = parse.match(new RegExp('(?:^|[\\s(])(' + L2_ROLES.source + ')(?=[\\s.،؛:)]|$)'));
  return m && m.index < 40 ? m[1] : '';
}
// الحالة المذكورة أولا في إعراب الكلمة نفسها، لا في إعراب جملتها
function caseOf(text) {
  const parse = text.split(/[.؛]|، و| والجملة| و?شبه الجملة/)[0];
  let best = '', at = Infinity;
  L2_CASES.slice(0, 4).forEach(([k, re]) => { const i = parse.search(re); if (i >= 0 && i < at) { at = i; best = k; } });
  return best || (L2_CASES[4][1].test(parse) ? 'mabni' : '');
}

// ===== كتابة النص، وكلمات الآيات فيه قابلة للضغط =====
function putText(node, x, from, to, spots) {
  let at = from;
  (spots || []).forEach(([s, e, key]) => {
    if (s < at || e > to) return;
    if (s > at) node.appendChild(document.createTextNode(x.slice(at, s)));
    const w = elx('span', 'aw', x.slice(s, e));
    w.dataset.k = key;
    w.tabIndex = 0;
    w.setAttribute('role', 'button');
    w.setAttribute('aria-haspopup', 'dialog');
    node.appendChild(w);
    at = e;
  });
  if (at < to) node.appendChild(document.createTextNode(x.slice(at, to)));
  return node;
}

// ===== بطاقة المثال: الجملة كلمة كلمة، تحت كل كلمة دورها، ثم صفوف الإعراب =====
function wordSpans(x, from, to) {
  const out = [], re = /\S+/g;
  re.lastIndex = from;
  for (let m; (m = re.exec(x)) && m.index < to;) out.push({ s: m.index, e: Math.min(m.index + m[0].length, to), w: bareWord(x.slice(m.index, m.index + m[0].length)) });
  return out;
}
const sameWord = (word, head) => word === head || word.length > 3 && /^[وف]/.test(word) && word.slice(1) === head;

function tagWords(spans, rows) {
  let at = 0;
  rows.forEach(ir => {
    const heads = bareWord(ir.w).split(' ').filter(Boolean);
    if (!heads.length) return;
    const find = from => {
      for (let i = from; i + heads.length <= spans.length; i++) if (heads.every((h, j) => sameWord(spans[i + j].w, h))) return i;
      return -1;
    };
    let i = find(at);
    if (i < 0) i = find(0);
    if (i < 0) return;
    const first = spans[i];
    // للكلمة إعرابان في الكتاب: لا يُكتب تحتها دور واحد
    if (first.ir) { first.two = true; return; }
    if (spans.slice(i, i + heads.length).some(t => t.ir || t.part)) return;
    first.ir = ir;
    first.n = heads.length;
    for (let j = 1; j < heads.length; j++) spans[i + j].part = true;
    at = i + heads.length;
  });
}

function sentenceNode(b, from, to, rows, spots) {
  const spans = wordSpans(b.x, from, to);
  tagWords(spans, rows);
  const labelled = spans.filter(t => t.ir && !t.two && roleOf(t.ir.t));
  const p = elx('div', 's2-sent');
  if (labelled.length < 2) { p.classList.add('plain'); return putText(p, b.x, from, to, spots); }
  spans.forEach((t, i) => {
    if (t.part) return;
    const on = labelled.includes(t);
    const tile = elx('span', 's2-w' + (on ? ' c-' + (caseOf(t.ir.t) || 'none') : ''));
    putText(tile.appendChild(elx('span', 's2-wt')), b.x, t.s, spans[i + (t.n || 1) - 1].e, spots);
    if (on) tile.appendChild(elx('small', '', roleOf(t.ir.t)));
    p.appendChild(tile);
    p.appendChild(document.createTextNode(' '));
  });
  return p;
}

function exampleCard(group, spotsOf) {
  const card = elx('div', 's2-ex');
  const lead = group[0], rows = group.filter(b => b.k === 'ir').map(b => b.ir), spots = spotsOf(lead);
  const mark = (lead.x.match(L2_MARK) || [''])[0];
  if (lead.k === 'v') {
    const v = elx('div', 's2-verse');
    let at = 0;
    lead.x.split(/( \.\.\.+ )/).forEach(part => {
      if (/^ \.\.\.+ $/.test(part)) v.appendChild(elx('i', '', part));
      else putText(v.appendChild(elx('span')), lead.x, at, at + part.length, spots);
      at += part.length;
    });
    card.appendChild(v);
  } else if (/^(ex|inl)$/.test(lead.k)) {
    const end = lead.k === 'inl' ? lead.s : lead.x.length;
    if (mark) card.appendChild(elx('span', 's2-num', mark.trim().replace(/ ?[-–]$/, '')));
    card.appendChild(sentenceNode(lead, mark.length, end, rows, spots));
    if (lead.k === 'inl') {
      const skip = lead.x.slice(end).match(/^[\s:]*/)[0].length;
      const c = caseOf(lead.x.slice(end));
      card.appendChild(putText(elx('div', 's2-in' + (c ? ' c-' + c : '')), lead.x, end + skip, lead.x.length, spots));
    }
  }
  const list = elx('div', 's2-rows');
  group.forEach((b, n) => {
    if (!n && b.k !== 'ir' && b.k !== 'in') return;
    if (b.k === 'ir') {
      const { mark, w, t } = b.ir, row = elx('div', 's2-row c-' + (caseOf(t) || 'none'));
      const s = mark.length, ts = b.x.length - t.length;
      const word = elx('b');
      if (mark) word.appendChild(document.createTextNode(mark));
      row.appendChild(putText(word, b.x, s, s + w.length, spotsOf(b)));
      row.appendChild(putText(elx('span'), b.x, ts, b.x.length, spotsOf(b)));
      list.appendChild(row);
    } else {
      list.appendChild(putText(elx('div', 's2-in'), b.x, 0, b.x.length, spotsOf(b)));
    }
  });
  if (list.childElementCount) card.appendChild(list);
  return card;
}

// ===== محتوى خطوة واحدة =====
function renderBlocks(box, blocks, spotsOf) {
  let hue = 0;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], x = b.x, spots = spotsOf(b);
    if (/^(ex|inl|v|ir|in)$/.test(b.k)) {
      const group = [b];
      while (blocks[i + 1] && /^(ir|in)$/.test(blocks[i + 1].k)) group.push(blocks[++i]);
      box.appendChild(exampleCard(group, spotsOf));
      continue;
    }
    if (b.k === 'h1' || b.k === 'xh' || b.k === 'note' && x.length < 20) { box.appendChild(putText(elx('h4', 's2-h1'), x, 0, x.length, spots)); continue; }
    const mark = (x.match(L2_MARK) || [''])[0], num = mark.replace(/ ?[-–]? ?$/, '').replace(/[()]/g, '');
    if (b.k === 'h2' || b.k === 'h2p') {
      const cut = b.k === 'h2' ? x.length : (x.indexOf(':') > 0 && x.indexOf(':') < 60 ? x.indexOf(':') + 1 : 0);
      const h = elx(cut ? 'h5' : 'div', 's2-h2 hue' + (hue++ % 3) + (cut ? '' : ' long'));
      if (num) h.appendChild(elx('span', 's2-num', num));
      putText(h.appendChild(elx('span')), x, mark.length, cut || x.length, spots);
      box.appendChild(h);
      if (cut && cut < x.length) box.appendChild(putText(elx('div', 's2-p'), x, cut + (x[cut] === ' ' ? 1 : 0), x.length, spots));
      continue;
    }
    if (b.k === 'li' || b.k === 'x') {
      const dot = x[0] === '•' ? x.match(/^• ?/)[0] : mark;
      const li = elx('div', b.k === 'x' ? 's2-li s2-x' : 's2-li');
      li.appendChild(elx('span', dot.trim() && dot[0] !== '•' ? 's2-num' : 's2-dot', dot[0] === '•' ? '' : num));
      putText(li.appendChild(elx('span')), x, dot.length, x.length, spots);
      box.appendChild(li);
      continue;
    }
    box.appendChild(putText(elx('div', b.k === 'note' ? 's2-note' : 's2-p'), x, 0, x.length, spots));
  }
}

function caseLegend(box) {
  const used = Object.keys(L2_CASE_NAMES).filter(k => box.querySelector('.c-' + k));
  if (!used.length) return;
  const lg = elx('div', 's2-legend');
  used.forEach(k => lg.appendChild(elx('span', 'c-' + k, L2_CASE_NAMES[k])));
  box.appendChild(lg);
}

// ===== خطوات الدرس =====
const STEP_KEY = 'nahw_l2_steps', VIEW_KEY = 'nahw_l2_view';
function loadSteps() {
  try { return JSON.parse(localStorage.getItem(STEP_KEY)) || {}; } catch { return {}; }
}
function saveStep(id, n) {
  const p = loadSteps();
  p[id] = n;
  localStorage.setItem(STEP_KEY, JSON.stringify(p));
}
const viewIsPages = () => localStorage.getItem(VIEW_KEY) !== 'one';

function lessonSteps(lesson) {
  const parts = STEPS_L2[lesson.id], steps = [];
  if ((CARDS_L2[lesson.id] || {}).map) steps.push({ kind: 'map', title: 'خريطة الدرس' });
  parts.forEach(([from, title, drill], i) => steps.push({ kind: drill ? 'drill' : 'text', title, from, to: parts[i + 1] ? parts[i + 1][0] : lesson.content.length }));
  steps.push({ kind: 'cards', title: 'ثبّتي الدرس' });
  return steps;
}
// سطر التقدم في قائمة الدروس
function stepMeta(lesson) {
  const n = loadSteps()[lesson.id];
  return n ? ` · وصلتِ إلى الخطوة ${n + 1} من ${lessonSteps(lesson).length}` : '';
}

function renderLessonL2(container, lesson) {
  closeAyahWord();
  container.innerHTML = '';
  const steps = lessonSteps(lesson), blocks = parseLesson(lesson, AYAT_L2.spots[lesson.id]);
  const spotsOf = b => (AYAT_L2.spots[lesson.id] || {})[b.i];
  const pages = viewIsPages();
  const root = elx('div', 's2 ' + (pages ? 'pages' : 'one'));
  const header = lessonHeader(lesson);
  root.appendChild(header);

  const build = {
    map: box => renderLessonMap(box, CARDS_L2[lesson.id].map, 'التطبيق النحوي، د. عبده الراجحي'),
    cards: box => {
      renderReviewCards(box, lesson);
      renderLessonCards(box, 2, lesson);
      box.appendChild(elx('div', 'ref-block', `المرجع: التطبيق النحوي — د. عبده الراجحي، ص. ${lesson.pages}`));
      box.appendChild(doneButton(2, lesson));
    },
    text: (box, st) => {
      const own = blocks.slice(st.from, st.to);
      if (own.some(spotsOf)) box.appendChild(elx('div', 's2-hint', st.kind === 'drill' ? 'أعربي أولا، ثم اضغطي على كلمة الآية للتحقق.' : 'اضغطي على أي كلمة من الآية ليظهر إعرابها.'));
      // عنوان الفقرة الأولى هو عنوان الخطوة نفسه: لا يُكرَّر
      if (own[0].k === 'h1' && own[0].x === st.title) own.shift();
      renderBlocks(box, own, spotsOf);
      caseLegend(box);
    },
  };
  const makeStep = (st, i) => {
    const sec = elx('section', 's2-step k-' + st.kind);
    const h = elx('h3', 's2-title');
    h.tabIndex = -1;
    if (st.kind !== 'map') h.appendChild(elx('span', 's2-n', String(i + 1)));
    h.appendChild(elx('span', '', st.title));
    if (st.kind !== 'map' && st.kind !== 'cards') sec.appendChild(h);
    else { h.classList.add('sr'); sec.appendChild(h); }
    (build[st.kind] || build.text)(sec, st);
    return sec;
  };

  // زر التبديل بين العرضين
  const toggle = elx('div', 's2-view');
  toggle.setAttribute('role', 'group');
  toggle.setAttribute('aria-label', 'طريقة عرض الدرس');
  [['pages', 'صفحات'], ['one', 'صفحة واحدة']].forEach(([key, label]) => {
    const b = cardBtn('', label, () => {
      if ((key === 'pages') === pages) return;
      if (!pages) saveStep(lesson.id, visibleStep(secs));
      localStorage.setItem(VIEW_KEY, key);
      renderLessonL2(container, lesson);
      container.querySelector('.s2-view [aria-pressed="true"]').focus({ preventScroll: true });
    });
    b.setAttribute('aria-pressed', String((key === 'pages') === pages));
    toggle.appendChild(b);
  });

  const bar = elx('div', 's2-bar'), row = elx('div', 's2-barrow');
  const now = elx('div', 's2-now');
  const index = elx('ol', 's2-index');
  index.hidden = true;
  const indexBtn = cardBtn('s2-ixbtn', 'فهرس الدرس', () => { index.hidden = !index.hidden; indexBtn.setAttribute('aria-expanded', String(!index.hidden)); });
  indexBtn.setAttribute('aria-expanded', 'false');
  steps.forEach((st, i) => {
    index.appendChild(elx('li')).appendChild(cardBtn('', `${i + 1}. ${st.title}`, () => {
      index.hidden = true;
      indexBtn.setAttribute('aria-expanded', 'false');
      goTo(i);
    }));
  });
  row.append(indexBtn, toggle);
  bar.append(row, index);
  root.appendChild(bar);

  const secs = [];
  let cur = Math.min(loadSteps()[lesson.id] || 0, steps.length - 1);
  let goTo;

  if (!pages) {
    renderReviewJump(root, lesson);
    steps.forEach((st, i) => { secs[i] = makeStep(st, i); root.appendChild(secs[i]); });
    goTo = i => { saveStep(lesson.id, i); secs[i].scrollIntoView({ block: 'start' }); };
    container.appendChild(root);
    requestAnimationFrame(() => (cur ? secs[cur].scrollIntoView({ block: 'start' }) : window.scrollTo(0, 0)));
    return;
  }

  const track = elx('div', 's2-track');
  track.setAttribute('aria-hidden', 'true');
  steps.forEach(() => track.appendChild(elx('i')));
  bar.insertBefore(track, row);
  bar.insertBefore(now, track);
  const stage = elx('div', 's2-stage');
  const nav = elx('nav', 's2-nav');
  nav.setAttribute('aria-label', 'التنقل بين خطوات الدرس');
  const prev = cardBtn('s2-prev', 'السابق', () => goTo(cur - 1));
  const next = cardBtn('s2-next', '', () => goTo(cur + 1));
  nav.append(prev, next);
  root.append(stage, nav);
  container.appendChild(root);

  const show = i => {
    closeAyahWord();
    cur = i;
    if (!secs[i]) { secs[i] = makeStep(steps[i], i); stage.appendChild(secs[i]); }
    secs.forEach((s, n) => { if (s) s.hidden = n !== i; });
    header.hidden = i > 0;
    now.innerHTML = '';
    now.append(elx('b', '', `الخطوة ${i + 1} من ${steps.length}`));
    [...track.children].forEach((d, n) => { d.className = n < i ? 'past' : n === i ? 'on' : ''; });
    [...index.children].forEach((li, n) => { li.className = n === i ? 'on' : ''; if (n === i) li.firstChild.setAttribute('aria-current', 'step'); else li.firstChild.removeAttribute('aria-current'); });
    prev.disabled = i === 0;
    next.hidden = i === steps.length - 1;
    next.innerHTML = '';
    if (steps[i + 1]) next.append(elx('span', '', 'التالي'), elx('small', '', steps[i + 1].title));
    if (steps[i].kind === 'map') requestAnimationFrame(drawMaps);
  };
  goTo = i => {
    show(i);
    saveStep(lesson.id, i);
    window.scrollTo(0, 0);
    secs[i].querySelector('.s2-title').focus({ preventScroll: true });
  };
  show(cur);
  window.scrollTo(0, 0);
}
// الخطوة الظاهرة في عرض الصفحة الواحدة
function visibleStep(secs) {
  let n = 0;
  secs.forEach((s, i) => { if (s.getBoundingClientRect().top < window.innerHeight / 2) n = i; });
  return n;
}

// ===== نافذة إعراب الكلمة =====
let ayahPop = null, ayahWord = null;
function closeAyahWord(refocus) {
  if (!ayahPop) return;
  ayahPop.remove();
  ayahWord.classList.remove('on');
  if (refocus) ayahWord.focus({ preventScroll: true });
  ayahPop = ayahWord = null;
}
const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

function openAyahWord(el) {
  closeAyahWord();
  const key = el.dataset.k, [sura, aya] = key.split(':'), w = AYAT_L2.words[key], T = AYAT_L2.texts;
  ayahWord = el;
  el.classList.add('on');
  const pop = ayahPop = elx('div', 'aw-pop');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'إعراب الكلمة');
  pop.tabIndex = -1;

  const head = elx('div', 'aw-head');
  const name = head.appendChild(elx('div'));
  name.append(elx('div', 'aw-word', w.t), elx('div', 'aw-ref', `سورة ${AYAT_L2.names[sura]}، الآية ${arNum(aya)}`));
  const x = cardBtn('aw-x', '×', () => closeAyahWord(true));
  x.setAttribute('aria-label', 'إغلاق');
  head.appendChild(x);
  pop.appendChild(head);

  const body = elx('div', 'aw-body');
  const part = (label, idx, folded) => {
    if (idx == null) return;
    const box = elx(folded ? 'details' : 'div', 'aw-part');
    box.appendChild(elx(folded ? 'summary' : 'div', 'aw-label', label));
    const t = box.appendChild(elx('div', 'aw-text'));
    T[idx].split(/⟦(\d+)⟧/).forEach((s, i) => t.appendChild(i % 2 ? elx('sup', '', arNum(s)) : document.createTextNode(s)));
    body.appendChild(box);
  };
  part('الإعراب', w.m);
  part('إعراب الجملة', w.j);
  if (w.n) {
    const notes = elx('div', 'aw-notes');
    Object.keys(w.n).forEach(n => notes.appendChild(elx('div', '', `${arNum(n)}. ${w.n[n]}`)));
    body.appendChild(notes);
  }
  part(w.m == null ? 'الإعراب في سياق الجملة، من «إعراب القرآن وبيانه» للدرويش' : 'وفي «إعراب القرآن وبيانه» للدرويش', w.d, w.m != null);
  if (w.x) body.appendChild(elx('div', 'aw-text', 'لم يُذكر إعراب هذه الكلمة منفردة في الكتابين.'));
  if (w.m != null || w.j != null) body.appendChild(elx('div', 'aw-src', 'من «الجدول في إعراب القرآن» لمحمود صافي.'));
  pop.appendChild(body);

  // التنقل بين كلمات الآية نفسها
  const words = [...el.closest('.s2-step').querySelectorAll('.aw')], at = words.indexOf(el);
  const foot = elx('div', 'aw-foot');
  [['الكلمة السابقة', at - 1], ['الكلمة التالية', at + 1]].forEach(([label, i]) => {
    const b = cardBtn('', label, () => { openAyahWord(words[i]); });
    b.disabled = !words[i];
    foot.appendChild(b);
  });
  pop.appendChild(foot);
  document.body.appendChild(pop);
  placeAyahPop();
  pop.focus({ preventScroll: true });
}

// تحت الكلمة إن اتسع المكان، وإلا فوقها
function placeAyahPop() {
  const pop = ayahPop, vw = document.documentElement.clientWidth, gap = 10;
  const topbar = document.querySelector('.topbar').offsetHeight + 12;
  const nav = document.querySelector('.s2-nav'), bottom = window.innerHeight - (nav ? nav.offsetHeight : 0) - 8;
  // قبل القياس: حتى لا تطيل النافذة الصفحة فيتغير التمرير
  pop.style.top = pop.style.left = '0';
  let r = ayahWord.getBoundingClientRect();
  if (r.top < topbar || r.bottom > bottom) {
    window.scrollBy(0, r.top - topbar - (bottom - topbar) / 3);
    r = ayahWord.getBoundingClientRect();
  }
  const below = bottom - r.bottom - gap, above = r.top - topbar - gap;
  pop.style.maxHeight = Math.max(below, above, 180) + 'px';
  const h = pop.offsetHeight, up = h > below && above > below;
  const left = Math.max(8, Math.min(r.left + r.width / 2 - pop.offsetWidth / 2, vw - pop.offsetWidth - 8));
  pop.style.left = left + window.scrollX + 'px';
  pop.style.top = (up ? r.top - gap - h : r.bottom + gap) + window.scrollY + 'px';
  pop.classList.toggle('up', up);
  pop.style.setProperty('--tip', r.left + r.width / 2 - left + 'px');
}

if (typeof document !== 'undefined') {
document.addEventListener('click', e => {
  const w = e.target.closest('.aw');
  if (w) { if (w === ayahWord) closeAyahWord(true); else openAyahWord(w); }
  else if (ayahPop && e.target.isConnected && !ayahPop.contains(e.target)) closeAyahWord();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ayahPop) closeAyahWord(true);
  else if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('aw')) { e.preventDefault(); openAyahWord(e.target); }
});
window.addEventListener('resize', () => { if (ayahPop) placeAyahPop(); });
}
if (typeof module !== 'undefined') module.exports = { parseLesson, L2_MARK, roleOf, caseOf };
