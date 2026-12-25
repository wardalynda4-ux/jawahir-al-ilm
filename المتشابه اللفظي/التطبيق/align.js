// مقارنة الآيات المتشابهة كلمة كلمة: ما اتفق وما اختلف
(function (root) {
  const strip = w => w.replace(/[\u06d6-\u06dc\u06de\u06e9\u0640]/g, "");
  // حروف الكلمة دون تشكيل، مع إثبات الألف الخنجرية
  function letters(w) {
    return strip(w).replace(/([ىو])\u0670/g, "$1").replace(/\u0670/g, "ا").replace(/ٱ/g, "ا").replace(/\u06e7/g, "ي")
      .replace(/[^\u0621-\u064a]/g, "").replace(/[ًٌٍَُِّْ]/g, "");
  }
  // هيكل أعمّ: بلا همزات ولا ألفات (كما في بناء البيانات)
  const skel = w => letters(w).replace(/[اأإآءؤئىي]/g, "").replace(/ة/g, "ه");
  // الحروف مع الحركات، دون علامات التجويد التي يسببها الوصل
  function voiced(w, nextWasl) {
    let v = strip(w).replace(/\u064e\u06e2/g, "\u064b").replace(/\u064f\u06e2/g, "\u064c").replace(/\u0650\u06ed/g, "\u064d").replace(/[\u08f0]/g, "\u064b").replace(/[\u08f1]/g, "\u064c").replace(/[\u08f2]/g, "\u064d")
      .replace(/([ىو])\u0670/g, "$1").replace(/\u0670/g, "ا").replace(/ٱ/g, "ا").replace(/\u06e7/g, "ي")
      .replace(/[^\u0621-\u064a\u064b-\u0651]/g, "");
    v = v.replace(/^(.)([\u064b-\u0650]*)\u0651/, "$1$2").replace(/\u0651([\u064b-\u0650])/g, "$1\u0651");
    return nextWasl ? v.replace(/[\u064e-\u0650]$/, "") : v;
  }
  function same(A, i, B, j) {
    const wa = (A[i + 1] || "").startsWith("ٱ"), wb = (B[j + 1] || "").startsWith("ٱ");
    if (voiced(A[i]) === voiced(B[j])) return true;
    const bare = v => !/[\u064b-\u0650]$/.test(v);
    return (wa && bare(voiced(B[j])) || wb && bare(voiced(A[i]))) && voiced(A[i], wa) === voiced(B[j], wb);
  }
  // الأولوية للعبارة المذكورة في الضابط (h) ثم لأطول اتفاق
  function blocks(a, b, al, ah, bl, bh, out, h) {
    let best = [0, 0, 0, 0], prev = {};
    for (let i = al; i < ah; i++) {
      const cur = {};
      for (let j = bl; j < bh; j++) if (a[i] === b[j]) { const p = prev[j - 1] || [0, 0], c = cur[j] = [p[0] + 1, p[1] + (h(i, j) ? 4 : 1)]; if (c[1] > best[3]) best = [i - c[0] + 1, j - c[0] + 1, c[0], c[1]]; }
      prev = cur;
    }
    if (!best[2]) return;
    blocks(a, b, al, best[0], bl, best[1], out, h); out.push(best); blocks(a, b, best[0] + best[2], ah, best[1] + best[2], bh, out, h);
  }
  const near = (x, y) => { // كلمتان من أصل واحد: لآية / لآيات
    const p = skel(x), q = skel(y); if (!p || !q) return letters(x)[0] === letters(y)[0];
    if (p === q || p.includes(q) || q.includes(p)) return true;
    let c = 0, k = 0; for (const ch of p) { const t = q.indexOf(ch, k); if (t >= 0) { c++; k = t + 1; } }
    return 2 * c / (p.length + q.length) >= .6;
  };
  // تُرجع لكل كلمة: s متفقة، d مختلفة، o خارج موضع التشابه
  function compare(A, B, ha, hb) {
    const a = A.map(letters), b = B.map(letters), ma = A.map(() => "o"), mb = B.map(() => "o"), bl = [];
    blocks(a, b, 0, a.length, 0, b.length, bl, (i, j) => (ha && ha[i]) || (hb && hb[j]));
    if (!bl.length) return { a: ma, b: mb, n: 0 };
    const m = bl.reduce((x, y, i) => y[3] > bl[x][3] ? i : x, 0), keep = new Set([m]), short = Math.max(a.length, b.length) <= 7;
    const ok = (p, q) => q[2] >= 3 || short || (q[0] - p[0] - p[2] <= 5 && q[1] - p[1] - p[2] <= 5);
    let last = m;
    for (let i = m + 1; i < bl.length; i++) if (ok(bl[last], bl[i])) { keep.add(i); last = i; }
    last = m;
    for (let i = m - 1; i >= 0; i--) { const p = bl[i], q = bl[last]; if (p[2] >= 3 || short || (q[0] - p[0] - p[2] <= 5 && q[1] - p[1] - p[2] <= 5)) { keep.add(i); last = i; } }
    const K = bl.filter((_, i) => keep.has(i)), total = K.reduce((n, x) => n + x[2], 0);
    if (total < 2 && !short) return { a: ma, b: mb, n: 0 };
    for (const [i, j, n] of K) for (let t = 0; t < n; t++) { const e = same(A, i + t, B, j + t) ? "s" : "d"; ma[i + t] = e; mb[j + t] = e; }
    const paint = (M, x, y) => { for (let t = x; t < y; t++) M[t] = "d"; };
    for (let k = 1; k < K.length; k++) {
      const p = K[k - 1], q = K[k], a0 = p[0] + p[2], b0 = p[1] + p[2], ga = q[0] - a0, gb = q[1] - b0;
      if (ga <= 6 && gb <= 6 || (!ga && gb <= 9) || (!gb && ga <= 9)) { paint(ma, a0, q[0]); paint(mb, b0, q[1]); }
      else { if (ga && gb && near(A[a0], B[b0])) { ma[a0] = mb[b0] = "d"; } if (ga > 1 && gb > 1 && near(A[q[0] - 1], B[q[1] - 1])) { ma[q[0] - 1] = mb[q[1] - 1] = "d"; } }
    }
    const f = K[0], l = K[K.length - 1], ea = l[0] + l[2], eb = l[1] + l[2];
    if (f[0] <= 3 && f[1] <= 3) { paint(ma, 0, f[0]); paint(mb, 0, f[1]); }
    else if (f[0] && f[1] && near(A[f[0] - 1], B[f[1] - 1])) { ma[f[0] - 1] = mb[f[1] - 1] = "d"; }
    if (a.length - ea <= 3 && b.length - eb <= 3) { paint(ma, ea, a.length); paint(mb, eb, b.length); }
    else if (ea < a.length && eb < b.length && near(A[ea], B[eb])) { ma[ea] = mb[eb] = "d"; }
    return { a: ma, b: mb, n: total };
  }
  // كلمات الآية التي وردت في عبارات الضابط
  function hints(A, q) {
    const sk = A.map(w => skel(w).replace(/ة/g, "ه")), M = A.map(() => false), st = []; let n = 0, all = "";
    for (const w of sk) { st.push(n); n += w.length; all += w; } st.push(n);
    for (const f of q || []) for (let p = all.indexOf(f); p >= 0; p = all.indexOf(f, p + 1)) {
      const x = st.indexOf(p), y = st.lastIndexOf(p + f.length);
      if (x >= 0 && y > x) for (let t = x; t < y; t++) M[t] = true;
    }
    return M;
  }
  root.MutaAlign = { compare, hints };
})(typeof window === "undefined" ? globalThis : window);
