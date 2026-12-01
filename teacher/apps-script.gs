/* english-games results backend — paste into Extensions › Apps Script of a Google Sheet.
   Change the two settings below INSIDE APPS SCRIPT ONLY (never commit your real password to GitHub). */

// ===== SETTINGS =====
const TEACHER_PASSWORD = 'change-me';          // you type this on the teacher dashboard
const CLASSES = {                              // class code (what students type) : class name
  'MAPLE10': 'Class 10A',
  'CEDAR11': 'Class 11B'
};
// ====================

const HEAD = ['Time', 'Student', 'Class', 'Game', 'Drill', 'Score', 'Out of', 'Percent', 'Details'];

// Leave SHEET_ID empty if this script was opened from the sheet (Extensions › Apps Script).
const SHEET_ID = '';

function sheet_(name) {
  const ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(name === 'Results' ? HEAD : ['Time', 'Student', 'Class', 'Game']);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold');
  }
  return sh;
}

function classFor_(code) {
  code = String(code || '').trim().toUpperCase();
  for (const k in CLASSES) if (k.toUpperCase() === code) return CLASSES[k];
  return null;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function clean_(s, n) { return String(s == null ? '' : s).replace(/^[=+\-@]/, "'$&").slice(0, n); } // stop formula injection

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Bad request' }); }
  if (d.type === 'teacher') return teacher_(d);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (d.type === 'login') {
      const cls = classFor_(d.code);
      if (!cls) return json_({ ok: false, error: 'That class code is not right. Ask your teacher.' });
      sheet_('Logins').appendRow([new Date(), clean_(d.name, 60), cls, clean_(d.game, 80)]);
      return json_({ ok: true, cls: cls });
    }
    if (d.type === 'results') {
      const rows = [];
      (d.items || []).slice(0, 200).forEach(function (it) {
        const cls = classFor_(it.code);
        if (!cls) return;
        const t = new Date(it.t);
        const score = Number(it.score), total = it.total === '' ? '' : Number(it.total);
        rows.push([isNaN(t) ? new Date() : t, clean_(it.name, 60), cls, clean_(it.game, 80), clean_(it.drill, 80),
          score, total, total ? Math.round(score / total * 100) : '', clean_(it.details, 900)]);
      });
      if (rows.length) {
        const sh = sheet_('Results');
        sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEAD.length).setValues(rows);
      }
      return json_({ ok: true, saved: rows.length });
    }
    return json_({ ok: false, error: 'Unknown request' });
  } finally { lock.releaseLock(); }
}

function doGet() { return json_({ ok: true, message: 'english-games results backend is running' }); }

function teacher_(d) {
  if (String(d.key || '') !== TEACHER_PASSWORD) return json_({ ok: false, error: 'Wrong teacher password' });
  const sh = sheet_('Results');
  const n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, HEAD.length).getValues() : [];
  const lg = sheet_('Logins'), m = lg.getLastRow() - 1;
  const take = Math.min(m, 3000);
  const logins = take > 0 ? lg.getRange(m - take + 2, 1, take, 4).getValues() : [];
  const iso = r => [r[0] instanceof Date ? r[0].toISOString() : r[0]].concat(r.slice(1));
  return json_({ ok: true, rows: rows.map(iso), logins: logins.map(iso), classes: Object.values(CLASSES) });
}
