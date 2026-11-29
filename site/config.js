/* Mind Up website – every number, date, link and payment method lives here. Edit this file only. */
window.MU = {
  whatsapp: "249119744949",
  email: "mindupagency249@gmail.com",
  sdgPerUsd: 12000,
  diagnosisUrl: "https://mindupagency249-rgb.github.io/mind-up/",

  /* Orders endpoint (Apps Script «Mind Up – Orders», deployed by the founder). Empty = checkout falls back to WhatsApp. */
  ordersEndpoint: "",

  /* Monthly income bands used on the home page doors (USD). */
  segments: { starter: "لسه ببدأ", small: [0, 10000], medium: [10000, 50000], large: [50000, null] },

  /* Payment methods. A method shows on the checkout page only when it has an account (or link).
     Founder decision pending (29 Nov): numbers for the other Sudanese apps and a card/foreign option. */
  payments: {
    sudan: [
      { id: "bankak", name: "بنكك", sub: "بنك الخرطوم", account: "4068151", holder: "محمد مبارك", color: "#C8102E" },
      { id: "fawry", name: "فوري", sub: "بنك فيصل الإسلامي", account: "", holder: "", color: "#0B7A3E" },
      { id: "ocash", name: "أوكاش", sub: "بنك أم درمان الوطني", account: "", holder: "", color: "#E87722" },
      { id: "mycashi", name: "ماي كاشي", sub: "", account: "", holder: "", color: "#5B2C83" }
    ],
    abroad: [
      { id: "card", name: "بطاقة Visa / Mastercard", sub: "دفع آمن برابط", link: "", color: "#1A1F71" },
      { id: "paypal", name: "PayPal", sub: "", link: "", color: "#003087" },
      { id: "wise", name: "تحويل بنكي دولي", sub: "Wise أو تحويل مباشر", link: "", color: "#163300" },
      { id: "egypt", name: "إنستاباي / فودافون كاش", sub: "للمقيمين في مصر", account: "", color: "#E60000" }
    ]
  },

  /* Founder decision pending (29 Nov): public prices for education products. false = every price becomes a WhatsApp button. */
  showAcademyPrices: true,
  /* Founder decision pending: booklet refund guarantee. Keep false until he approves the wording. */
  bundleGuarantee: false,

  /* Products sold through the checkout page (?item=id). */
  products: {
    "bundle-start":  { name: "حزمة البداية", price: 9, value: 27, kind: "حزمة كتيبات" },
    "bundle-growth": { name: "حزمة جذب العملاء وزيادة المبيعات", price: 9, value: 36, kind: "حزمة كتيبات" },
    "ws-sales":      { name: "ورشة أساسيات التسويق والمبيعات", price: 10, kind: "ورشة" },
    "ws-ai":         { name: "ورشة التسويق بالذكاء الاصطناعي", price: 10, kind: "ورشة" },
    "course":        { name: "كورس ماكينة جذب العملاء", price: 27, early: 12, earlyUntil: "2026-12-03T23:59:00+02:00", kind: "كورس" }
  },

  academy: {
    workshops: [
      { date: "2026-12-02T20:00:00+02:00", name: "نظام جذب العملاء", price: 0 },
      { date: "2026-12-09T20:00:00+02:00", name: "المبيعات والإغلاق", price: 10 },
      { date: "2026-12-16T20:00:00+02:00", name: "التسويق بالذكاء الاصطناعي", price: 10 },
      { date: "2026-12-23T20:00:00+02:00", name: "خريطة نمو البيزنس", price: 10 }
    ],
    course: { name: "ماكينة جذب العملاء", date: "2026-12-05T18:00:00+02:00", price: 27, early: 12, earlyUntil: "2026-12-03T23:59:00+02:00" }
  },

  /* Real proof only, with written client permission. Empty = the proof section stays hidden. */
  proof: [],

  metaPixelId: ""
};
