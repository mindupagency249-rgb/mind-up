/* Mind Up App — connection settings. These two values are PUBLIC by design (the browser needs them).
   Never put the database password or the secret/service key here. */
window.MUAPP = {
  supabaseUrl: "https://owvqqozvqutlolcguxyd.supabase.co",          // e.g. https://xxxx.supabase.co  (project «mindup-prod»)
  supabaseKey: "sb_publishable_ET_EQNAT3nkZd-GZ7H3jZQ_6JZnuqRc",          // publishable key (sb_publishable_…) or legacy anon key
  /* Apps Script web app that mirrors new clients/orders/payments to the Google Sheets CRM and Drive.
     Empty = changes wait in the sync queue (nothing is lost). */
  mirrorEndpoint: "",
  sdgPerUsd: 12000,
  whatsapp: "249119744949",
  siteUrl: "https://mindupagency249-rgb.github.io/mind-up/site/",
  crmSheetUrl: "https://docs.google.com/spreadsheets/d/1S1XiMgXh3wCYNFywBi_-CiB2jopqKPkv_qI-LgLP0ao/edit",
  ordersSheetUrl: "https://docs.google.com/spreadsheets/d/11wB6t9mTpuzmr23H6E4qGc9wxqj8qQ9H9qi2LpxUCQ0/edit"
};
