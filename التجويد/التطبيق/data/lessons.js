"use strict";

const SETTINGS = {
  startDate: null,
  lessonsPerDay: 1,
  reference: "المصحف المبين لأحكام التجويد",
  theoryReference: "المقدمة الجزرية (لابن الجزري)"
};

// ─────────────────────────────────────────────────────────────────────────────
// توثيق المصادر (أضيف 2026-12-13) — لم يُغيَّر أي محتوى تجويدي في هذا الملف.
// كل ورد يحمل الحقل source الذي يشير إلى أحد المفاتيح في SOURCE_STATUS أدناه.
//   book_detailed : مستخرج من صفحات «المصحف المبين» مع أمثلة الكلمات (الورد 1).
//   book_summary  : مستخرج من «المصحف المبين» (tajweed_part01.pdf) كملخص أحكام
//                   فقط، دون أمثلة كلمات مفصّلة (الأوراد 2–26).
//   pending       : ⚠ ليس من الكتاب. قائمة أحكام عامة مؤقتة ملئت آلياً، وبعض
//                   ملاحظاتها لا تطابق السورة (الأوراد 27–155). يجب استخراجها
//                   من صفحات المصحف المبين (tajweed_part02 … part07) قبل اعتمادها.
// انظري «سجل المصادر للمشرفة.md» في مجلد التطبيق.
// ─────────────────────────────────────────────────────────────────────────────

const SOURCES = {
  mubin: {
    title: "المصحف المبين لأحكام التجويد",
    part: "التطبيقي (أحكام كل ورد)",
    file: "المصحف المبين (PDF مصوَّر) — مقسَّم إلى tajweed_part01.pdf … tajweed_part07.pdf في مجلد التجويد"
  },
  library: {
    title: "مكتبة التجويد (النظري): غاية المريد (عطية قابل نصر) · إضاءات في المخارج والصفات (هدى العمروسي) · هدي المجيد في أحكام التجويد",
    part: "النظري — تبويب «المكتبة»",
    file: "data/library/JW-TJW-001.js, JW-TJW-002.js, JW-TJW-003.js — من حزم *-Unified-Reviewed.zip (غير معتمدة للنشر بعد)"
  },
  jazariyya: {
    title: "المقدمة الجزرية — الإمام محمد بن الجزري (ت 833هـ)",
    part: "النظري",
    file: "لا يوجد ملف مصدر بعد — النص بحاجة إلى مقابلة بنسخة محققة"
  }
};

const SOURCE_STATUS = {
  intro:         { label: "مقدمة", verified: true,  text: "" },
  book_detailed: { label: "من الكتاب", verified: true,  text: "المصدر: المصحف المبين لأحكام التجويد" },
  book_summary:  { label: "من الكتاب (ملخص)", verified: true,  text: "المصدر: المصحف المبين لأحكام التجويد — ملخص الأحكام، وأمثلة الكلمات لم تُضَف بعد" },
  pending:       { label: "بانتظار الاستخراج من الكتاب", verified: false, text: "⚠ هذا الورد لم يُستخرج بعد من المصحف المبين. المعروض قائمة أحكام عامة مؤقتة وليست من الكتاب، فلا تُعتمد حتى تراجعها المشرفة." }
};

const TAJWEED_RULES = [
  { id: "izhar", name: "الإظهار الحلقي", color: "#546e7a" },
  { id: "idgham_ghunna", name: "الإدغام بغنة", color: "#2e7d32" },
  { id: "idgham_bila", name: "الإدغام بغير غنة", color: "#388e3c" },
  { id: "iqlab", name: "الإقلاب", color: "#c2185b" },
  { id: "ikhfaa", name: "الإخفاء الحقيقي", color: "#f57c00" },
  { id: "ikhfaa_shafawi", name: "الإخفاء الشفوي (م + ب)", color: "#ef6c00" },
  { id: "idgham_shafawi", name: "الإدغام الشفوي (م + م)", color: "#43a047" },
  { id: "ghunna", name: "الغنة (ن/م مشددة)", color: "#1b5e20" },
  { id: "madd_tabii", name: "المد الطبيعي (2 حركة)", color: "#1565c0" },
  { id: "madd_wajib", name: "المد الواجب المتصل (4-5)", color: "#b71c1c" },
  { id: "madd_jaiz", name: "المد الجائز المنفصل (4-5)", color: "#e53935" },
  { id: "madd_lazim", name: "المد اللازم (6)", color: "#6a1a6a" },
  { id: "madd_leen", name: "مد اللين", color: "#1976d2" },
  { id: "madd_arid", name: "المد العارض للسكون", color: "#5c8dc4" },
  { id: "madd_badal", name: "مد البدل", color: "#7b8fa1" },
  { id: "qalqala", name: "القلقلة", color: "#f9a825" },
  { id: "ra_tafkheem", name: "الراء المفخمة", color: "#5d4037" },
  { id: "ra_tarqeeq", name: "الراء المرققة", color: "#8d6e63" },
  { id: "tafkheem", name: "حروف الاستعلاء المفخمة", color: "#512da8" },
];

const LESSONS = [
  {
    wird: 0,
    source: "intro",
    title: "مقدمة في علم التجويد",
    surah: "مقدمة",
    fromAyah: null,
    toAyah: null,
    rules: [],
    notes: ""
  },
  {
    wird: 1,
    source: "book_detailed",
    title: "سورة الفاتحة",
    surah: "الفاتحة",
    fromAyah: 1,
    toAyah: 7,
    rules: ["madd_tabii", "madd_arid", "madd_lazim", "ra_tafkheem", "ra_tarqeeq", "tafkheem", "izhar"],
    notes: "مد لازم كلمي مثقل في «الضالين» — تفخيم الصاد في «الصراط» — إظهار حلقي في «أنعمت» — ترقيق الراء في «غير»",
    details: [
      {
        "rule": "izhar",
        "examples": [
          "أَنْعَمْتَ"
        ],
        "howTo": "أظهري النون بوضوح ولا تُدغميها",
        "why": "نون ساكنة قبل حرف حلقي «عَ» — حروف الحلق: ء ه ع ح غ خ"
      },
      {
        "rule": "madd_lazim",
        "examples": [
          "الضَّالِّينَ"
        ],
        "howTo": "مُدِّي الألف 6 حركات — أطول مدٍّ في القرآن",
        "why": "حرف المد «ا» يتبعه سكون أصلي (أوّل اللام المشددة)"
      },
      {
        "rule": "madd_arid",
        "examples": [
          "الرَّحِيمِ",
          "الْعَالَمِينَ",
          "الدِّينِ",
          "نَسْتَعِينُ"
        ],
        "howTo": "عند الوقف: مُدِّي 2 أو 4 أو 6 حركات — الأكثر أفضل",
        "why": "حرف مد في آخر الكلمة والسكون عارض عند الوقف فقط"
      },
      {
        "rule": "madd_tabii",
        "examples": [
          "الرَّحِيمِ",
          "الدِّينِ",
          "الْعَالَمِينَ",
          "نَسْتَعِينُ",
          "الْمُسْتَقِيمَ"
        ],
        "howTo": "مُدِّي حرف المد 2 حركات (بدون زيادة)",
        "why": "حرف مد (ا / و / ي) ليس بعده همزة ولا سكون"
      },
      {
        "rule": "ra_tafkheem",
        "examples": [
          "الرَّحْمَنِ",
          "الرَّحِيمِ",
          "الصِّرَاطَ"
        ],
        "howTo": "الراء ثقيلة — اجعلي صوتها من عمق الفم",
        "why": "الراء مفتوحة أو مضمومة أو ساكنة بعد فتح"
      },
      {
        "rule": "ra_tarqeeq",
        "examples": [
          "غَيْرِ"
        ],
        "howTo": "الراء خفيفة — أرسلي صوتها من طرف اللسان",
        "why": "الراء مكسورة"
      },
      {
        "rule": "tafkheem",
        "examples": [
          "الصِّرَاطَ",
          "الْمَغْضُوبِ",
          "الضَّالِّينَ"
        ],
        "howTo": "الحرف ثقيل — ضمِّي فمكِ قليلاً عند نطقه",
        "why": "من حروف الاستعلاء السبعة: خُصَّ ضَغطٍ قِظ"
      }
    ]
  },
  {
    wird: 2,
    source: "book_summary",
    title: "البقرة (الآيات 1–7)",
    surah: "البقرة",
    fromAyah: 1,
    toAyah: 7,
    rules: ["madd_lazim", "madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "qalqala", "tafkheem"],
    notes: "«الم» = مد لازم حرفي مثقل (لام) ومخفف (ميم) — أحكام النون الساكنة والتنوين الأربعة — المد المتصل والمنفصل والبدل"
  },
  {
    wird: 3,
    source: "book_summary",
    title: "البقرة (الآيات 8–20)",
    surah: "البقرة",
    fromAyah: 8,
    toAyah: 20,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar"],
    notes: "إقلاب في «من بعد» وغيرها — قلقلة صغرى وكبرى — أحكام الميم الساكنة — المدود المتصل والمنفصل"
  },
  {
    wird: 4,
    source: "book_summary",
    title: "البقرة (الآيات 21–29)",
    surah: "البقرة",
    fromAyah: 21,
    toAyah: 29,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem"],
    notes: "تكثر مد الصلة الصغرى والكبرى — إقلاب وإخفاء وإدغام بغنة وبغير غنة — قلقلة صغرى وكبرى"
  },
  {
    wird: 5,
    source: "book_summary",
    title: "البقرة (الآيات 30–44)",
    surah: "البقرة",
    fromAyah: 30,
    toAyah: 44,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "قصة الملائكة وآدم — تفخيم وترقيق الراء في مواضع متعددة — مد لازم كلمي في بعض المواضع"
  },
  {
    wird: 6,
    source: "book_summary",
    title: "البقرة (الآيات 45–61)",
    surah: "البقرة",
    fromAyah: 45,
    toAyah: 61,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem"],
    notes: "قصة بني إسرائيل مع موسى — إقلاب في مواضع — قلقلة كبرى في الوقف — الراء المفخمة"
  },
  {
    wird: 7,
    source: "book_summary",
    title: "البقرة (الآيات 62–82)",
    surah: "البقرة",
    fromAyah: 62,
    toAyah: 82,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "التوراة والإنجيل وقصة بني إسرائيل — قلقلة كبرى وصغرى — تفخيم وترقيق الراء"
  },
  {
    wird: 8,
    source: "book_summary",
    title: "البقرة (الآيات 83–105)",
    surah: "البقرة",
    fromAyah: 83,
    toAyah: 105,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "الوصايا والمواثيق وذكر موسى وعيسى — قلقلة كبرى — إقلاب في مواضع — تفخيم وترقيق الراء"
  },
  {
    wird: 9,
    source: "book_summary",
    title: "البقرة (الآيات 106–127)",
    surah: "البقرة",
    fromAyah: 106,
    toAyah: 127,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "آيات النسخ والسحر وقصة سليمان — مد لازم كلمي في مواضع — قلقلة كبرى وصغرى"
  },
  {
    wird: 10,
    source: "book_summary",
    title: "البقرة (الآيات 128–148)",
    surah: "البقرة",
    fromAyah: 128,
    toAyah: 148,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "تحويل القبلة ودعاء إبراهيم — قلقلة كبرى — إدغام بغنة وبغير غنة — تفخيم وترقيق الراء"
  },
  {
    wird: 11,
    source: "book_summary",
    title: "البقرة (الآيات 149–176)",
    surah: "البقرة",
    fromAyah: 149,
    toAyah: 176,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "آيات الصبر والشهداء والشعائر — قلقلة كبرى وصغرى — إقلاب في مواضع — الراء المفخمة والمرققة"
  },
  {
    wird: 12,
    source: "book_summary",
    title: "البقرة (الآيات 177–203)",
    surah: "البقرة",
    fromAyah: 177,
    toAyah: 203,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل في «الصفا» و«المروة» — إقلاب في مواضع عدة — قلقلة كبرى في الوقف"
  },
  {
    wird: 13,
    source: "book_summary",
    title: "البقرة (الآيات 204–232)",
    surah: "البقرة",
    fromAyah: 204,
    toAyah: 232,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل في «السِّلْم» (208) — إقلاب في «أنبياء» و«من بعد» — مد واجب متصل في مواضع"
  },
  {
    wird: 14,
    source: "book_summary",
    title: "البقرة (الآيات 233–260)",
    surah: "البقرة",
    fromAyah: 233,
    toAyah: 260,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم في «الآن» (233) وآية الكرسي (255) — إقلاب في «من بعد» — قلقلة كبرى في الوقف على حروف القلقلة"
  },
  {
    wird: 15,
    source: "book_summary",
    title: "البقرة (الآيات 261–286)",
    surah: "البقرة",
    fromAyah: 261,
    toAyah: 286,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب في «أن بشير» وغيره — قلقلة كبرى في الوقف — مد واجب متصل في مواضع"
  },
  {
    wird: 16,
    source: "book_summary",
    title: "آل عمران (الآيات 1–32)",
    surah: "آل عمران",
    fromAyah: 1,
    toAyah: 32,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم حرفي مثقل في «الم» — مد لازم حرفي مخفف (لام وميم) — إقلاب — قلقلة كبرى — تفخيم لفظ الجلالة"
  },
  {
    wird: 17,
    source: "book_summary",
    title: "آل عمران (الآيات 33–80)",
    surah: "آل عمران",
    fromAyah: 33,
    toAyah: 80,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — مد واجب متصل في مواضع — قلقلة كبرى — ترقيق الراء في مواضع"
  },
  {
    wird: 18,
    source: "book_summary",
    title: "آل عمران (الآيات 81–110)",
    surah: "آل عمران",
    fromAyah: 81,
    toAyah: 110,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل في «الصَّالُون» (90) — إقلاب — قلقلة كبرى — مد واجب متصل — غنة في النون والميم المشددتين"
  },
  {
    wird: 19,
    source: "book_summary",
    title: "آل عمران (الآيات 111–141)",
    surah: "آل عمران",
    fromAyah: 111,
    toAyah: 141,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — غنة في مواضع — مد واجب متصل — ترقيق الراء"
  },
  {
    wird: 20,
    source: "book_summary",
    title: "آل عمران (الآيات 142–175)",
    surah: "آل عمران",
    fromAyah: 142,
    toAyah: 175,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل — غنة في النون والميم المشددتين"
  },
  {
    wird: 21,
    source: "book_summary",
    title: "آل عمران (الآيات 176–200)",
    surah: "آل عمران",
    fromAyah: 176,
    toAyah: 200,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "خاتمة آل عمران — مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل في مواضع"
  },
  {
    wird: 22,
    source: "book_summary",
    title: "النساء (الآيات 1–23)",
    surah: "النساء",
    fromAyah: 1,
    toAyah: 23,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "فاتحة النساء — إقلاب كثير — مد لازم كلمي مثقل — قلقلة كبرى — مد عوض عند الوقف"
  },
  {
    wird: 23,
    source: "book_summary",
    title: "النساء (الآيات 24–57)",
    surah: "النساء",
    fromAyah: 24,
    toAyah: 57,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب في مواضع — قلقلة كبرى — مد عوض عند الوقف — مد واجب متصل"
  },
  {
    wird: 24,
    source: "book_summary",
    title: "النساء (الآيات 58–99)",
    surah: "النساء",
    fromAyah: 58,
    toAyah: 99,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "إقلاب في مواضع عدة — قلقلة كبرى — مد واجب متصل — مد لازم كلمي مثقل"
  },
  {
    wird: 25,
    source: "book_summary",
    title: "النساء (الآيات 100–136)",
    surah: "النساء",
    fromAyah: 100,
    toAyah: 136,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل في مواضع"
  },
  {
    wird: 26,
    source: "book_summary",
    title: "النساء (الآيات 137–176)",
    surah: "النساء",
    fromAyah: 137,
    toAyah: 176,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "خاتمة النساء — مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 27,
    source: "pending",
    title: "المائدة (الآيات 1–20)",
    surah: "المائدة",
    fromAyah: 1,
    toAyah: 20,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "فاتحة المائدة — مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل في مواضع"
  },
  {
    wird: 28,
    source: "pending",
    title: "المائدة (الآيات 21–41)",
    surah: "المائدة",
    fromAyah: 21,
    toAyah: 41,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 29,
    source: "pending",
    title: "المائدة (الآيات 42–60)",
    surah: "المائدة",
    fromAyah: 42,
    toAyah: 60,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 30,
    source: "pending",
    title: "المائدة (الآيات 61–82)",
    surah: "المائدة",
    fromAyah: 61,
    toAyah: 82,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 31,
    source: "pending",
    title: "المائدة (الآيات 83–100)",
    surah: "المائدة",
    fromAyah: 83,
    toAyah: 100,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 32,
    source: "pending",
    title: "المائدة (الآيات 101–120)",
    surah: "المائدة",
    fromAyah: 101,
    toAyah: 120,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — ترقيق الراء في مواضع"
  },
  {
    wird: 33,
    source: "pending",
    title: "الأنعام (الآيات 1–30)",
    surah: "الأنعام",
    fromAyah: 1,
    toAyah: 30,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 34,
    source: "pending",
    title: "الأنعام (الآيات 31–73)",
    surah: "الأنعام",
    fromAyah: 31,
    toAyah: 73,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 35,
    source: "pending",
    title: "الأنعام (الآيات 74–130)",
    surah: "الأنعام",
    fromAyah: 74,
    toAyah: 130,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 36,
    source: "pending",
    title: "الأنعام (الآيات 131–165)",
    surah: "الأنعام",
    fromAyah: 131,
    toAyah: 165,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 37,
    source: "pending",
    title: "الأعراف (الآيات 1–50)",
    surah: "الأعراف",
    fromAyah: 1,
    toAyah: 50,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 38,
    source: "pending",
    title: "الأعراف (الآيات 51–100)",
    surah: "الأعراف",
    fromAyah: 51,
    toAyah: 100,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 39,
    source: "pending",
    title: "الأعراف (الآيات 101–144)",
    surah: "الأعراف",
    fromAyah: 101,
    toAyah: 144,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 40,
    source: "pending",
    title: "الأعراف (الآيات 145–172)",
    surah: "الأعراف",
    fromAyah: 145,
    toAyah: 172,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 41,
    source: "pending",
    title: "الأعراف (الآيات 173–206)",
    surah: "الأعراف",
    fromAyah: 173,
    toAyah: 206,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 42,
    source: "pending",
    title: "الأنفال (الآيات 1–40)",
    surah: "الأنفال",
    fromAyah: 1,
    toAyah: 40,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 43,
    source: "pending",
    title: "الأنفال (الآيات 41–75)",
    surah: "الأنفال",
    fromAyah: 41,
    toAyah: 75,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 44,
    source: "pending",
    title: "التوبة (الآيات 1–45)",
    surah: "التوبة",
    fromAyah: 1,
    toAyah: 45,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 45,
    source: "pending",
    title: "التوبة (الآيات 46–100)",
    surah: "التوبة",
    fromAyah: 46,
    toAyah: 100,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 46,
    source: "pending",
    title: "التوبة (الآيات 101–129)",
    surah: "التوبة",
    fromAyah: 101,
    toAyah: 129,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 47,
    source: "pending",
    title: "يونس (الآيات 1–55)",
    surah: "يونس",
    fromAyah: 1,
    toAyah: 55,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 48,
    source: "pending",
    title: "يونس (الآيات 56–109)",
    surah: "يونس",
    fromAyah: 56,
    toAyah: 109,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 49,
    source: "pending",
    title: "هود (الآيات 1–65)",
    surah: "هود",
    fromAyah: 1,
    toAyah: 65,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 50,
    source: "pending",
    title: "هود (الآيات 66–123)",
    surah: "هود",
    fromAyah: 66,
    toAyah: 123,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 51,
    source: "pending",
    title: "يوسف (الآيات 1–52)",
    surah: "يوسف",
    fromAyah: 1,
    toAyah: 52,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم حرفي مثقل في «الر» — مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 52,
    source: "pending",
    title: "يوسف (الآيات 53–111)",
    surah: "يوسف",
    fromAyah: 53,
    toAyah: 111,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 53,
    source: "pending",
    title: "الرعد (الآيات 1–43)",
    surah: "الرعد",
    fromAyah: 1,
    toAyah: 43,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 54,
    source: "pending",
    title: "إبراهيم (الآيات 1–52)",
    surah: "إبراهيم",
    fromAyah: 1,
    toAyah: 52,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 55,
    source: "pending",
    title: "الحجر (الآيات 1–99)",
    surah: "الحجر",
    fromAyah: 1,
    toAyah: 99,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 56,
    source: "pending",
    title: "النحل (الآيات 1–64)",
    surah: "النحل",
    fromAyah: 1,
    toAyah: 64,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 57,
    source: "pending",
    title: "النحل (الآيات 65–128)",
    surah: "النحل",
    fromAyah: 65,
    toAyah: 128,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 58,
    source: "pending",
    title: "الإسراء (الآيات 1–52)",
    surah: "الإسراء",
    fromAyah: 1,
    toAyah: 52,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 59,
    source: "pending",
    title: "الإسراء (الآيات 53–111)",
    surah: "الإسراء",
    fromAyah: 53,
    toAyah: 111,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 60,
    source: "pending",
    title: "الكهف (الآيات 1–55)",
    surah: "الكهف",
    fromAyah: 1,
    toAyah: 55,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 61,
    source: "pending",
    title: "الكهف (الآيات 56–110)",
    surah: "الكهف",
    fromAyah: 56,
    toAyah: 110,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 62,
    source: "pending",
    title: "مريم (الآيات 1–55)",
    surah: "مريم",
    fromAyah: 1,
    toAyah: 55,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 63,
    source: "pending",
    title: "مريم (الآيات 56–98)",
    surah: "مريم",
    fromAyah: 56,
    toAyah: 98,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 64,
    source: "pending",
    title: "طه (الآيات 1–77)",
    surah: "طه",
    fromAyah: 1,
    toAyah: 77,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 65,
    source: "pending",
    title: "طه (الآيات 78–135)",
    surah: "طه",
    fromAyah: 78,
    toAyah: 135,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 66,
    source: "pending",
    title: "الأنبياء (الآيات 1–56)",
    surah: "الأنبياء",
    fromAyah: 1,
    toAyah: 56,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 67,
    source: "pending",
    title: "الأنبياء (الآيات 57–112)",
    surah: "الأنبياء",
    fromAyah: 57,
    toAyah: 112,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 68,
    source: "pending",
    title: "الحج (الآيات 1–44)",
    surah: "الحج",
    fromAyah: 1,
    toAyah: 44,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 69,
    source: "pending",
    title: "الحج (الآيات 45–78)",
    surah: "الحج",
    fromAyah: 45,
    toAyah: 78,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 70,
    source: "pending",
    title: "المؤمنون (الآيات 1–60)",
    surah: "المؤمنون",
    fromAyah: 1,
    toAyah: 60,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 71,
    source: "pending",
    title: "المؤمنون (الآيات 61–118)",
    surah: "المؤمنون",
    fromAyah: 61,
    toAyah: 118,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 72,
    source: "pending",
    title: "النور (الآيات 1–32)",
    surah: "النور",
    fromAyah: 1,
    toAyah: 32,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 73,
    source: "pending",
    title: "النور (الآيات 33–64)",
    surah: "النور",
    fromAyah: 33,
    toAyah: 64,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 74,
    source: "pending",
    title: "الفرقان (الآيات 1–44)",
    surah: "الفرقان",
    fromAyah: 1,
    toAyah: 44,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 75,
    source: "pending",
    title: "الفرقان (الآيات 45–77)",
    surah: "الفرقان",
    fromAyah: 45,
    toAyah: 77,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 76,
    source: "pending",
    title: "الشعراء (الآيات 1–59)",
    surah: "الشعراء",
    fromAyah: 1,
    toAyah: 59,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 77,
    source: "pending",
    title: "الشعراء (الآيات 60–122)",
    surah: "الشعراء",
    fromAyah: 60,
    toAyah: 122,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 78,
    source: "pending",
    title: "الشعراء (الآيات 123–184)",
    surah: "الشعراء",
    fromAyah: 123,
    toAyah: 184,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 79,
    source: "pending",
    title: "الشعراء (الآيات 185–227)",
    surah: "الشعراء",
    fromAyah: 185,
    toAyah: 227,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 80,
    source: "pending",
    title: "النمل (الآيات 1–50)",
    surah: "النمل",
    fromAyah: 1,
    toAyah: 50,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى"
  },
  {
    wird: 81,
    source: "pending",
    title: "النمل (الآيات 51–93)",
    surah: "النمل",
    fromAyah: 51,
    toAyah: 93,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 82,
    source: "pending",
    title: "القصص (الآيات 1–45)",
    surah: "القصص",
    fromAyah: 1,
    toAyah: 45,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 83,
    source: "pending",
    title: "القصص (الآيات 46–88)",
    surah: "القصص",
    fromAyah: 46,
    toAyah: 88,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 84,
    source: "pending",
    title: "العنكبوت (الآيات 1–25)",
    surah: "العنكبوت",
    fromAyah: 1,
    toAyah: 25,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 85,
    source: "pending",
    title: "العنكبوت (الآيات 26–69)",
    surah: "العنكبوت",
    fromAyah: 26,
    toAyah: 69,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 86,
    source: "pending",
    title: "الروم (الآيات 1–32)",
    surah: "الروم",
    fromAyah: 1,
    toAyah: 32,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 87,
    source: "pending",
    title: "الروم (الآيات 33–60)",
    surah: "الروم",
    fromAyah: 33,
    toAyah: 60,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 88,
    source: "pending",
    title: "لقمان (الآيات 1–34)",
    surah: "لقمان",
    fromAyah: 1,
    toAyah: 34,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 89,
    source: "pending",
    title: "السجدة (الآيات 1–30)",
    surah: "السجدة",
    fromAyah: 1,
    toAyah: 30,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 90,
    source: "pending",
    title: "الأحزاب (الآيات 1–30)",
    surah: "الأحزاب",
    fromAyah: 1,
    toAyah: 30,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 91,
    source: "pending",
    title: "الأحزاب (الآيات 31–73)",
    surah: "الأحزاب",
    fromAyah: 31,
    toAyah: 73,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 92,
    source: "pending",
    title: "سبأ (الآيات 1–54)",
    surah: "سبأ",
    fromAyah: 1,
    toAyah: 54,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 93,
    source: "pending",
    title: "فاطر (الآيات 1–45)",
    surah: "فاطر",
    fromAyah: 1,
    toAyah: 45,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 94,
    source: "pending",
    title: "يس (الآيات 1–83)",
    surah: "يس",
    fromAyah: 1,
    toAyah: 83,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 95,
    source: "pending",
    title: "الصافات (الآيات 1–182)",
    surah: "الصافات",
    fromAyah: 1,
    toAyah: 182,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 96,
    source: "pending",
    title: "ص (الآيات 1–30)",
    surah: "ص",
    fromAyah: 1,
    toAyah: 30,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 97,
    source: "pending",
    title: "ص (الآيات 31–88)",
    surah: "ص",
    fromAyah: 31,
    toAyah: 88,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 98,
    source: "pending",
    title: "الزمر (الآيات 1–75)",
    surah: "الزمر",
    fromAyah: 1,
    toAyah: 75,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 99,
    source: "pending",
    title: "غافر (الآيات 1–50)",
    surah: "غافر",
    fromAyah: 1,
    toAyah: 50,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 100,
    source: "pending",
    title: "غافر (الآيات 51–85)",
    surah: "غافر",
    fromAyah: 51,
    toAyah: 85,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 101,
    source: "pending",
    title: "فصّلت (الآيات 1–54)",
    surah: "فصّلت",
    fromAyah: 1,
    toAyah: 54,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 102,
    source: "pending",
    title: "الشورى (الآيات 1–53)",
    surah: "الشورى",
    fromAyah: 1,
    toAyah: 53,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 103,
    source: "pending",
    title: "الزخرف (الآيات 1–89)",
    surah: "الزخرف",
    fromAyah: 1,
    toAyah: 89,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 104,
    source: "pending",
    title: "الدخان (الآيات 1–59)",
    surah: "الدخان",
    fromAyah: 1,
    toAyah: 59,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 105,
    source: "pending",
    title: "الجاثية (الآيات 1–37)",
    surah: "الجاثية",
    fromAyah: 1,
    toAyah: 37,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم حرفي مثقل في «حم» — مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 106,
    source: "pending",
    title: "الأحقاف (الآيات 1–35)",
    surah: "الأحقاف",
    fromAyah: 1,
    toAyah: 35,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 107,
    source: "pending",
    title: "محمد (الآيات 1–38)",
    surah: "محمد",
    fromAyah: 1,
    toAyah: 38,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 108,
    source: "pending",
    title: "الفتح (الآيات 1–29)",
    surah: "الفتح",
    fromAyah: 1,
    toAyah: 29,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 109,
    source: "pending",
    title: "الحجرات (الآيات 1–18)",
    surah: "الحجرات",
    fromAyah: 1,
    toAyah: 18,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 110,
    source: "pending",
    title: "ق (الآيات 1–45)",
    surah: "ق",
    fromAyah: 1,
    toAyah: 45,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 111,
    source: "pending",
    title: "الذاريات (الآيات 1–60)",
    surah: "الذاريات",
    fromAyah: 1,
    toAyah: 60,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 112,
    source: "pending",
    title: "الطور (الآيات 1–49)",
    surah: "الطور",
    fromAyah: 1,
    toAyah: 49,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 113,
    source: "pending",
    title: "النجم (الآيات 1–62)",
    surah: "النجم",
    fromAyah: 1,
    toAyah: 62,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب"
  },
  {
    wird: 114,
    source: "pending",
    title: "القمر (الآيات 1–55)",
    surah: "القمر",
    fromAyah: 1,
    toAyah: 55,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 115,
    source: "pending",
    title: "الرحمن (الآيات 1–78)",
    surah: "الرحمن",
    fromAyah: 1,
    toAyah: 78,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 116,
    source: "pending",
    title: "الواقعة (الآيات 1–96)",
    surah: "الواقعة",
    fromAyah: 1,
    toAyah: 96,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 117,
    source: "pending",
    title: "الحديد (الآيات 1–29)",
    surah: "الحديد",
    fromAyah: 1,
    toAyah: 29,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 118,
    source: "pending",
    title: "المجادلة (الآيات 1–22)",
    surah: "المجادلة",
    fromAyah: 1,
    toAyah: 22,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 119,
    source: "pending",
    title: "الحشر (الآيات 1–24)",
    surah: "الحشر",
    fromAyah: 1,
    toAyah: 24,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 120,
    source: "pending",
    title: "الممتحنة (الآيات 1–13)",
    surah: "الممتحنة",
    fromAyah: 1,
    toAyah: 13,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 121,
    source: "pending",
    title: "الصف (الآيات 1–14)",
    surah: "الصف",
    fromAyah: 1,
    toAyah: 14,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 122,
    source: "pending",
    title: "الجمعة (الآيات 1–11)",
    surah: "الجمعة",
    fromAyah: 1,
    toAyah: 11,
    rules: ["madd_tabii", "madd_arid", "madd_wajib", "madd_jaiz", "madd_badal", "madd_lazim", "idgham_ghunna", "idgham_bila", "idgham_shafawi", "ikhfaa", "iqlab", "qalqala", "ghunna", "tafkheem", "izhar", "ra_tafkheem", "ra_tarqeeq"],
    notes: "مد لازم كلمي مثقل — إقلاب — قلقلة كبرى — مد واجب متصل"
  },
  {
    wird: 123,
    source: "pending",
    title: "المنافقون (الآيات 1–11)",
    surah: "المنافقون",
    fromAyah: 1,
    toAyah: 11,
    rules: [],
    notes: ""
  },
  {
    wird: 124,
    source: "pending",
    title: "التغابن (الآيات 1–18)",
    surah: "التغابن",
    fromAyah: 1,
    toAyah: 18,
    rules: [],
    notes: ""
  },
  {
    wird: 125,
    source: "pending",
    title: "الطلاق (الآيات 1–12)",
    surah: "الطلاق",
    fromAyah: 1,
    toAyah: 12,
    rules: [],
    notes: ""
  },
  {
    wird: 126,
    source: "pending",
    title: "التحريم (الآيات 1–12)",
    surah: "التحريم",
    fromAyah: 1,
    toAyah: 12,
    rules: [],
    notes: ""
  },
  {
    wird: 127,
    source: "pending",
    title: "الملك (الآيات 1–30)",
    surah: "الملك",
    fromAyah: 1,
    toAyah: 30,
    rules: [],
    notes: ""
  },
  {
    wird: 128,
    source: "pending",
    title: "القلم (الآيات 1–52)",
    surah: "القلم",
    fromAyah: 1,
    toAyah: 52,
    rules: [],
    notes: ""
  },
  {
    wird: 129,
    source: "pending",
    title: "الحاقة (الآيات 1–52)",
    surah: "الحاقة",
    fromAyah: 1,
    toAyah: 52,
    rules: [],
    notes: ""
  },
  {
    wird: 130,
    source: "pending",
    title: "المعارج (الآيات 1–44)",
    surah: "المعارج",
    fromAyah: 1,
    toAyah: 44,
    rules: [],
    notes: ""
  },
  {
    wird: 131,
    source: "pending",
    title: "نوح (الآيات 1–28)",
    surah: "نوح",
    fromAyah: 1,
    toAyah: 28,
    rules: [],
    notes: ""
  },
  {
    wird: 132,
    source: "pending",
    title: "الجن (الآيات 1–28)",
    surah: "الجن",
    fromAyah: 1,
    toAyah: 28,
    rules: [],
    notes: ""
  },
  {
    wird: 133,
    source: "pending",
    title: "المزمل (الآيات 1–20)",
    surah: "المزمل",
    fromAyah: 1,
    toAyah: 20,
    rules: [],
    notes: ""
  },
  {
    wird: 134,
    source: "pending",
    title: "المدثر (الآيات 1–56)",
    surah: "المدثر",
    fromAyah: 1,
    toAyah: 56,
    rules: [],
    notes: ""
  },
  {
    wird: 135,
    source: "pending",
    title: "القيامة (الآيات 1–40)",
    surah: "القيامة",
    fromAyah: 1,
    toAyah: 40,
    rules: [],
    notes: ""
  },
  {
    wird: 136,
    source: "pending",
    title: "الإنسان (الآيات 1–31)",
    surah: "الإنسان",
    fromAyah: 1,
    toAyah: 31,
    rules: [],
    notes: ""
  },
  {
    wird: 137,
    source: "pending",
    title: "المرسلات (الآيات 1–50)",
    surah: "المرسلات",
    fromAyah: 1,
    toAyah: 50,
    rules: [],
    notes: ""
  },
  {
    wird: 138,
    source: "pending",
    title: "النبأ (الآيات 1–40)",
    surah: "النبأ",
    fromAyah: 1,
    toAyah: 40,
    rules: [],
    notes: ""
  },
  {
    wird: 139,
    source: "pending",
    title: "النازعات (الآيات 1–46)",
    surah: "النازعات",
    fromAyah: 1,
    toAyah: 46,
    rules: [],
    notes: ""
  },
  {
    wird: 140,
    source: "pending",
    title: "عبس (الآيات 1–42)",
    surah: "عبس",
    fromAyah: 1,
    toAyah: 42,
    rules: [],
    notes: ""
  },
  {
    wird: 141,
    source: "pending",
    title: "التكوير والانفطار",
    surah: "التكوير والانفطار",
    fromAyah: 1,
    toAyah: 19,
    range: "التكوير 1 – الانفطار 19",
    rules: [],
    notes: ""
  },
  {
    wird: 142,
    source: "pending",
    title: "المطففين (الآيات 1–36)",
    surah: "المطففين",
    fromAyah: 1,
    toAyah: 36,
    rules: [],
    notes: ""
  },
  {
    wird: 143,
    source: "pending",
    title: "الانشقاق والبروج",
    surah: "الانشقاق والبروج",
    fromAyah: 1,
    toAyah: 22,
    range: "الانشقاق 1 – البروج 22",
    rules: [],
    notes: ""
  },
  {
    wird: 144,
    source: "pending",
    title: "الطارق والأعلى",
    surah: "الطارق والأعلى",
    fromAyah: 1,
    toAyah: 19,
    range: "الطارق 1 – الأعلى 19",
    rules: [],
    notes: ""
  },
  {
    wird: 145,
    source: "pending",
    title: "الغاشية (الآيات 1–26)",
    surah: "الغاشية",
    fromAyah: 1,
    toAyah: 26,
    rules: [],
    notes: ""
  },
  {
    wird: 146,
    source: "pending",
    title: "الفجر (الآيات 1–30)",
    surah: "الفجر",
    fromAyah: 1,
    toAyah: 30,
    rules: [],
    notes: ""
  },
  {
    wird: 147,
    source: "pending",
    title: "البلد والشمس",
    surah: "البلد والشمس",
    fromAyah: 1,
    toAyah: 15,
    range: "البلد 1 – الشمس 15",
    rules: [],
    notes: ""
  },
  {
    wird: 148,
    source: "pending",
    title: "الليل والضحى والشرح",
    surah: "الليل والضحى والشرح",
    fromAyah: 1,
    toAyah: 8,
    range: "الليل 1 – الشرح 8",
    rules: [],
    notes: ""
  },
  {
    wird: 149,
    source: "pending",
    title: "التين والعلق",
    surah: "التين والعلق",
    fromAyah: 1,
    toAyah: 19,
    range: "التين 1 – العلق 19",
    rules: [],
    notes: ""
  },
  {
    wird: 150,
    source: "pending",
    title: "القدر والبينة والزلزلة",
    surah: "القدر والبينة والزلزلة",
    fromAyah: 1,
    toAyah: 8,
    range: "القدر 1 – الزلزلة 8",
    rules: [],
    notes: ""
  },
  {
    wird: 151,
    source: "pending",
    title: "العاديات والقارعة والتكاثر",
    surah: "العاديات والقارعة والتكاثر",
    fromAyah: 1,
    toAyah: 8,
    range: "العاديات 1 – التكاثر 8",
    rules: [],
    notes: ""
  },
  {
    wird: 152,
    source: "pending",
    title: "العصر والهمزة والفيل وقريش",
    surah: "العصر والهمزة والفيل وقريش",
    fromAyah: 1,
    toAyah: 4,
    range: "العصر 1 – قريش 4",
    rules: [],
    notes: ""
  },
  {
    wird: 153,
    source: "pending",
    title: "الماعون والكوثر والكافرون",
    surah: "الماعون والكوثر والكافرون",
    fromAyah: 1,
    toAyah: 6,
    range: "الماعون 1 – الكافرون 6",
    rules: [],
    notes: ""
  },
  {
    wird: 154,
    source: "pending",
    title: "النصر والمسد",
    surah: "النصر والمسد",
    fromAyah: 1,
    toAyah: 5,
    range: "النصر 1 – المسد 5",
    rules: [],
    notes: ""
  },
  {
    wird: 155,
    source: "pending",
    title: "الإخلاص والفلق والناس",
    surah: "الإخلاص والفلق والناس",
    fromAyah: 1,
    toAyah: 6,
    range: "الإخلاص 1 – الناس 6",
    rules: [],
    notes: ""
  },
];
