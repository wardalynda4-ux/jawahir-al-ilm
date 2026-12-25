// عرض الروابط والمشاركات من data.js
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const web = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
const kind = u => { const h = new URL(u).hostname.replace(/^www\./, ''); return /(^|\.)(t\.me|telegram\.(me|org))$/.test(h) ? 'تيليغرام' : /(^|\.)whatsapp\.com$|^wa\.me$/.test(h) ? 'واتساب' : /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? 'يوتيوب' : /(^|\.)(drive|docs)\.google\.com$/.test(h) ? 'Drive' : 'رابط'; };
const shareHref = s => s.url ? web(s.url) : s.file ? 'ملفات/' + encodeURIComponent(s.file) : '';
function row(href, title, sub, k) {
  const a = mk('a', 'row'), d = mk('div'); a.href = href; a.target = '_blank'; a.rel = 'noopener';
  d.append(mk('b', '', title)); if (sub) d.append(mk('small', '', sub));
  a.append(d, mk('span', 'kind', k)); return a;
}
// نماذج تظهر ما دامت القائمة فارغة فقط، ولا تُفتح. تختفي وحدها عند إضافة أول عنصر من صفحة الإدارة.
function sample([title, sub, k]) {
  const r = mk('div', 'row sample'), d = mk('div');
  d.append(mk('b', '', title), mk('small', '', sub)); r.append(d, mk('span', 'kind', k)); return r;
}
function groups(box, list, key, draw, empty, samples = []) {
  if (!list.length) { box.append(mk('p', 'empty', empty)); samples.forEach(s => box.append(sample(s))); return; }
  const names = [...new Set(list.map(x => x[key] || ''))];
  names.forEach(n => { if (n || names.length > 1) box.append(mk('h2', '', n || 'عام')); list.filter(x => (x[key] || '') === n).forEach(x => box.append(draw(x))); });
}
