/**
 * Mind Up App → Google Sheets CRM + Drive mirror.
 * Add this file to the SAME Apps Script project as «Mind Up – Orders» (one deployment, one /exec URL).
 * In Orders' doPost, right after `var o = JSON.parse(e.postData.contents);` add:
 *     if (o.action && /^app_/.test(o.action)) return appRoute_(o);
 *
 * Security: every call carries the signed-in user's Supabase access token. The script asks Supabase who the
 * user is and only accepts Mind Up owners (APP_CFG.ALLOWED). No password or secret key is stored here.
 * Script Properties used (public values, same as Orders): SUPABASE_URL, SUPABASE_KEY.
 */
var APP_CFG = {
  CRM_ID: '1S1XiMgXh3wCYNFywBi_-CiB2jopqKPkv_qI-LgLP0ao',      // Master CRM (new tabs only; existing tabs untouched)
  FALLBACK_ID: '11wB6t9mTpuzmr23H6E4qGc9wxqj8qQ9H9qi2LpxUCQ0', // Diagnosis Inbox, used only if the CRM can't be opened
  ROOT_FOLDER: '📱 Mind Up App – ملفات العملاء والإيصالات',
  ALLOWED: ['mindupagency249@gmail.com', 'hemoking59@gmail.com'],
  TABS: {
    contact: { name: '📱 التطبيق – العملاء', cols: ['id','code','name','company','phone','email','segment','sector','source','stage','temperature','owner','next_follow_up','do_not_contact','notes','created_at','updated_at'] },
    order:   { name: '📱 التطبيق – الطلبات', cols: ['id','request_id','customer_name','customer_phone','customer_email','product_id','product_name','amount_usd','amount_sdg','region','method','status','receipt_url','source','created_at','updated_at','delivered_at'] },
    payment: { name: '📱 التطبيق – المدفوعات', cols: ['id','order_id','contact_id','paid_on','amount','currency','rate_to_usd','amount_usd','method','receipt_url','status','confirmed_by','notes','created_at'] },
    deal:    { name: '📱 التطبيق – الصفقات', cols: ['id','contact_id','title','product_id','value_usd','stage','expected_close','owner','created_at','updated_at'] }
  }
};

function appRoute_(o) {
  var who = appWho_(o.access_token);
  if (!who) return json_({ ok: false, error: 'not allowed' });
  if (o.action === 'app_mirror') return json_(appMirror_(o.rows || []));
  if (o.action === 'app_file') return json_(appFile_(o));
  if (o.action === 'app_export') return json_(appExport_());
  if (o.action === 'app_deliver') return json_(appDeliver_(o));
  return json_({ ok: false, error: 'unknown action' });
}

/* Dashboard «تأكيد» → the customer gets the product by email (same email as ticking the box in the orders sheet). */
function appDeliver_(o) {
  var em = String(o.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return { ok: false, error: 'no email' };
  var site = 'https://mindupagency249-rgb.github.io/mind-up/';
  var c = { request_id: o.request_id, item: o.item, name: o.name || '', email: em }, subj, opts = { name: (typeof CFG !== 'undefined' && CFG.SENDER_NAME) || 'Mind Up' };
  if (o.item === 'free-booklet') {
    var pdf = site + 'site/assets/free/mindup-owners-guide.pdf';
    subj = 'الكتيب المجاني: دليل أصحاب المشاريع';
    opts.htmlBody = wrap_('<h2 style="margin:0 0 12px">الكتيب المجاني 📘</h2><p>سلام ' + c.name + '،</p><p>ده <b>دليل أصحاب المشاريع</b> اللي طلبتو:</p>' +
      '<p><a style="color:#5EEBA8" href="' + pdf + '">افتح أو نزّل الكتيب</a></p><p>لو عندك أي سؤال كلّمنا في <a href="https://wa.me/249119744949">الواتساب</a>.</p>');
  } else {
    var p = PRODUCTS[o.item] || { name: o.product_name || o.item };
    subj = 'طلبك جاهز: ' + p.name;
    opts.htmlBody = deliverHtml_(c, p);
    if (p.library) opts.attachments = ATTACH_MAIN.map(function (id) { return DriveApp.getFileById(id).getBlob(); });
  }
  GmailApp.sendEmail(em, subj, '', opts);
  // mark the row in the orders sheet as delivered, so ticking its box later does not send it twice
  try {
    if (o.request_id) {
      var sh = sheet_(), last = sh.getLastRow();
      if (last > 1) {
        var ids = sh.getRange(2, 2, last - 1, 1).getValues();
        for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(o.request_id)) {
          sh.getRange(i + 2, 3).setValue('اتسلّم ✅'); sh.getRange(i + 2, 4).setValue(true); sh.getRange(i + 2, 17).setValue(new Date()); break; }
      }
    }
  } catch (x) {}
  return { ok: true };
}

/* Ask Supabase who owns this token; accept only Mind Up owners. Cached 10 minutes per token. */
function appWho_(token) {
  if (!token) return null;
  var cache = CacheService.getScriptCache(), key = 'w_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  var hit = cache.get(key); if (hit) return hit;
  var P = PropertiesService.getScriptProperties(), url = P.getProperty('SUPABASE_URL'), k = P.getProperty('SUPABASE_KEY');
  if (!url || !k) return null;
  var r = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/auth/v1/user', { headers: { apikey: k, Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var email = String(JSON.parse(r.getContentText()).email || '').toLowerCase();
  if (APP_CFG.ALLOWED.indexOf(email) < 0) return null;
  cache.put(key, email, 600);
  return email;
}

function appBook_() {
  try { return SpreadsheetApp.openById(APP_CFG.CRM_ID); } catch (e) { return SpreadsheetApp.openById(APP_CFG.FALLBACK_ID); }
}

/* Upsert each outbox row into its tab by id (column A). Never touches other tabs. */
function appMirror_(rows) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = appBook_(), done = 0, cache = {};
    rows.forEach(function (r) {
      var t = APP_CFG.TABS[r.entity]; if (!t) { done++; return; }
      var c = cache[r.entity];
      if (!c) { var sh0 = appTab_(ss, t), last = sh0.getLastRow();
        c = cache[r.entity] = { sh: sh0, ids: last > 1 ? sh0.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); }) : [] }; }
      var p = r.payload || {}, vals = t.cols.map(function (k) { var v = p[k]; return v === null || v === undefined ? '' : (typeof v === 'object' ? JSON.stringify(v) : v); });
      var i = c.ids.indexOf(String(p.id));
      if (i > -1) c.sh.getRange(i + 2, 1, 1, vals.length).setValues([vals]);
      else { c.sh.appendRow(vals); c.ids.push(String(p.id)); }
      done++;
    });
    return { ok: true, mirrored: done, sheet: ss.getName() };
  } finally { lock.releaseLock(); }
}

function appTab_(ss, t) {
  var sh = ss.getSheetByName(t.name);
  if (!sh) {
    sh = ss.insertSheet(t.name);
    sh.getRange(1, 1, 1, t.cols.length).setValues([t.cols]).setFontWeight('bold').setBackground('#161B3A').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

/* Save a file (receipt / client file) under «📱 Mind Up App…/<folder path>». Returns the Drive link. */
function appFile_(o) {
  if (!o.data || !o.name) return { ok: false, error: 'no file' };
  var bytes = Utilities.base64Decode(o.data);
  if (bytes.length > 15 * 1024 * 1024) return { ok: false, error: 'file too big' };
  var f = appFolder_(APP_CFG.ROOT_FOLDER, null);
  String(o.folder || 'عام').split('/').forEach(function (part) { part = part.trim().slice(0, 80); if (part) f = appFolder_(part, f); });
  var stamp = Utilities.formatDate(new Date(), 'Africa/Khartoum', 'yyyy-MM-dd_HHmm');
  var file = f.createFile(Utilities.newBlob(bytes, o.mime || 'application/octet-stream', stamp + '_' + String(o.name).slice(0, 80)));
  return { ok: true, url: file.getUrl(), id: file.getId() };
}

function appFolder_(name, parent) {
  var it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : (parent ? parent.createFolder(name) : DriveApp.createFolder(name));
}

/* One-time import into the app: raw values of the CRM tabs (read only, nothing is changed). */
function appExport_() {
  var ss = SpreadsheetApp.openById(APP_CFG.CRM_ID), out = { ok: true };
  [['leads', '📋 Leads & Follow-up (Small-Medium-Freelancers)'], ['b2b', 'B2B Accounts (Class A-Medium)'], ['suppression', '🚫 Suppression – ممنوع الإرسال']].forEach(function (t) {
    var sh = ss.getSheetByName(t[1]); out[t[0]] = sh ? sh.getDataRange().getDisplayValues() : [];
  });
  return out;
}
