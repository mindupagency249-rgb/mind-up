/* Mind Up website – every number, date and link lives here. Edit this file only. */
window.MU = {
  whatsapp: "249119744949",
  email: "mindupagency249@gmail.com",
  bankak: { account: "4068151", name: "محمد مبارك" },
  sdgPerUsd: 12000,
  diagnosisUrl: "https://mindupagency249-rgb.github.io/mind-up/",
  segments: { starter: [0, 1000], small: [1000, 10000], medium: [10000, 100000], classA: [100000, null] },

  /* Founder decision pending (29 Nov): public prices for education products. false = every price becomes a WhatsApp button. */
  showAcademyPrices: true,
  /* Founder decision pending: booklet refund guarantee. Keep false until he approves the wording. */
  bundleGuarantee: false,

  academy: {
    bundleSales: { name: "حزمة المبيعات والإغلاق", price: 9, value: 36 },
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
