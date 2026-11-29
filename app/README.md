# Mind Up OS (app/)

Dashboard + CRM for Mind Up: clients, pipeline, orders, payments, workshops, tasks, reports.
Static app on GitHub Pages + Supabase (Auth + Postgres with RLS). Arabic RTL, Thmanyah Sans, Mind Up blue/green.

- Live: https://mindupagency249-rgb.github.io/mind-up/app/  (demo mode works before Supabase is connected; sample data is labelled)
- First-time connection: app/setup.html (run supabase/schema.sql in the SQL editor, then test URL + publishable key)
- Config: app/config.js (supabaseUrl, supabaseKey = publishable key, mirrorEndpoint = Orders Apps Script /exec URL)
- Database: supabase/schema.sql (idempotent). Only emails in app_members can read/write. Public website can only call intake_order / intake_lead / app_ping.
- Cash = payments table only (confirmed). Orders become payments through confirm_order().
- Sheets/Drive mirror: app/apps-script/AppMirror.gs, added to the same Apps Script project as «Mind Up – Orders».
  Writes only NEW tabs «📱 التطبيق – …» in the Master CRM; existing tabs, formulas and routines are untouched.
  Files go to Drive folder «📱 Mind Up App – ملفات العملاء والإيصالات». Calls are verified with the user's Supabase token.
- Never put the database password or a secret/service key in this repo.
