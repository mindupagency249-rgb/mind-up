# Mind Up blog taxonomy: sectors and sub-sectors (founder brief 4 Dec 2026).
# id = folder name under site/blog/. icon = an icon id from site.js. offer = default sales route for the sector.
SECTORS = [
    {"id": "fmcg", "name": "السلع الاستهلاكية", "en": "FMCG", "icon": "food",
     "desc": "الغذاء، والاستيراد والتصدير، والتوزيع والمبيعات، والمصانع، والزراعة: كل ما يصل إلى رفّ المتجر ومائدة البيت.",
     "subs": [("food", "الأغذية والمشروبات"), ("trade", "الاستيراد والتصدير"), ("sales", "المبيعات والتوزيع"),
              ("companies", "الشركات والمصانع"), ("agri", "الزراعة والمحاصيل")]},
    {"id": "mining", "name": "التعدين", "en": "Mining", "icon": "mine",
     "desc": "الذهب والمعادن: الأسعار العالمية، والصادرات، وأثرها على الدولار والسوق المحلي.",
     "subs": [("gold", "الذهب"), ("minerals", "المعادن الأخرى"), ("mining-services", "خدمات ومعدات التعدين")]},
    {"id": "energy", "name": "الطاقة", "en": "Energy", "icon": "sun",
     "desc": "الطاقة الشمسية والكهرباء والطاقة المتجددة: السوق الذي يكبر حين تنطفئ الشبكة.",
     "subs": [("solar", "الطاقة الشمسية"), ("power", "الكهرباء والشبكة"), ("renewables", "الطاقة المتجددة")]},
    {"id": "telecom", "name": "الاتصالات والتقنية", "en": "Telecom", "icon": "phone",
     "desc": "شركات الاتصالات، والإنترنت، والتطبيقات، والبنية الرقمية التي يعمل عليها كل شيء آخر.",
     "subs": [("operators", "شركات الاتصالات"), ("internet", "الإنترنت والبنية الرقمية"), ("apps", "التطبيقات والتقنية")]},
    {"id": "finance", "name": "المال والمصارف", "en": "Finance", "icon": "money",
     "desc": "البنوك، وتطبيقات الدفع، والتحويلات، والتمويل: كيف تتحرك النقود في السودان وحوله.",
     "subs": [("banks", "البنوك"), ("payments", "الدفع الإلكتروني"), ("remittances", "التحويلات"), ("funding", "التمويل والاستثمار")]},
    {"id": "economy", "name": "الاقتصاد العام", "en": "Economy", "icon": "map",
     "desc": "السودان والعالم: السياسة والاقتصاد، وكيف يصل قرار في واشنطن أو بكين إلى سعر في سوق أم درمان.",
     "subs": [("sudan", "اقتصاد السودان"), ("world", "الاقتصاد العالمي"), ("world-sudan", "أثر العالم على السودان"),
              ("policy", "السياسة والقرار")]},
]

# Reader types used in the sign-up form; value = contacts.segment in the dashboard.
READERS = [("classA", "شركة كبيرة"), ("medium", "شركة متوسطة"), ("small", "مشروع صغير"),
           ("freelancer", "فريلانسر أو مستقل"), ("other", "قارئ مهتم")]

# Sales routes an article can end on. kind: gc = Growth Constraint Diagnostic, diag = quick diagnosis,
# tool = one of the free calculators, page = a site page.
OFFERS = {
    "gc":         {"kind": "gc", "title": "مقياس قيد النمو", "line": "اكتشف الحلقة الأضعف في منظومة نمو شركتك: جلب العملاء، أم التحويل، أم الاحتفاظ، أم الربحية.", "btn": "اكشف قيد النمو في شركتك"},
    "lead-value": {"kind": "tool", "tool": "lead-value", "title": "حاسبة قيمة العميل المحتمل", "line": "كم يساوي كل استفسار يصل إلى فريق مبيعاتك بالدولار؟ وكم يحق لك أن تنفق لتجلبه؟", "btn": "احسب قيمة العميل المحتمل"},
    "cac":        {"kind": "tool", "tool": "cac", "title": "حاسبة تكلفة اكتساب العميل", "line": "كم تدفع شركتك لتكسب عميلاً واحداً جديداً؟ الرقم الذي يغيّر طريقة النظر إلى ميزانية التسويق.", "btn": "احسب تكلفة العميل"},
    "diag":       {"kind": "diag", "title": "التشخيص السريع", "line": "لأصحاب المشاريع الصغيرة: أسئلة قصيرة ونتيجة فورية تقول لك أين يضيع المال.", "btn": "ابدأ التشخيص المجاني"},
    "cas":        {"kind": "page", "href": "companies/#cas", "title": "نظام اكتساب العملاء", "line": "للشركات المتوسطة التي لا يصلها العملاء المحتملون بانتظام.", "btn": "تعرّف على النظام"},
    "rcs":        {"kind": "page", "href": "companies/#rcs", "title": "نظام تحويل الإيرادات", "line": "للشركات التي لديها استفسارات كافية، لكن المبيعات أقل مما يجب.", "btn": "تعرّف على النظام"},
}
