// أيام الصيام — جواهر العلم
// رزنامة هجرية وميلادية. البيانات محلية: data/hijri.js (تقويم أم القرى) و data/siyam.js (الأحاديث والأحكام)
(function () {
  const app = document.getElementById("app"), sheet = document.getElementById("sheet");
  const tabs = document.querySelectorAll(".tabbar button");
  const STORE = "siyam-v1";
  const HM = ["المحرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
  const HS = ["المحرم", "صفر", "ر. الأول", "ر. الآخر", "ج. الأولى", "ج. الآخرة", "رجب", "شعبان", "رمضان", "شوال", "القعدة", "الحجة"]; // للخانات الضيقة
  const GM = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- ما يُحفظ على الجهاز ----------
  // adj: قائمة [رقم الشهر، الفرق] بترتيب ضبطها: 1 = بدأ بعد أم القرى بيوم، -1 = قبلها بيوم
  let st = { mode: "h", adj: [] };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(STORE))); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) {} };

  // ---------- التقويم: كل يوم رقم منذ 1970-01-01، وكل شهر هجري رقم من أول الجدول ----------
  const N = HIJRI.lens.length, BASE = [HIJRI.first];
  for (let i = 0; i < N; i++) BASE.push(BASE[i] + 29 + +HIJRI.lens[i]);
  let S = [];
  function rebuild() {
    S = BASE.slice();
    const fit = (len) => Math.max(29, Math.min(30, len));
    // كل ضبط يبقي طول الشهور المجاورة 29 أو 30 يومًا
    st.adj.forEach(([m, v]) => {
      S[m] = BASE[m] + v;
      for (let k = m + 1; k <= N && S[k] - S[k - 1] !== fit(S[k] - S[k - 1]); k++) S[k] = S[k - 1] + fit(S[k] - S[k - 1]);
      for (let k = m - 1; k >= 0 && S[k + 1] - S[k] !== fit(S[k + 1] - S[k]); k--) S[k] = S[k + 1] - fit(S[k + 1] - S[k]);
    });
  }
  rebuild();
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  const G = n => { const d = new Date(n * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay() }; };
  const inRange = n => n >= S[0] && n < S[N];
  function H(n) {
    let a = 0, b = N - 1;
    while (a < b) { const c = (a + b + 1) >> 1; S[c] <= n ? a = c : b = c - 1; }
    return { i: a, y: HIJRI.y0 + Math.floor(a / 12), m: a % 12 + 1, d: n - S[a] + 1, len: S[a + 1] - S[a] };
  }
  const gText = n => { const g = G(n); return `${g.d} ${GM[g.m]} ${g.y}`; };
  const hText = h => `${h.d} ${HM[h.m - 1]} ${h.y}`;

  // ---------- حكم اليوم ----------
  // k: ban محرّم، farz رمضان، top عرفة وعاشوراء والتسع، bid البيض، week الاثنين والخميس، warn تنبيه، month فضل الشهر
  function info(n) {
    const h = H(n), w = G(n).w, rec = [], warn = [];
    let ban = null, short = "";
    const { m, d } = h;
    if (m === 9) return { h, w, k: "farz", title: "رمضان", short: "", rec: ["صيام رمضان فريضة."], warn: [], ids: [] };
    if (m === 10 && d === 1) ban = ["eid", "عيد الفطر", "العيد"];
    if (m === 12 && d === 10) ban = ["eid", "عيد الأضحى", "العيد"];
    if (m === 12 && d >= 11 && d <= 13) ban = ["tashriq", "أيام التشريق", "تشريق"];
    if (ban) return { h, w, k: "ban", title: ban[1], short: ban[2], rec: [], warn: [ban[0] === "eid" ? "يحرم صوم هذا اليوم." : "يحرم صوم هذا اليوم، إلا لحاج لم يجد الهدي."], ids: [ban[0]] };
    const ids = [], add = (id, text) => { ids.push(id); rec.push(text); };
    let k = "";
    if (m === 12 && d === 9) { add("arafa", "يوم عرفة، لغير الحاج."); k = "top"; short = "عرفة"; }
    else if (m === 12 && d <= 8) { add("tis", "من تسع ذي الحجة."); k = "top"; short = "التسع"; }
    if (m === 1 && d >= 9 && d <= 11) { add("ashura", ["تاسوعاء، يُصام مع عاشوراء.", "يوم عاشوراء.", "الحادي عشر من المحرم، يُصام مع عاشوراء لمن شاءت."][d - 9]); k = "top"; short = ["تاسوعاء", "عاشوراء", ""][d - 9]; }
    if (d >= 13 && d <= 15) { add("bid", `من الأيام البيض (${d}).`); k = k || "bid"; short = short || "البيض"; }
    if (w === 1 || w === 4) { add("monthu", `يوم ${WD[w]}.`); k = k || "week"; }
    if (m === 10) add("shawwal", "يصلح لصيام الست من شوال.");
    if (m === 1) add("muharram", "من شهر المحرم، أفضل الصيام بعد رمضان.");
    if (m === 8 && d <= h.len - 2) add("shaban", d <= 15 ? "من شهر شعبان، وكان النبي ﷺ يكثر الصيام فيه." : "من شهر شعبان، لمن صامت من أوله أو كانت لها عادة.");
    if (m === 8 && d === 30) { ids.push("shakk"); warn.push("يوم الشك: لا يُصام احتياطًا لرمضان. ومن وافق عادتها فلا حرج."); k = "warn"; short = "الشك"; }
    else if (m === 8 && d > h.len - 2) { ids.push("endshaban"); warn.push("قبل رمضان بيوم أو يومين: لا يُصام إلا لمن وافق عادتها."); k = "warn"; }
    if (w === 5) { ids.push("friday"); warn.push(m === 12 && d === 9 ? "وافق عرفة يوم الجمعة، ولا حرج في صومه لأنه يُصام لعرفة." : "لا تُفرد الجمعة بالصيام: صومي معها الخميس أو السبت."); }
    if (w === 6) { ids.push("saturday"); warn.push("في إفراد السبت خلاف، والأحوط أن يُضمّ إليه الجمعة أو الأحد."); }
    if (!k && (m === 1 || m === 8 || m === 10)) k = "month";
    return { h, w, k, short, rec, warn, ids, title: k === "warn" ? "تنبيه" : k === "" ? "يوم عادي" : "صيامه مستحب" };
  }
  const MONTH_NOTE = {
    1: ["muharram", "المحرم أفضل الصيام بعد رمضان، وفيه عاشوراء."],
    7: ["rajab", "لا يُخصّ رجب كله بالصيام. والاثنين والخميس والبيض فيه كغيره."],
    8: ["shaban", "كان النبي ﷺ يكثر الصيام في شعبان."],
    9: ["", "شهر الفريضة، تقبّل الله منكِ."],
    10: ["shawwal", "ستة أيام من شوال، في أي أيامه بعد العيد."],
    12: ["tis", "التسع الأولى مستحبة، ثم العيد وأيام التشريق لا تُصام."]
  };

  // ---------- الرزنامة ----------
  let pos = null; // رقم الشهر الهجري، أو سنة×12+شهر للميلادي
  const home = () => { const t = today(); pos = st.mode === "h" ? H(t).i : G(t).y * 12 + G(t).m; };
  const span = () => st.mode === "h" ? [S[pos], S[pos + 1] - 1]
    : [Date.UTC(Math.floor(pos / 12), pos % 12, 1) / 864e5, Date.UTC(Math.floor(pos / 12), pos % 12 + 1, 0) / 864e5];
  const canGo = p => { const old = pos; pos = p; const ok = st.mode === "h" ? p >= 0 && p < N : inRange(span()[0]) && inRange(span()[1]); pos = old; return ok; };

  function hero() {
    const t = today(), i = info(t), j = info(t + 1);
    const line = (x) => x.k === "farz" ? "صيام رمضان" : x.k === "ban" ? `${x.title}، لا يُصام`
      : ["top", "bid", "week"].includes(x.k) ? x.rec.filter(r => !/شوال|شهر المحرم|شهر شعبان/.test(r)).map(r => r.replace(/\.$/, "")).join(" · ")
      : x.k === "warn" ? x.warn[0] : x.k === "month" ? `من أيام ${HM[x.h.m - 1]}` : "ليس من الأيام المخصوصة";
    return `<section class="card hero"><div class="label">اليوم · ${WD[i.w]}</div><h2>${hText(i.h)} هـ</h2><div class="meta">${gText(t)} م</div>
      <div class="two"><button data-day="${t}" class="k-${i.k}"><small>اليوم</small>${esc(line(i))}</button><button data-day="${t + 1}" class="k-${j.k}"><small>غدًا ${WD[j.w]}</small>${esc(line(j))}</button></div></section>`;
  }
  function grid() {
    const [a, b] = span(), t = today(), hMode = st.mode === "h";
    let cells = "";
    for (let i = 0; i < G(a).w; i++) cells += "<span></span>";
    for (let n = a; n <= b; n++) {
      const x = info(n), g = G(n);
      const big = hMode ? x.h.d : g.d;
      const small = hMode ? (g.d === 1 || n === a ? `${g.d} ${GM[g.m]}` : g.d) : (x.h.d === 1 ? `1 ${HS[x.h.m - 1]}` : x.h.d);
      cells += `<button class="day k-${x.k}${n === t ? " now" : ""}" data-day="${n}" aria-label="${WD[g.w]} ${hText(x.h)}، ${gText(n)}. ${esc(x.title)}${x.short ? "، " + x.short : ""}"${n === t ? ' aria-current="date"' : ""}><b>${big}</b><i>${small}</i><em>${x.short}</em></button>`;
    }
    const ha = H(a), hb = H(b), ga = G(a), gb = G(b);
    const gs = ga.m === gb.m ? `${GM[ga.m]} ${ga.y}` : `${GM[ga.m]}${ga.y !== gb.y ? " " + ga.y : ""} – ${GM[gb.m]} ${gb.y}`;
    const hs = ha.i === hb.i ? `${HM[ha.m - 1]} ${ha.y}` : `${HM[ha.m - 1]}${ha.y !== hb.y ? " " + ha.y : ""} – ${HM[hb.m - 1]} ${hb.y}`;
    const v = hMode ? S[pos] - BASE[pos] : 0, note = MONTH_NOTE[hMode ? ha.m : hb.m];
    return `<section class="card cal">
      <div class="calhead"><button class="icon-btn" data-go="-1" aria-label="الشهر السابق"${canGo(pos - 1) ? "" : " disabled"}>&#8594;</button>
        <div><h2>${hMode ? hs + " هـ" : gs + " م"}</h2><p>${hMode ? gs + " م" : hs + " هـ"}</p></div>
        <button class="icon-btn" data-go="1" aria-label="الشهر التالي"${canGo(pos + 1) ? "" : " disabled"}>&#8592;</button></div>
      <div class="week">${WD.map(d => `<span>${d.replace("ال", "")}</span>`).join("")}</div>
      <div class="days">${cells}</div>
      ${t >= a && t <= b ? "" : `<div class="center"><button class="link" data-home>العودة إلى اليوم</button></div>`}
      ${note ? `<p class="mnote">${note[1]}${note[0] ? ` <button class="more" data-topic="${note[0]}">التفصيل</button>` : ""}</p>` : ""}
      <ul class="legend"><li class="k-top">عرفة والتسع وعاشوراء</li><li class="k-bid">الأيام البيض</li><li class="k-week">الاثنين والخميس</li><li class="k-month">المحرم وشعبان وشوال</li><li class="k-farz">رمضان</li><li class="k-ban">لا يُصام</li><li class="k-warn">تنبيه</li></ul>
      ${hMode ? `<div class="adj"><strong>متى بدأ ${HM[ha.m - 1]} في بلدك؟</strong><div class="chips" role="group">
        ${[[-1, "قبله بيوم"], [0, "مثل أم القرى"], [1, "بعده بيوم"]].map(([d, s]) => `<button data-adj="${d}" aria-pressed="${v === d}">${s}<small>${short(BASE[pos] + d)}</small></button>`).join("")}</div>
        <p class="note">التواريخ بتقويم أم القرى، وقد يختلف إعلان بلدك بيوم. اختاري اليوم الذي أُعلن فيه أول الشهر، ويُحفظ على جهازك.</p></div>` : `<p class="note">لضبط بداية الشهر في بلدك اختاري «بالشهر الهجري».</p>`}
    </section>`;
  }
  const short = n => { const g = G(n); return `${WD[g.w]} ${g.d} ${GM[g.m]}`; };

  function coming() {
    const t = today(), out = [], h = H(t);
    for (let i = h.i; i <= Math.min(h.i + 13, N - 1); i++) {
      const m = i % 12 + 1, s = S[i], put = (a, b, name, id, k) => { if (s + b - 1 >= t) out.push([s + a - 1, s + b - 1, name, id, k]); };
      if (m === 9) put(1, 1, "أول رمضان", "", "farz");
      else if (m !== 12) put(13, 15, `الأيام البيض من ${HM[m - 1]}`, "bid", "bid");
      else put(14, 15, "الأيام البيض من ذي الحجة (14 و15)", "bid", "bid");
      if (m === 1) put(9, 11, "تاسوعاء وعاشوراء والحادي عشر", "ashura", "top");
      if (m === 10) { put(1, 1, "عيد الفطر، لا يُصام", "eid", "ban"); put(2, S[i + 1] - s, "ستة أيام من شوال", "shawwal", "month"); }
      if (m === 12) { put(1, 8, "ثمانية أيام قبل عرفة", "tis", "top"); put(9, 9, "يوم عرفة", "arafa", "top"); put(10, 13, "عيد الأضحى وأيام التشريق، لا تُصام", "tashriq", "ban"); }
    }
    out.sort((x, y) => x[0] - y[0]);
    const bids = out.filter(x => x[3] === "bid").slice(0, 2), rest = out.filter(x => x[3] !== "bid").slice(0, 8);
    const list = bids.concat(rest).sort((x, y) => x[0] - y[0]);
    const away = a => a <= t ? "الآن" : a === t + 1 ? "غدًا" : a === t + 2 ? "بعد يومين" : a - t <= 10 ? `بعد ${a - t} أيام` : `بعد ${a - t} يومًا`;
    return `<section class="card"><strong>القادم</strong><p class="note">تواريخ الشهور القادمة متوقعة، وتثبت برؤية الهلال في بلدك.</p>
      ${list.map(([a, b, name, , k]) => `<button class="next k-${k}" data-month="${a}"><span><b>${name}</b><small>${a === b ? `${WD[G(a).w]} ${gText(a)}` : `من ${short(a)} إلى ${short(b)}`}</small></span><em>${away(a)}</em></button>`).join("")}</section>`;
  }
  function viewCal() {
    setTab("cal"); if (pos === null) home();
    if (!inRange(today())) { app.innerHTML = `<p class="empty">تاريخ جهازك خارج مدى الرزنامة (${HIJRI.y0}–${HIJRI.y0 + N / 12 - 1} هـ). تحققي من تاريخ الجهاز.</p>`; return; }
    app.innerHTML = `${hero()}<div class="chips" role="group" aria-label="نوع الرزنامة"><button data-mode="h" aria-pressed="${st.mode === "h"}">بالشهر الهجري</button><button data-mode="g" aria-pressed="${st.mode === "g"}">بالشهر الميلادي</button></div>${grid()}${coming()}`;
  }

  // ---------- الأيام والأحكام ----------
  const GR = { "صحيح": "sahih", "حسن": "hasan", "مختلف فيه": "khilaf" };
  const topic = x => `<article class="card topic" id="t-${x.id}"><header><h2>${x.n}</h2>${x.k ? `<span class="kind ${x.k === "محرّم" ? "haram" : "khilaf"}">${x.k}</span>` : ""}</header>
      <p class="when">${x.when}</p>
      ${x.h.map(q => `<blockquote><p class="matn">«${esc(q.t)}»</p><footer>${esc(q.by)}. ${esc(q.s)}. <span class="kind ${GR[q.g]}">${q.g}</span> <span class="pg">ص ${q.p}</span></footer></blockquote>`).join("")}
      ${x.notes.length ? `<ul class="notes">${x.notes.map(([t, p]) => `<li>${esc(t)} <span class="pg">ص ${p}</span></li>`).join("")}</ul>` : ""}</article>`;
  function viewDays() {
    setTab("days");
    app.innerHTML = `<section class="card hero"><h2>الأيام المستحبة</h2><div class="meta">${DAYS.length} أنواع من صيام التطوع بأحاديثها</div></section>${DAYS.map(topic).join("")}`;
  }
  function viewRules() {
    setTab("rules");
    app.innerHTML = `<section class="card hero"><h2>ما لا يُصام والأحكام</h2><div class="meta">المحرّم والمكروه، ثم أسئلة تهمّ الصائمة</div></section>${BANS.map(topic).join("")}
      <h2 class="surah-h">أسئلة تهمّ الصائمة</h2>
      ${RULES.map(([q, a, p]) => `<section class="card"><strong>${q}</strong><p>${esc(a)} <span class="pg">ص ${p}</span></p></section>`).join("")}
      <section class="card"><strong>عن هذا القسم</strong>
        <p>الأحاديث بنصها ودرجاتها من كتاب «الصيام في الإسلام في ضوء الكتاب والسنة» لسعيد بن وهف القحطاني، مؤلف «حصن المسلم». والأحكام ملخصة منه، ورقم الصفحة بجانب كل واحد.</p>
        <p>الرزنامة بتقويم أم القرى حتى سنة ${HIJRI.y0 + N / 12 - 1} هـ، وتعمل دون إنترنت. بداية الشهر تثبت بإعلان بلدك.</p></section>`;
  }

  // ---------- نافذة اليوم ----------
  function openDay(n) {
    if (!inRange(n)) return;
    const x = info(n), all = DAYS.concat(BANS);
    const seen = x.ids.map(id => all.find(d => d.id === id)).filter(Boolean);
    sheet.innerHTML = `<div class="sheet-head"><h2>${WD[x.w]} ${hText(x.h)} هـ</h2><button class="icon-btn" data-close aria-label="إغلاق">&#10005;</button></div>
      <div class="sheet-body"><p class="gdate">${gText(n)} م</p><p class="verdict k-${x.k}">${x.title}</p>
      ${x.rec.length ? `<ul class="notes">${x.rec.map(r => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}
      ${x.warn.map(w => `<p class="warn">${esc(w)}</p>`).join("")}
      ${!x.k && !x.warn.length ? "<p>ليس من الأيام المخصوصة، ويصلح لصيام ثلاثة أيام من الشهر.</p>" : ""}
      <div class="topics">${seen.map(d => `<button class="link" data-topic="${d.id}">${d.n}</button>`).join("")}</div></div>`;
    sheet.showModal();
  }
  function openTopic(id) {
    if (sheet.open) sheet.close();
    DAYS.some(d => d.id === id) ? viewDays() : viewRules();
    document.getElementById("t-" + id).scrollIntoView({ block: "start" });
  }
  function setTab(v) { tabs.forEach(t => t.classList.toggle("active", t.dataset.view === v)); view = v; }
  let view = "cal";
  const show = v => { ({ cal: viewCal, days: viewDays, rules: viewRules })[v](); window.scrollTo(0, 0); };

  // ---------- الأحداث ----------
  document.addEventListener("click", e => {
    const at = s => e.target.closest(s);
    let b;
    if (e.target === sheet || at("[data-close]")) sheet.close();
    else if ((b = at("[data-topic]"))) openTopic(b.dataset.topic);
    else if ((b = at("[data-day]"))) openDay(+b.dataset.day);
    else if ((b = at("[data-go]"))) { const p = pos + +b.dataset.go; if (canGo(p)) { pos = p; viewCal(); const again = document.querySelector(`[data-go="${b.dataset.go}"]`); if (again) again.focus({ preventScroll: true }); } }
    else if (at("[data-home]")) { home(); viewCal(); }
    else if ((b = at("[data-mode]"))) { st.mode = b.dataset.mode; save(); home(); viewCal(); }
    else if ((b = at("[data-month]"))) {
      const n = +b.dataset.month; pos = st.mode === "h" ? H(n).i : G(n).y * 12 + G(n).m;
      viewCal(); document.querySelector(".cal").scrollIntoView({ block: "start" });
    } else if ((b = at("[data-adj]"))) {
      const v = +b.dataset.adj; st.adj = st.adj.filter(a => a[0] !== pos);
      rebuild(); if (S[pos] - BASE[pos] !== v) st.adj.push([pos, v]);
      save(); rebuild(); viewCal();
      const again = document.querySelector(`[data-adj="${v}"]`); if (again) again.focus({ preventScroll: true });
    }
  });
  tabs.forEach(t => t.addEventListener("click", () => { if (t.dataset.view === "cal") pos = null; show(t.dataset.view); }));
  // عند العودة إلى التطبيق في يوم جديد تتحدث الرزنامة
  let shown = today();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && today() !== shown) { shown = today(); if (view === "cal") { pos = null; viewCal(); } } });

  const h = location.hash.slice(1);
  show(["cal", "days", "rules"].includes(h) ? h : "cal");
  window.SIYAM = { info, H, S: () => S };
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
