// Mind Up – إرسال مباشر من الداشبورد (الصق الملف كلو في Code.gs في script.new بحساب mindupagency249)
// The dashboard fills TOKEN when you press «انسخ الكود». Never share the filled copy.
//
// Guards (EMAIL_CAP_GUARD v2 + SUPPRESSION_GUARD), checked here on Gmail itself so they hold
// whatever the browser sends:
//  - shared cap: counts every EXTERNAL recipient (To/Cc/Bcc) sent from this inbox today (Sudan day)
//    by ALL systems; the dashboard stops at 70 so the 10-slot client reserve is never used.
//  - dashboard = lane "other": max 15/day before 14:00 Sudan; after 14:00 it may use the unused pool.
//  - suppression tab in the Master CRM (email or domain match) → skipped.
//  - one person = one email per 48h; one company domain = one email per day.
//  - each recipient gets their own email (no BCC batches).
var TOKEN = '__TOKEN__';
var CAP = 80, CLIENT_RESERVE = 10, LANE_OTHER = 15;
var CRM_ID = '1S1XiMgXh3wCYNFywBi_-CiB2jopqKPkv_qI-LgLP0ao';
var SUPP_TAB = '🚫 Suppression – ممنوع الإرسال';
var INTERNAL = ['mindupagency249@gmail.com', 'hemoking59@gmail.com', 'ahmedhassan81012@gmail.com',
  'fadolalmolahamid@gmail.com', 'ethooe052@gmail.com', 'tanan3506@gmail.com'];
var FREE_MAIL = ['gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com',
  'icloud.com', 'me.com', 'msn.com', 'aol.com', 'proton.me', 'protonmail.com', 'ymail.com'];
var TZ = 'Africa/Khartoum';

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return json_({ok: true, status: status_()}); }

function sudanMidnight_() {
  var d = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  return new Date(d + 'T00:00:00+02:00');
}
function hourSudan_() { return +Utilities.formatDate(new Date(), TZ, 'H'); }
function addrs_(s) { return String(s || '').toLowerCase().match(/[^\s<>,;"']+@[^\s<>,;"']+/g) || []; }
function isInternal_(a) { return INTERNAL.indexOf(a) > -1; }

// every external recipient of every message sent today from this inbox (all routines, Fares, dashboard)
function sentToday_() {
  var since = sudanMidnight_(), n = 0, start = 0, threads;
  do {
    threads = GmailApp.search('in:sent newer_than:2d', start, 100);
    threads.forEach(function (t) {
      t.getMessages().forEach(function (m) {
        if (m.getDate() < since) return;
        if (addrs_(m.getFrom()).indexOf('mindupagency249@gmail.com') < 0) return;
        addrs_(m.getTo() + ',' + m.getCc() + ',' + m.getBcc()).forEach(function (a) { if (!isInternal_(a)) n++; });
      });
    });
    start += 100;
  } while (threads.length == 100 && start < 1000);
  return n;
}
function dashUsed_() {
  var p = PropertiesService.getScriptProperties(), k = 'dash_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd');
  return {k: k, n: +(p.getProperty(k) || 0)};
}
function allowed_(total) {
  var pool = Math.max(0, CAP - CLIENT_RESERVE - total);           // never touch the client reserve
  var mine = dashUsed_().n;
  var lane = hourSudan_() < 14 ? Math.max(0, LANE_OTHER - mine) : pool; // after 14:00 unused quota is open
  return Math.min(pool, lane);
}
function status_() { var t = sentToday_(); return {sent_today: t, dashboard_today: dashUsed_().n, can_send: allowed_(t), cap: CAP}; }

function suppression_() {
  var out = {emails: {}, domains: {}};
  try {
    var sh = SpreadsheetApp.openById(CRM_ID).getSheetByName(SUPP_TAB);
    if (!sh) return out;
    var last = sh.getLastRow(); if (last < 4) return out;
    sh.getRange(4, 1, last - 3, 9).getDisplayValues().forEach(function (r) {
      r.slice(0, 8).forEach(function (c) {
        addrs_(c).forEach(function (a) { out.emails[a] = 1; });
        var d = String(c || '').toLowerCase().trim().replace(/^@/, '');
        if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) && FREE_MAIL.indexOf(d) < 0) out.domains[d] = 1;
      });
    });
  } catch (e) { out.error = String(e); }
  return out;
}

function doPost(e) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.token !== TOKEN) return json_({ok: false, error: 'bad token'});
    if (p.status) return json_({ok: true, status: status_()});
    var total = sentToday_(), left = allowed_(total), S = suppression_(), seenDom = {}, res = [], sent = 0;
    var U = dashUsed_(), props = PropertiesService.getScriptProperties();
    (p.msgs || []).slice(0, 80).forEach(function (m) {
      var to = String(m.to || '').trim().toLowerCase(), dom = to.split('@')[1] || '';
      var r = {to: to, sent: false};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) r.why = 'إيميل غلط';
      else if (S.emails[to] || S.domains[dom]) r.why = 'في قائمة المنع';
      else if (!isInternal_(to) && left <= 0) r.why = 'الحد اليومي اتقفل';
      else if (!isInternal_(to) && GmailApp.search('in:sent to:' + to + ' newer_than:2d', 0, 1).length) r.why = 'وصلو إيميل في آخر يومين';
      else if (!isInternal_(to) && FREE_MAIL.indexOf(dom) < 0 && (seenDom[dom] || GmailApp.search('in:sent to:' + dom + ' newer_than:1d', 0, 1).length)) r.why = 'الشركة دي وصلها إيميل النهارده';
      else {
        try {
          GmailApp.sendEmail(to, String(m.su || ''), String(m.body || ''), {name: 'Mind Up'});
          r.sent = true; sent++;
          if (!isInternal_(to)) { left--; U.n++; if (FREE_MAIL.indexOf(dom) < 0) seenDom[dom] = 1; }
        } catch (err) { r.why = 'جيميل رفض: ' + String(err.message || err); left = 0; }
      }
      res.push(r);
    });
    props.setProperty(U.k, String(U.n));
    return json_({ok: true, sent: sent, results: res, left: Math.max(0, left), sent_today: total + sent, gmail_left: MailApp.getRemainingDailyQuota()});
  } catch (err) {
    return json_({ok: false, error: String(err.message || err)});
  } finally { lock.releaseLock(); }
}

// Run once from the editor to authorize Gmail + Sheets (sends one email to ourselves only).
function test() { GmailApp.sendEmail('mindupagency249@gmail.com', 'تجربة الإرسال المباشر', 'شغال ✓ ' + JSON.stringify(status_())); }
