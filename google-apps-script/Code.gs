/**
 * VIA SPOSITO - WEBSITE FORM HANDLER + CRM BACKEND
 * -------------------------------------------------
 * Receives form submissions from viasposito.com, logs each one to this
 * spreadsheet (one tab per form type + a master log), emails the lead
 * to the destination inbox with a PDF copy attached, and serves the
 * built-in CRM at viasposito.com/admin (passwordless sign-in).
 *
 * Runs as YOU, so there is no third-party activation step on first submit.
 *
 * Everything the old script did still works exactly the same way:
 *   - "All Submissions" master tab + one tab per form, newest row on top
 *   - Branded notification email to NOTIFY_EMAIL with PDF attached
 *   - "Errors" tab if anything ever fails
 * New in this version:
 *   - CRM columns on the master tab: ID, Status, Notes, Resume, Page
 *   - Spam honeypot, formula-injection protection, field length caps
 *   - Resume uploads (PDF/Word under 10MB) saved to a private Drive folder
 *   - Passwordless sign-in for the CRM (ADMIN_EMAILS only)
 *
 * After ANY edit: Deploy -> Manage deployments -> Edit -> Version: New version.
 */

/* ============================ SETTINGS ============================ */

// Where lead notifications are sent (unchanged).
var RECIPIENT    = 'viasposito@gmail.com';
var NOTIFY_EMAIL = RECIPIENT;

// Optional: send a copy to the location's own inbox. Leave '' to skip.
var LOCATION_EMAILS = {
  'Colts Neck': '',
  'Old Bridge': '',
  'Red Bank': ''
};

// Who may sign in to the CRM at /admin (lowercase).
var ADMIN_EMAILS = [
  'joey@smartmarketingg.com',
  'info@smartmarketingg.com',
  'viasposito@gmail.com'
];

// Sites allowed to request sign-in links. Cloudflare Pages previews
// (*.PAGES_PROJECT.pages.dev) are allowed automatically.
var SITE_ORIGINS  = ['https://viasposito.com', 'https://www.viasposito.com'];
var PAGES_PROJECT = 'via-sposito';

// Brand
var BRAND        = 'Via Sposito';
var BRAND_GREEN  = '#4E6A43';
var BRAND_GOLD   = '#C6A15B';
var BRAND_DARK   = '#14110D';
var BRAND_RED    = '#B23A2E';
var SITE_URL     = 'https://viasposito.com';
var LOGO_URL     = SITE_URL + '/assets/logo-color.png';
var CRM_URL      = SITE_URL + '/admin';
var ADDRESSES = {
  'Colts Neck': '323 Route 34, Colts Neck, NJ 07722',
  'Old Bridge': 'Old Bridge, NJ',
  'Red Bank':   'Red Bank, NJ'
};

// Sheet + Drive
var MASTER_TAB         = 'All Submissions';
var RESUME_FOLDER_NAME = 'Via Sposito - Resumes (private)';
var BASE_HEADERS       = ['Submitted', 'Form', 'Location', 'Form ID'];
var CRM_HEADERS        = ['ID', 'Status', 'Notes', 'Resume', 'Resume Name', 'Page'];
var STATUSES           = ['New', 'Contacted', 'Scheduled', 'Won', 'Closed'];

// Limits
var MAX_FIELD_LEN   = 2000;
var MAX_MESSAGE_LEN = 10000;
var MAX_RESUME_MB   = 10;
var LINK_TTL_SEC    = 15 * 60;
var SESSION_HOURS   = 12;
var REMEMBER_DAYS   = 30;
var RATE_LIMIT      = 5;          // sign-in link requests
var RATE_WINDOW_SEC = 15 * 60;    // per this window

/* ========================== ENTRY POINTS ========================== */

function doPost(e) {
  var data;
  try {
    data = parseBody_(e);
    if (data.action) return json_(handleAdmin_(data));
    var result = handleSubmission_(data);
    return json_({ ok: true, row: result.row, id: result.id });
  } catch (err) {
    try { logError_(err, e); } catch (ignored) {}
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

// Lets you open the /exec URL in a browser to confirm the deployment is live.
function doGet() {
  return HtmlService.createHtmlOutput(
    '<p style="font-family:sans-serif">' + BRAND +
    ' form endpoint is live. Submissions should be sent by POST.</p>'
  );
}

/* ========================= FORM HANDLER =========================== */

function handleSubmission_(data) {
  // Honeypot: bots fill the hidden "website" field. Pretend success.
  if (data.website && String(data.website).trim() !== '') {
    return { row: 0, id: '', spam: true };
  }

  var formType = clean_(data.formType || 'Contact', 80);
  var loc      = clean_(data.location || '', 80);
  var formId   = clean_(data.formId || '', 120);
  var page     = clean_(data.pageUrl || data.page || '', 500);
  var id       = /^[a-zA-Z0-9_-]{6,64}$/.test(String(data.id || '')) ? String(data.id) : Utilities.getUuid();
  var rawFields = data.fields && typeof data.fields === 'object' ? data.fields : {};

  var fields = {};
  Object.keys(rawFields).forEach(function (k) {
    var key = clean_(k, 80);
    if (!key) return;
    var isLong = /message|details|about|tell us/i.test(key);
    fields[key] = sanitize_(clean_(rawFields[k], isLong ? MAX_MESSAGE_LEN : MAX_FIELD_LEN));
  });

  var email = findEmail_(fields);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new Error('Invalid email address');
  }

  var resume = saveResume_(data);

  var submitted = data.submittedAt ? new Date(data.submittedAt) : new Date();
  if (isNaN(submitted.getTime())) submitted = new Date();
  var stamp = Utilities.formatDate(submitted, tz_(), 'yyyy-MM-dd HH:mm:ss');

  var base = { 'Submitted': stamp, 'Form': formType, 'Location': loc, 'Form ID': formId };
  var crm  = { 'ID': id, 'Status': 'New', 'Notes': '[]', 'Resume': resume.url, 'Resume Name': resume.name, 'Page': page };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var rowNum;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    rowNum = writeRow_(ss, MASTER_TAB, base, fields, crm);
    writeRow_(ss, tabNameFor_(formType), base, fields, { 'ID': id, 'Resume': resume.url, 'Page': page });
  } finally {
    lock.releaseLock();
  }

  sendEmail_(formType, loc, stamp, fields, { resume: resume, page: page, id: id });
  return { row: rowNum, id: id };
}

/* ====================== SHEET WRITING ============================= */

function tabNameFor_(formType) {
  var t = String(formType).toLowerCase();
  if (t.indexOf('private') > -1 || t.indexOf('catering') > -1) return 'Private Events';
  if (t.indexOf('contact') > -1) return 'Contact';
  if (t.indexOf('career') > -1 || t.indexOf('team') > -1) return 'Careers';
  if (t.indexOf('reserv') > -1) return 'Reservations';
  return formType.replace(/[\\\/\[\]\*\?\:]/g, '-').substring(0, 90) || 'Other';
}

function headersOf_(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
}

function writeRow_(ss, tabName, base, fields, extra) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(BASE_HEADERS.slice());
    styleHeader_(sheet);
  }
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = headersOf_(sheet);

  BASE_HEADERS.forEach(function (h) { if (headers.indexOf(h) === -1) headers.push(h); });
  Object.keys(fields).forEach(function (k) {
    var key = String(k).trim();
    if (key && headers.indexOf(key) === -1) headers.push(key);
  });
  Object.keys(extra || {}).forEach(function (k) { if (headers.indexOf(k) === -1) headers.push(k); });

  if (headers.length > lastCol || sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    styleHeader_(sheet);
  }

  var merged = {};
  Object.keys(base).forEach(function (k) { merged[k] = base[k]; });
  Object.keys(fields).forEach(function (k) { merged[String(k).trim()] = fields[k]; });
  Object.keys(extra || {}).forEach(function (k) { merged[k] = extra[k]; });

  var row = headers.map(function (h) {
    var v = merged[h];
    return (v === undefined || v === null) ? '' : v;
  });

  // Newest on top, directly under the header.
  sheet.insertRowAfter(1);
  sheet.getRange(2, 1, 1, row.length).setValues([row]);
  return 2;
}

function styleHeader_(sheet) {
  var cols = Math.max(sheet.getLastColumn(), 1);
  sheet.getRange(1, 1, 1, cols)
       .setBackground(BRAND_GREEN)
       .setFontColor('#FFFFFF')
       .setFontWeight('bold')
       .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 30);
  if (sheet.getFrozenRows() < 1) sheet.setFrozenRows(1);
}

/* ========================== RESUMES =============================== */

function saveResume_(data) {
  var out = { url: '', name: '', blob: null };
  if (!data.resumeData) return out;
  var name = clean_(data.resumeName || 'resume', 120).replace(/[\\\/:*?"<>|]/g, '-');
  var ext  = (name.match(/\.(pdf|docx?)$/i) || [''])[0].toLowerCase();
  if (!ext) throw new Error('Resume must be a PDF or Word document');
  var mime = ext === '.pdf' ? 'application/pdf'
           : ext === '.doc' ? 'application/msword'
           : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var bytes;
  try { bytes = Utilities.base64Decode(String(data.resumeData).replace(/\s/g, '')); }
  catch (err) { throw new Error('Resume upload was not readable'); }
  if (bytes.length > MAX_RESUME_MB * 1024 * 1024) throw new Error('Resume must be under ' + MAX_RESUME_MB + 'MB');
  var blob = Utilities.newBlob(bytes, mime, name);
  var folder = resumeFolder_();
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  out.url = file.getUrl();
  out.name = name;
  out.blob = blob;
  return out;
}

function resumeFolder_() {
  var it = DriveApp.getFoldersByName(RESUME_FOLDER_NAME);
  if (it.hasNext()) return it.next();
  var f = DriveApp.createFolder(RESUME_FOLDER_NAME);
  f.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return f;
}

/* ========================== EMAIL ================================= */

function formLabel_(formType) {
  var t = String(formType).toLowerCase();
  if (t.indexOf('private') > -1 || t.indexOf('catering') > -1) return 'Private Event Inquiry';
  if (t.indexOf('career') > -1 || t.indexOf('team') > -1)     return 'Careers Application';
  if (t.indexOf('reserv') > -1)                               return 'Reservation Request';
  return 'Contact Inquiry';
}

function subjectFor_(formType, loc, name) {
  var s = BRAND + ' - ' + formLabel_(formType);
  if (name) s += ' - ' + name;
  else if (loc) s += ' - ' + loc;
  return s;
}

function sendEmail_(formType, loc, stamp, fields, meta) {
  meta = meta || {};
  var name    = findName_(fields);
  var first   = name ? name.split(/\s+/)[0] : 'there';
  var replyTo = findEmail_(fields);
  var subject = subjectFor_(formType, loc, name);
  var label   = formLabel_(formType);
  var address = ADDRESSES[loc] || ADDRESSES['Colts Neck'];
  var F = 'font-family:Georgia,&quot;Times New Roman&quot;,serif;';
  var S = 'font-family:Helvetica,Arial,sans-serif;';

  var rows = '';
  var msgKey = '';
  Object.keys(fields).forEach(function (k) {
    var v = fields[k];
    if (v === '' || v === null || v === undefined) return;
    if (!msgKey && /message|details|about|tell us/i.test(k)) { msgKey = k; return; }
    var shown = esc_(v);
    if (/e-?mail/i.test(k) && /@/.test(v)) shown = '<a href="mailto:' + esc_(v) + '" style="color:' + BRAND_GREEN + ';text-decoration:none">' + esc_(v) + '</a>';
    else if (/phone/i.test(k)) shown = '<a href="tel:' + esc_(String(v).replace(/[^\d+]/g, '')) + '" style="color:' + BRAND_GREEN + ';text-decoration:none">' + esc_(v) + '</a>';
    rows += '<tr>' +
      '<td width="34%" style="padding:9px 14px;border-bottom:1px solid #ece6d8;color:#8f8674;' + S + 'font-size:11px;text-transform:uppercase;letter-spacing:.12em;vertical-align:top">' + esc_(k) + '</td>' +
      '<td style="padding:9px 14px;border-bottom:1px solid #ece6d8;color:#14110D;' + S + 'font-size:15px">' + shown + '</td>' +
    '</tr>';
  });
  if (meta.resume && meta.resume.name) {
    rows += '<tr><td style="padding:9px 14px;border-bottom:1px solid #ece6d8;color:#8f8674;' + S + 'font-size:11px;text-transform:uppercase;letter-spacing:.12em">Resume</td>' +
      '<td style="padding:9px 14px;border-bottom:1px solid #ece6d8;' + S + 'font-size:15px"><a href="' + esc_(meta.resume.url) + '" style="color:' + BRAND_GREEN + '">' + esc_(meta.resume.name) + '</a> (also attached)</td></tr>';
  }

  var messageBox = msgKey ?
    '<tr><td style="padding:18px 22px 0">' +
      '<div style="' + S + 'font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8f8674;margin-bottom:8px">' + esc_(msgKey) + '</div>' +
      '<table width="100%" cellpadding="0" cellspacing="0" bgcolor="#F7F3EA" style="background:#F7F3EA;border-left:3px solid ' + BRAND_GOLD + '"><tr><td style="padding:14px 16px;' + S + 'font-size:15px;line-height:1.55;color:#14110D">' + esc_(fields[msgKey]).replace(/\n/g, '<br>') + '</td></tr></table>' +
    '</td></tr>' : '';

  var buttons = '<table cellpadding="0" cellspacing="0"><tr>' +
    (replyTo ? '<td bgcolor="' + BRAND_GREEN + '" style="background:' + BRAND_GREEN + '"><a href="mailto:' + esc_(replyTo) + '?subject=' + encodeURIComponent('Re: ' + label + ' - ' + BRAND) + '" style="display:inline-block;padding:13px 22px;color:#ffffff;' + S + 'font-size:12px;letter-spacing:.12em;text-transform:uppercase;text-decoration:none">Reply to ' + esc_(first) + '</a></td><td width="10"></td>' : '') +
    '<td style="border:1px solid ' + BRAND_GOLD + '"><a href="' + CRM_URL + '" style="display:inline-block;padding:12px 22px;color:' + BRAND_DARK + ';' + S + 'font-size:12px;letter-spacing:.12em;text-transform:uppercase;text-decoration:none">Open CRM</a></td>' +
  '</tr></table>';

  var html =
    '<table width="100%" cellpadding="0" cellspacing="0" bgcolor="#EFEBE2" style="background:#EFEBE2;padding:24px 0"><tr><td align="center">' +
    '<table width="640" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="background:#ffffff;max-width:640px;width:100%">' +
      '<tr><td bgcolor="' + BRAND_DARK + '" style="background:' + BRAND_DARK + ';padding:26px 22px 22px;text-align:center">' +
        '<img src="' + LOGO_URL + '" alt="' + esc_(BRAND) + '" height="44" style="height:44px;display:block;margin:0 auto 10px">' +
        '<div style="' + S + 'font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:' + BRAND_GOLD + '">' + esc_(label) + (loc ? ' &middot; ' + esc_(loc) : '') + '</div>' +
      '</td></tr>' +
      '<tr><td style="height:4px;background:linear-gradient(90deg,' + BRAND_GREEN + ' 0 33%,#ffffff 33% 66%,' + BRAND_RED + ' 66%)" bgcolor="' + BRAND_GREEN + '"></td></tr>' +
      '<tr><td style="padding:26px 22px 6px">' +
        '<div style="' + F + 'font-size:32px;line-height:1.1;color:' + BRAND_DARK + '">' + esc_(name || label) + '</div>' +
        '<div style="' + S + 'font-size:12px;color:#8f8674;margin-top:6px">Received ' + esc_(stamp) + (meta.page ? ' &middot; <a href="' + esc_(meta.page) + '" style="color:#8f8674">' + esc_(pagePath_(meta.page)) + '</a>' : '') + '</div>' +
      '</td></tr>' +
      '<tr><td style="padding:12px 8px 0"><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">' + rows + '</table></td></tr>' +
      messageBox +
      '<tr><td style="padding:24px 22px 8px">' + buttons + '</td></tr>' +
      '<tr><td style="padding:12px 22px 26px;' + S + 'font-size:12px;color:#8f8674;line-height:1.6">' +
        'Logged to your Google Sheet and the website CRM. A PDF copy is attached.<br>' +
        '<span style="color:' + BRAND_DARK + '">' + esc_(BRAND) + '</span> &middot; ' + esc_(address) + ' &middot; <a href="' + SITE_URL + '" style="color:#8f8674">viasposito.com</a>' +
      '</td></tr>' +
    '</table></td></tr></table>';

  var attachments = [ pdfFor_(subject, loc, stamp, fields, label) ];
  if (meta.resume && meta.resume.blob) attachments.push(meta.resume.blob);

  var options = { htmlBody: html, name: BRAND + ' Website', attachments: attachments };
  if (replyTo) options.replyTo = replyTo;

  var to = [NOTIFY_EMAIL];
  if (loc && LOCATION_EMAILS[loc]) to.push(LOCATION_EMAILS[loc]);

  MailApp.sendEmail(Object.assign({ to: to.join(','), subject: subject }, options));
}

function pdfFor_(subject, loc, stamp, fields, label) {
  var rows = '';
  Object.keys(fields).forEach(function (k) {
    var v = fields[k];
    if (v === '' || v === null || v === undefined) return;
    rows += '<tr>' +
      '<td style="padding:7px 10px;border-bottom:1px solid #ddd;color:#555;font-size:10pt;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap;vertical-align:top;width:34%">' + esc_(k) + '</td>' +
      '<td style="padding:7px 10px;border-bottom:1px solid #ddd;font-size:11pt">' + esc_(v).replace(/\n/g, '<br>') + '</td>' +
    '</tr>';
  });
  var doc =
    '<html><body style="font-family:Helvetica,Arial,sans-serif;color:#111;padding:34px;background:#fff">' +
      '<div style="border-bottom:3px solid ' + BRAND_GREEN + ';padding-bottom:12px;margin-bottom:20px">' +
        '<div style="font-size:9pt;letter-spacing:.3em;text-transform:uppercase;color:' + BRAND_GREEN + '">' + esc_(BRAND) + (loc ? ' &middot; ' + esc_(loc) : '') + '</div>' +
        '<div style="font-size:19pt;margin-top:5px">' + esc_(label || subject) + '</div>' +
        '<div style="font-size:9.5pt;color:#777;margin-top:5px">Received ' + esc_(stamp) + '</div>' +
      '</div>' +
      '<table style="border-collapse:collapse;width:100%">' + rows + '</table>' +
      '<p style="margin-top:26px;font-size:8.5pt;color:#999">Submitted via the ' + esc_(BRAND) + ' website.</p>' +
    '</body></html>';
  var name = subject.replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') + '.pdf';
  return Utilities.newBlob(doc, 'text/html', 'lead.html').getAs('application/pdf').setName(name);
}

/* ===================== CRM: ADMIN ACTIONS ========================= */

function handleAdmin_(data) {
  var action = String(data.action || '');
  if (action === 'requestLink') return requestLink_(data);
  if (action === 'redeem')      return redeem_(data);
  if (action === 'logout')      return logout_(data);

  var sess = requireSession_(data.token);
  if (action === 'list')   return { ok: true, records: listRecords_(), email: sess.email };
  if (action === 'update') return updateRecord_(data);
  if (action === 'delete') return deleteRecord_(data);
  throw new Error('Unknown action');
}

function genericLinkReply_() {
  return { ok: true, message: 'If that email is approved, a sign-in link is on its way.' };
}

function requestLink_(data) {
  var email  = String(data.email || '').trim().toLowerCase();
  var origin = String(data.origin || '').trim().replace(/\/+$/, '');
  var remember = data.remember === '1' || data.remember === 'true' || data.remember === true;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { log_('requestLink refused: bad email format'); return genericLinkReply_(); }
  if (!originAllowed_(origin)) { log_('requestLink refused: origin not approved: ' + origin); return genericLinkReply_(); }
  if (ADMIN_EMAILS.map(function (a) { return a.toLowerCase(); }).indexOf(email) === -1) { log_('requestLink refused: email not approved: ' + email); return genericLinkReply_(); }

  var cache = CacheService.getScriptCache();
  var rlKey = 'rl:' + email;
  var count = Number(cache.get(rlKey) || 0);
  if (count >= RATE_LIMIT) { log_('requestLink refused: rate limit for ' + email); return genericLinkReply_(); }
  cache.put(rlKey, String(count + 1), RATE_WINDOW_SEC);

  var token = randomToken_(32);
  cache.put('link:' + token, JSON.stringify({ email: email, remember: remember, origin: origin }), LINK_TTL_SEC);

  var link = origin + '/admin#t=' + token;
  var S = 'font-family:Helvetica,Arial,sans-serif;';
  var html =
    '<table width="100%" cellpadding="0" cellspacing="0" bgcolor="#EFEBE2" style="background:#EFEBE2;padding:24px 0"><tr><td align="center">' +
    '<table width="520" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="background:#ffffff;max-width:520px;width:100%">' +
      '<tr><td bgcolor="' + BRAND_DARK + '" style="background:' + BRAND_DARK + ';padding:24px;text-align:center"><img src="' + LOGO_URL + '" alt="' + BRAND + '" height="40" style="height:40px;display:block;margin:0 auto 8px"><div style="' + S + 'font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:' + BRAND_GOLD + '">CRM sign-in</div></td></tr>' +
      '<tr><td style="padding:28px 26px 10px;' + S + 'font-size:15px;line-height:1.6;color:' + BRAND_DARK + '">Here is your one-time sign-in link for the ' + BRAND + ' CRM. It expires in 15 minutes and can be used once.' +
        (remember ? '<br><span style="color:#8f8674;font-size:13px">You chose to stay signed in on this device for 30 days.</span>' : '') + '</td></tr>' +
      '<tr><td style="padding:10px 26px 26px"><table cellpadding="0" cellspacing="0"><tr><td bgcolor="' + BRAND_GREEN + '" style="background:' + BRAND_GREEN + '"><a href="' + link + '" style="display:inline-block;padding:14px 24px;color:#ffffff;' + S + 'font-size:12px;letter-spacing:.12em;text-transform:uppercase;text-decoration:none">Sign in to the CRM</a></td></tr></table>' +
        '<p style="' + S + 'font-size:12px;color:#8f8674;margin-top:16px;line-height:1.6">If the button does not work, copy this address into your browser:<br><a href="' + link + '" style="color:' + BRAND_GREEN + ';word-break:break-all">' + link + '</a></p>' +
        '<p style="' + S + 'font-size:12px;color:#8f8674;margin-top:12px">If you did not request this, you can ignore this email.</p></td></tr>' +
    '</table></td></tr></table>';

  MailApp.sendEmail({ to: email, subject: BRAND + ' CRM - your sign-in link', htmlBody: html, name: BRAND + ' Website' });
  log_('requestLink sent to ' + email + ' from ' + origin);
  return genericLinkReply_();
}

function originAllowed_(origin) {
  if (!origin) return false;
  if (SITE_ORIGINS.indexOf(origin) > -1) return true;
  var re = new RegExp('^https://([a-z0-9-]+\\.)?' + PAGES_PROJECT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.pages\\.dev$', 'i');
  return re.test(origin);
}

function redeem_(data) {
  var t = String(data.t || '');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(t)) throw new Error('This sign-in link is invalid.');
  var cache = CacheService.getScriptCache();
  var raw = cache.get('link:' + t);
  if (!raw) throw new Error('This sign-in link has expired or was already used. Request a new one.');
  cache.remove('link:' + t);
  var info = JSON.parse(raw);

  var token = randomToken_(32);
  var hours = info.remember ? REMEMBER_DAYS * 24 : SESSION_HOURS;
  var exp = Date.now() + hours * 3600 * 1000;
  var props = PropertiesService.getScriptProperties();
  pruneSessions_(props);
  props.setProperty('sess:' + sha256_(token), JSON.stringify({ email: info.email, exp: exp, remember: !!info.remember }));
  log_('session created for ' + info.email);
  return { ok: true, token: token, email: info.email, exp: exp, remember: !!info.remember };
}

function requireSession_(token) {
  token = String(token || '');
  if (!token) throw Object.assign(new Error('Not signed in'), { code: 'NOAUTH' });
  var props = PropertiesService.getScriptProperties();
  var raw = props.getProperty('sess:' + sha256_(token));
  if (!raw) throw new Error('Your session has ended. Sign in again.');
  var s = JSON.parse(raw);
  if (!s.exp || s.exp < Date.now()) { props.deleteProperty('sess:' + sha256_(token)); throw new Error('Your session has expired. Sign in again.'); }
  return s;
}

function logout_(data) {
  var token = String(data.token || '');
  if (token) PropertiesService.getScriptProperties().deleteProperty('sess:' + sha256_(token));
  return { ok: true };
}

function pruneSessions_(props) {
  var all = props.getProperties(), now = Date.now();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('sess:') !== 0) return;
    try { if (JSON.parse(all[k]).exp < now) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); }
  });
}

/* ===================== CRM: RECORDS =============================== */

function masterSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(MASTER_TAB);
  if (!sheet) { sheet = ss.insertSheet(MASTER_TAB); sheet.appendRow(BASE_HEADERS.concat(CRM_HEADERS)); styleHeader_(sheet); }
  var headers = headersOf_(sheet);
  var missing = CRM_HEADERS.filter(function (h) { return headers.indexOf(h) === -1; });
  if (missing.length) {
    headers = headers.concat(missing);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    styleHeader_(sheet);
  }
  return { sheet: sheet, headers: headers };
}

function listRecords_() {
  var m = masterSheet_(), sheet = m.sheet, H = m.headers;
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var values = sheet.getRange(2, 1, last - 1, H.length).getValues();
  var idCol = H.indexOf('ID'), stCol = H.indexOf('Status');
  var backfill = false;
  var meta = { 'Submitted': 1, 'Form': 1, 'Location': 1, 'Form ID': 1, 'ID': 1, 'Status': 1, 'Notes': 1, 'Resume': 1, 'Resume Name': 1, 'Page': 1 };
  var out = values.map(function (row, i) {
    var get = function (h) { var c = H.indexOf(h); return c > -1 ? row[c] : ''; };
    var id = String(get('ID') || '');
    if (!id) { id = Utilities.getUuid(); values[i][idCol] = id; backfill = true; }
    var status = String(get('Status') || '');
    if (STATUSES.indexOf(status) === -1) { status = 'New'; if (stCol > -1) { values[i][stCol] = status; backfill = true; } }
    var fields = {};
    H.forEach(function (h, c) { if (!meta[h] && h && row[c] !== '' && row[c] !== null) fields[h] = String(row[c]); });
    var sub = get('Submitted');
    var iso = sub instanceof Date ? sub.toISOString() : toIso_(String(sub));
    return {
      id: id, submittedAt: iso, formType: String(get('Form') || ''), location: String(get('Location') || ''), formId: String(get('Form ID') || ''),
      status: status, notes: String(get('Notes') || '[]'), resumeUrl: String(get('Resume') || ''), resumeName: String(get('Resume Name') || ''), page: String(get('Page') || ''), fields: fields
    };
  });
  if (backfill) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(10000)) {
      try { sheet.getRange(2, 1, values.length, H.length).setValues(values); } finally { lock.releaseLock(); }
    }
  }
  return out;
}

function findRow_(sheet, H, id) {
  var idCol = H.indexOf('ID');
  if (idCol === -1) return -1;
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var ids = sheet.getRange(2, idCol + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return -1;
}

function updateRecord_(data) {
  var id = String(data.id || '');
  if (!id) throw new Error('Missing id');
  var patch = {};
  if (data.status !== undefined) {
    if (STATUSES.indexOf(String(data.status)) === -1) throw new Error('Unknown status');
    patch['Status'] = String(data.status);
  }
  if (data.notes !== undefined) {
    var notes;
    try { notes = JSON.parse(String(data.notes)); } catch (e) { throw new Error('Notes must be valid JSON'); }
    if (!Array.isArray(notes)) throw new Error('Notes must be a list');
    notes = notes.slice(-200).map(function (n) {
      return { at: toIso_(String(n && n.at || new Date().toISOString())), text: sanitize_(clean_(n && n.text || '', 4000)) };
    }).filter(function (n) { return n.text; });
    patch['Notes'] = JSON.stringify(notes);
  }
  if (data.location !== undefined) {
    var loc = clean_(data.location, 80);
    if (loc !== '' && ['Colts Neck', 'Old Bridge', 'Red Bank'].indexOf(loc) === -1) throw new Error('Unknown location');
    patch['Location'] = loc;
  }
  if (!Object.keys(patch).length) return { ok: true };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var m = masterSheet_(), r = findRow_(m.sheet, m.headers, id);
    if (r === -1) throw new Error('Record not found');
    Object.keys(patch).forEach(function (h) { m.sheet.getRange(r, m.headers.indexOf(h) + 1).setValue(patch[h]); });
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function deleteRecord_(data) {
  var id = String(data.id || '');
  if (!id) throw new Error('Missing id');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var m = masterSheet_(), r = findRow_(m.sheet, m.headers, id);
    if (r === -1) throw new Error('Record not found');
    m.sheet.deleteRow(r);
    // Also remove from the per-form tab when it carries the same ID.
    ss.getSheets().forEach(function (sh) {
      if (sh.getName() === MASTER_TAB || sh.getName() === 'Errors') return;
      var H = headersOf_(sh), rr = findRow_(sh, H, id);
      if (rr > -1) sh.deleteRow(rr);
    });
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* ========================== HELPERS =============================== */

function parseBody_(e) {
  if (!e) return {};
  var out = null;
  if (e.postData && e.postData.contents) {
    var ct = String(e.postData.type || '');
    if (ct.indexOf('json') > -1 || ct.indexOf('text/plain') > -1 || /^\s*\{/.test(e.postData.contents)) {
      try { out = JSON.parse(e.postData.contents); } catch (err) {}
    }
  }
  if (out) return out;
  if (e.parameter && Object.keys(e.parameter).length) {
    var p = e.parameter;
    out = { fields: {} };
    var meta = { formType: 1, location: 1, formId: 1, submittedAt: 1, pageUrl: 1, page: 1, id: 1, website: 1, action: 1, token: 1, t: 1, email: 1, remember: 1, origin: 1, status: 1, notes: 1, resumeName: 1, resumeType: 1, resumeData: 1 };
    Object.keys(p).forEach(function (k) {
      if (meta[k]) out[k] = p[k];
      else out.fields[k] = p[k];
    });
    // Admin actions carry an email field too; do not treat it as a form field.
    if (!out.action && out.email !== undefined) { out.fields['Email'] = out.email; delete out.email; }
    return out;
  }
  return {};
}

function clean_(v, max) {
  var s = String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  return s.length > max ? s.substring(0, max) : s;
}

// Neutralize spreadsheet formula injection.
function sanitize_(s) {
  s = String(s || '');
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function findEmail_(fields) {
  var hit = '';
  Object.keys(fields).forEach(function (k) {
    if (hit) return;
    if (/e-?mail/i.test(k) && /@/.test(String(fields[k]))) hit = String(fields[k]).trim();
  });
  return hit;
}

function findName_(fields) {
  var hit = '';
  Object.keys(fields).forEach(function (k) {
    if (hit) return;
    if (/^(full ?)?name$/i.test(k) && String(fields[k]).trim()) hit = String(fields[k]).trim().replace(/^'/, '');
  });
  return hit;
}

function pagePath_(u) { try { return u.replace(/^https?:\/\/[^\/]+/, '') || '/'; } catch (e) { return u; } }

function toIso_(s) {
  if (!s) return '';
  var d = new Date(s);
  if (isNaN(d.getTime())) {
    // "yyyy-MM-dd HH:mm:ss" written in the spreadsheet time zone.
    var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s);
    if (m) d = new Date(Utilities.formatDate(new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6]), tz_(), "yyyy-MM-dd'T'HH:mm:ssXXX"));
  }
  return isNaN(d.getTime()) ? '' : d.toISOString();
}

function randomToken_(bytes) {
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var out = '';
  var u = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  for (var i = 0; i < bytes; i++) {
    var n = (parseInt(u.substr((i * 2) % u.length, 2), 16) + Math.floor(Math.random() * 256)) % chars.length;
    out += chars.charAt(n);
  }
  return out;
}

function sha256_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

function log_(msg) { try { console.log(msg); } catch (e) {} }

function logError_(err, e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Errors') || ss.insertSheet('Errors');
  if (sheet.getLastRow() === 0) sheet.appendRow(['When', 'Error', 'Raw Body']);
  var body = '';
  try { body = e && e.postData ? String(e.postData.contents).replace(/resumeData=[^&]*/, 'resumeData=[omitted]').substring(0, 2000) : ''; } catch (x) {}
  sheet.appendRow([Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm:ss'), String(err && err.stack ? err.stack : err), body]);
}

function tz_() {
  try { return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); }
  catch (err) { return 'America/New_York'; }
}

function esc_(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
                       .setMimeType(ContentService.MimeType.JSON);
}

/* ===================== MAINTENANCE (run from the editor) ========== */

/** Ends every CRM session on every device. */
function signOutEverywhere() {
  var props = PropertiesService.getScriptProperties();
  Object.keys(props.getProperties()).forEach(function (k) { if (k.indexOf('sess:') === 0) props.deleteProperty(k); });
  log_('All CRM sessions ended.');
}

/** Emails a real sign-in link to the first approved admin, to confirm email works. */
function sendTestSignInLink() {
  var r = requestLink_({ email: ADMIN_EMAILS[0], origin: SITE_ORIGINS[0], remember: '0' });
  log_('Test link requested for ' + ADMIN_EMAILS[0] + ': ' + JSON.stringify(r));
}

/** Clears the sign-in rate limits for all approved admins. */
function resetSignInLimits() {
  var cache = CacheService.getScriptCache();
  ADMIN_EMAILS.forEach(function (a) { cache.remove('rl:' + a.toLowerCase()); });
  log_('Sign-in limits reset.');
}

/* ===================== TEST (run this once) ======================= */

/** Authorizes the script and writes a sample row. Does NOT send email. */
function testInsert() {
  handleSubmissionNoEmail_({
    formType: 'Private Events', location: 'Colts Neck', formId: 'private-events-colts-neck', submittedAt: new Date().toISOString(),
    fields: { 'Name': 'Test Guest', 'Phone': '732-555-0100', 'Email': 'test@example.com', 'Event Date': '2026-09-12', 'Event Time': '18:30', 'Event Type': 'Birthday', 'Guests': '24', 'Preferred Location': 'Colts Neck', 'Service': 'Private Event', 'Details': 'Sample submission created by testInsert().' }
  });
  SpreadsheetApp.getActiveSpreadsheet().toast('Sample row added.', 'Via Sposito', 5);
}

function handleSubmissionNoEmail_(data) {
  var submitted = data.submittedAt ? new Date(data.submittedAt) : new Date();
  var base = { 'Submitted': Utilities.formatDate(submitted, tz_(), 'yyyy-MM-dd HH:mm:ss'), 'Form': data.formType, 'Location': data.location, 'Form ID': data.formId };
  var id = Utilities.getUuid();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  writeRow_(ss, MASTER_TAB, base, data.fields || {}, { 'ID': id, 'Status': 'New', 'Notes': '[]', 'Resume': '', 'Resume Name': '', 'Page': '' });
  writeRow_(ss, tabNameFor_(data.formType), base, data.fields || {}, { 'ID': id });
}

/** Confirms email + PDF delivery to NOTIFY_EMAIL. */
function testEmail() {
  sendEmail_('Private Events', 'Colts Neck',
    Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm:ss'),
    { 'Name': 'Test Guest', 'Email': 'test@example.com', 'Phone': '732-555-0100', 'Guests': '24', 'Details': 'This is a test of the branded notification email.' }, { page: SITE_URL + '/catering-private-events/colts-neck' });
}
