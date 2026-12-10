/* Mind Up website – every number, date, link and payment method lives here. Edit this file only. */
window.MU = {
  whatsapp: "249119744949",
  phoneShow: "0119744949",
  address: "الخرطوم، جوار مقر MTN",
  email: "mindupagency249@gmail.com",
  sdgPerUsd: 12000,
  diagnosisUrl: "https://mindupagency249-rgb.github.io/mind-up/",          /* free diagnosis: starters + small businesses */
  constraintUrl: "https://mindupagency249-rgb.github.io/mind-up/tools/growth-constraint/", /* Growth Constraint Diagnostic: medium + Class A only */
  toolsBase: "https://mindupagency249-rgb.github.io/mind-up/tools/",

  /* Orders endpoint (Apps Script «Mind Up – Orders», deployed by the founder). Empty = checkout falls back to WhatsApp. */
  ordersEndpoint: "",

  /* Mind Up OS dashboard (Supabase project «mindup-prod»). Public by design: the browser needs them.
     Every order and lead from the site goes straight into the dashboard through intake_order / intake_lead. Never put a secret key here. */
  supabaseUrl: "https://owvqqozvqutlolcguxyd.supabase.co",
  supabaseKey: "sb_publishable_toavUqXyGEMZ41KVp9byHQ_M0u36g1p",

  /* Monthly income bands used on the home page doors (USD). */
  segments: { starter: "لسه ببدأ", small: [0, 10000], medium: [10000, 50000], large: [50000, null] },

  /* Payment methods. A method shows on the checkout page only when it has an account (or link).
     Founder decision pending (29 Nov): numbers for the other Sudanese apps and a card/foreign option. */
  payments: {
    /* active = has an account number or link. Methods without one show as «قريباً» (founder 29 Nov: list them with their icons, not active yet).
       logo: path under assets/img/pay/ (empty = colored tile until the real app icon is added). */
    sudan: [
      { id: "bankak", name: "بنكك", sub: "بنك الخرطوم", account: "4068151", holder: "محمد مبارك", color: "#C8102E", logo: "bankak.png" },
      { id: "fawry", name: "فوري", sub: "بنك فيصل الإسلامي", account: "", holder: "", color: "#0B7A3E", logo: "" },
      { id: "ocash", name: "أوكاش", sub: "بنك أم درمان الوطني", account: "", holder: "", color: "#1F6B4F", logo: "ocash.png" },
      { id: "sahil", name: "ساهل", sub: "Sahil", account: "", holder: "", color: "#2A8BD0", logo: "sahil.png" },
      { id: "mycashi", name: "ماي كاشي", sub: "MyCashi", account: "", holder: "", color: "#5B2C83", logo: "mycashi.png" }
    ],
    abroad: [
      { id: "card", name: "Visa / Mastercard", sub: "بطاقة بنكية برابط دفع آمن", link: "", color: "#1A1F71", logo: "visa.svg", logo2: "mastercard.png" },
      { id: "paypal", name: "PayPal", sub: "", link: "", color: "#003087", logo: "paypal.png" },
      { id: "wise", name: "Wise", sub: "تحويل دولي", link: "", color: "#9FE870", logo: "wise.svg" },
      { id: "egypt", name: "إنستاباي / فودافون كاش", sub: "للمقيمين في مصر", account: "", color: "#E60000", logo: "" }
    ]
  },


  /* Founder decision pending (29 Nov): public prices for education products. false = every price becomes a WhatsApp button. */
  showAcademyPrices: true,
  /* Founder decision pending: booklet refund guarantee. Keep false until he approves the wording. */
  bundleGuarantee: false,

  /* Products sold through the checkout page (?item=id). */
  products: {
    "bundle-start":  { name: "حزمة البداية", price: 9, value: 105, kind: "15 كتيب + ورشتين مسجّلتين" },
    "bundle-growth": { name: "حزمة جذب العملاء وزيادة المبيعات", price: 9, value: 105, kind: "15 كتيب + ورشتين مسجّلتين" },
    "ws-sales":      { name: "ورشة أساسيات التسويق والمبيعات", price: 10, kind: "ورشة" },
    "ws-ai":         { name: "ورشة التسويق بالذكاء الاصطناعي", price: 10, kind: "ورشة" },
    "course":        { name: "ورشة «نظام جذب العملاء والإيراد» (3 أيام)", price: 26, kind: "ورشة 3 أيام" },
    /* founder 4 Dec 16:07: blog premium membership, $1/month (12,000 SDG), same checkout as the site */
    "pulse-premium": { name: "بريميوم «مجلس نبض السوق» (شهر)", price: 1, kind: "اشتراك شهري" }
  },

  /* Automatic offers (first-purchase 30% for 48h, Thursday KHAMIS, Friday JUMAA, 7-day upgrade UP30) live in assets/promo.js. */
  /* Coupons (?coupon=CODE on pay/). Founder 30 Nov: workshop attendees get 50% off booklets/bundles, for 48h after the workshop. */
  coupons: {
    "WS0212": { pct: 50, items: ["bundle-start", "bundle-growth"], until: "2026-12-04T23:59:00+02:00", label: "خصم حضور الورشة" },
    /* founder 3 Dec 07:20: 3-day workshop, 50%. 4 Dec: workshop moved to Wed 9 Dec, 50% reopened until Mon 7 Dec 23:59 (also automatic for everyone via promo.js FLASH) */
    "NIZAM50": { pct: 50, items: ["course"], until: "2026-12-07T23:59:00+02:00", label: "خصم الموعد الجديد" },
    /* founder 10 Dec 08:24: workshop «نظام» at 75% off ($26 → $6.50), until Sun 13 Dec 6 PM (2h before night 1) */
    "NIZAM75": { pct: 75, items: ["course"], until: "2026-12-13T18:00:00+02:00", label: "خصم 75% على ورشة «نظام»" }
  },
  /* Attendee offers shown on site/workshop/offer/ (percent only, no prices on the page). */
  workshopOffers: { code: "WS0212", opens: "2026-12-02T20:00:00+02:00", until: "2026-12-04T23:59:00+02:00", bundles: 50, consulting: 30, packages: 20 },

  academy: {
    /* stream: YouTube Live link (embedded in the live room site/workshop/live/) or a Meet link (button). Empty = room waits and checks every minute. */
    workshops: [
      { date: "2026-12-02T20:00:00+02:00", name: "نظام جذب العملاء", price: 0, stream: "https://meet.google.com/fkk-cpmd-bzx" },
      /* 9 Dec free sales workshop cancelled 4 Dec; NIZAM moved to Wed 9 Dec, then 8 Dec moved to Sun 13 Dec; 3 nights Sun 13, Mon 14, Tue 15 Dec (10 Dec) */
      { date: "2026-12-16T20:00:00+02:00", name: "التسويق بالذكاء الاصطناعي", price: 10, stream: "" },
      { date: "2026-12-23T20:00:00+02:00", name: "خريطة نمو البيزنس", price: 10, stream: "" }
    ],
    course: { name: "نظام جذب العملاء والإيراد", date: "2026-12-13T20:00:00+02:00", days: ["2026-12-13", "2026-12-14", "2026-12-15"], hours: "8 لحدي 10 بالليل", price: 26, stream: "" }
  },

  /* Real proof only, with written client permission. Empty = the proof section stays hidden.
     Format: { client: "<اسم العميل>", metric: "<الرقم الحقيقي>", label: "<ماذا تغيّر>", period: "<المدة>" }.
     The first item also shows at the top of the companies page (first screen). */
  proof: [],

  metaPixelId: ""
};
