/**
 * VIA SPOSITO — WEBSITE FORM HANDLER
 * ----------------------------------
 * Receives form submissions from viasposito.com, logs each one to this
 * spreadsheet (one tab per form type + a master log), and emails the lead
 * to the destination inbox with a PDF copy attached.
 *
 * Runs as YOU, so there is no third-party activation step on first submit.
 *
 * Setup: see GOOGLE-SHEET-SETUP.txt
 */

/* ============================ SETTINGS ============================ */

// Where lead notifications are sent.
var NOTIFY_EMAIL = 'joey@smartmarketingg.com';

// Optional: send a copy to the location's own inbox. Leave '' to skip.
var LOCATION_EMAILS = {
  'Colts Neck': '',
  'Old Bridge': '',
  'Red Bank': ''
};

// Brand
var BRAND       = 'Via Sposito';
var BRAND_GREEN = '#4E6A43';
var BRAND_GOLD  = '#C6A15B';

// Master log tab name
var MASTER_TAB = 'All Submissions';

// Columns that always lead every tab
var BASE_HEADERS = ['Submitted', 'Form', 'Location', 'Form ID'];

/* ========================== ENTRY POINTS ========================== */

function doPost(e) {
  try {
    var data = parseBody_(e);
    var result = handleSubmission_(data);
    return json_({ ok: true, row: result.row });
  } catch (err) {
    // Log the failure so nothing is silently lost.
    try { logError_(err, e); } catch (ignored) {}
    return json_({ ok: false, error: String(err) });
  }
}

// Lets you open the /exec URL in a browser to confirm the deployment is live.
function doGet() {
  return HtmlService.createHtmlOutput(
    '<p style="font-family:sans-serif">' + BRAND +
    ' form endpoint is live. Submissions should be sent by POST.</p>'
  );
}

/* ========================= CORE HANDLER =========================== */

function handleSubmission_(data) {
  var formType = String(data.formType || 'Contact').trim();
  var loc      = String(data.location || '').trim();
  var formId   = String(data.formId || '').trim();
  var fields   = data.fields && typeof data.fields === 'object' ? data.fields : {};

  var submitted = data.submittedAt ? new Date(data.submittedAt) : new Date();
  var stamp = Utilities.formatDate(submitted, tz_(), 'yyyy-MM-dd HH:mm:ss');

  var base = {
    'Submitted': stamp,
    'Form': formType,
    'Location': loc,
    'Form ID': formId
  };

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rowNum = writeRow_(ss, MASTER_TAB, base, fields);
  writeRow_(ss, tabNameFor_(formType), base, fields);

  sendEmail_(formType, loc, stamp, fields, data);

  return { row: rowNum };
}

/* ====================== SHEET WRITING ============================= */

function tabNameFor_(formType) {
  var t = formType.toLowerCase();
  if (t.indexOf('private') > -1 || t.indexOf('catering') > -1) return 'Private Events';
  if (t.indexOf('contact') > -1) return 'Contact';
  if (t.indexOf('career') > -1 || t.indexOf('team') > -1) return 'Careers';
  if (t.indexOf('reserv') > -1) return 'Reservations';
  return formType.replace(/[\\\/\[\]\*\?\:]/g, '-').substring(0, 90) || 'Other';
}

function writeRow_(ss, tabName, base, fields) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(BASE_HEADERS.slice());
    styleHeader_(sheet);
  }

  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
                     .map(function (h) { return String(h).trim(); });

  // Ensure the base headers exist (fresh/blank sheet safety).
  BASE_HEADERS.forEach(function (h) {
    if (headers.indexOf(h) === -1) headers.push(h);
  });

  // Add any new field columns we haven't seen before.
  Object.keys(fields).forEach(function (k) {
    var key = String(k).trim();
    if (key && headers.indexOf(key) === -1) headers.push(key);
  });

  if (headers.length > lastCol || sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    styleHeader_(sheet);
  }

  var merged = {};
  Object.keys(base).forEach(function (k) { merged[k] = base[k]; });
  Object.keys(fields).forEach(function (k) { merged[String(k).trim()] = fields[k]; });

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

/* ========================== EMAIL ================================= */

function subjectFor_(formType, loc) {
  var t = formType.toLowerCase();
  var label;
  if (t.indexOf('private') > -1 || t.indexOf('catering') > -1) label = 'Private Event Inquiry';
  else if (t.indexOf('career') > -1 || t.indexOf('team') > -1)  label = 'Careers Application';
  else if (t.indexOf('reserv') > -1)                            label = 'Reservation Request';
  else                                                          label = 'Contact Inquiry';

  return BRAND + (loc ? ' - ' + loc : '') + ' ' + label;
}

function sendEmail_(formType, loc, stamp, fields, data) {
  var subject = subjectFor_(formType, loc);

  var rows = '';
  Object.keys(fields).forEach(function (k) {
    var v = fields[k];
    if (v === '' || v === null || v === undefined) return;
    rows += '<tr>' +
              '<td style="padding:8px 14px;border-bottom:1px solid #eee;color:#666;' +
              'font:12px Helvetica,Arial,sans-serif;text-transform:uppercase;' +
              'letter-spacing:.08em;white-space:nowrap;vertical-align:top">' + esc_(k) + '</td>' +
              '<td style="padding:8px 14px;border-bottom:1px solid #eee;color:#111;' +
              'font:15px Helvetica,Arial,sans-serif">' + esc_(v).replace(/\n/g, '<br>') + '</td>' +
            '</tr>';
  });

  var html =
    '<div style="font:15px Helvetica,Arial,sans-serif;color:#111;max-width:640px">' +
      '<div style="background:' + BRAND_GREEN + ';color:#fff;padding:18px 22px">' +
        '<div style="font-size:12px;letter-spacing:.28em;text-transform:uppercase;' +
        'color:' + BRAND_GOLD + '">' + esc_(BRAND) + (loc ? ' &middot; ' + esc_(loc) : '') + '</div>' +
        '<div style="font-size:22px;margin-top:4px">' + esc_(subject) + '</div>' +
      '</div>' +
      '<p style="color:#666;font-size:13px;margin:16px 22px 4px">Received ' + esc_(stamp) + '</p>' +
      '<table style="border-collapse:collapse;margin:0 22px 20px">' + rows + '</table>' +
      '<p style="color:#999;font-size:12px;margin:0 22px 24px">' +
        'Logged to your Google Sheet CRM. A PDF copy is attached.' +
      '</p>' +
    '</div>';

  var options = {
    htmlBody: html,
    name: BRAND + ' Website',
    attachments: [ pdfFor_(subject, loc, stamp, fields) ]
  };

  var replyTo = findEmail_(fields);
  if (replyTo) options.replyTo = replyTo;

  var to = [NOTIFY_EMAIL];
  if (loc && LOCATION_EMAILS[loc]) to.push(LOCATION_EMAILS[loc]);

  MailApp.sendEmail(Object.assign({ to: to.join(','), subject: subject }, options));
}

function pdfFor_(subject, loc, stamp, fields) {
  var rows = '';
  Object.keys(fields).forEach(function (k) {
    var v = fields[k];
    if (v === '' || v === null || v === undefined) return;
    rows += '<tr>' +
              '<td style="padding:7px 10px;border-bottom:1px solid #ddd;color:#555;' +
              'font-size:10pt;text-transform:uppercase;letter-spacing:.06em;' +
              'white-space:nowrap;vertical-align:top;width:34%">' + esc_(k) + '</td>' +
              '<td style="padding:7px 10px;border-bottom:1px solid #ddd;font-size:11pt">' +
              esc_(v).replace(/\n/g, '<br>') + '</td>' +
            '</tr>';
  });

  var doc =
    '<html><body style="font-family:Helvetica,Arial,sans-serif;color:#111;padding:34px">' +
      '<div style="border-bottom:3px solid ' + BRAND_GREEN + ';padding-bottom:12px;margin-bottom:20px">' +
        '<div style="font-size:9pt;letter-spacing:.3em;text-transform:uppercase;color:' + BRAND_GREEN + '">' +
          esc_(BRAND) + (loc ? ' &middot; ' + esc_(loc) : '') +
        '</div>' +
        '<div style="font-size:19pt;margin-top:5px">' + esc_(subject) + '</div>' +
        '<div style="font-size:9.5pt;color:#777;margin-top:5px">Received ' + esc_(stamp) + '</div>' +
      '</div>' +
      '<table style="border-collapse:collapse;width:100%">' + rows + '</table>' +
      '<p style="margin-top:26px;font-size:8.5pt;color:#999">' +
        'Submitted via the ' + esc_(BRAND) + ' website.' +
      '</p>' +
    '</body></html>';

  var name = subject.replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') + '.pdf';
  return Utilities.newBlob(doc, 'text/html', 'lead.html')
                  .getAs('application/pdf')
                  .setName(name);
}

/* ========================== HELPERS =============================== */

function parseBody_(e) {
  if (!e) return {};
  if (e.postData && e.postData.contents) {
    try { return JSON.parse(e.postData.contents); } catch (err) {}
  }
  // Fallback: plain form-encoded post
  if (e.parameter && Object.keys(e.parameter).length) {
    var p = e.parameter, out = { fields: {} };
    Object.keys(p).forEach(function (k) {
      if (k === 'formType' || k === 'location' || k === 'formId' || k === 'submittedAt') out[k] = p[k];
      else out.fields[k] = p[k];
    });
    return out;
  }
  return {};
}

function findEmail_(fields) {
  var hit = '';
  Object.keys(fields).forEach(function (k) {
    if (hit) return;
    if (/e-?mail/i.test(k) && /@/.test(String(fields[k]))) hit = String(fields[k]).trim();
  });
  return hit;
}

function logError_(err, e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Errors') || ss.insertSheet('Errors');
  if (sheet.getLastRow() === 0) sheet.appendRow(['When', 'Error', 'Raw Body']);
  sheet.appendRow([
    Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm:ss'),
    String(err),
    e && e.postData ? String(e.postData.contents).substring(0, 2000) : ''
  ]);
}

function tz_() {
  try { return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); }
  catch (err) { return 'America/New_York'; }
}

function esc_(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
                       .setMimeType(ContentService.MimeType.JSON);
}

/* ===================== TEST (run this once) ======================= */

/**
 * Run this from the editor to authorize the script and confirm logging.
 * Writes a sample row; does NOT send email.
 */
function testInsert() {
  handleSubmissionNoEmail_({
    formType: 'Private Events',
    location: 'Colts Neck',
    formId: 'private-events-colts-neck',
    submittedAt: new Date().toISOString(),
    fields: {
      'Name': 'Test Guest',
      'Phone': '732-555-0100',
      'Email': 'test@example.com',
      'Event Date': '2026-09-12',
      'Event Time': '18:30',
      'Event Type': 'Birthday',
      'Guests': '24',
      'Preferred Location': 'Colts Neck',
      'Service': 'Private Event',
      'Details': 'Sample submission created by testInsert().'
    }
  });
  SpreadsheetApp.getActiveSpreadsheet().toast('Sample row added.', 'Via Sposito', 5);
}

function handleSubmissionNoEmail_(data) {
  var submitted = data.submittedAt ? new Date(data.submittedAt) : new Date();
  var base = {
    'Submitted': Utilities.formatDate(submitted, tz_(), 'yyyy-MM-dd HH:mm:ss'),
    'Form': data.formType,
    'Location': data.location,
    'Form ID': data.formId
  };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  writeRow_(ss, MASTER_TAB, base, data.fields || {});
  writeRow_(ss, tabNameFor_(data.formType), base, data.fields || {});
}

/**
 * Optional: run once to confirm email + PDF delivery to NOTIFY_EMAIL.
 */
function testEmail() {
  sendEmail_('Private Events', 'Colts Neck',
    Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm:ss'),
    { 'Name': 'Test Guest', 'Email': 'test@example.com', 'Guests': '24' }, {});
}
