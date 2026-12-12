// Google Apps Script for Mum's Kitchen Sheet sync.
// Paste this into the Google Sheet (Extensions > Apps Script), change KEY, then
// Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
// This file is NOT loaded by the app; it only lives in the repo so it can be copied.

const KEY = 'change-me'; // the password you also enter in the app under Backup > Google Sheet sync

function doPost(e) {
  const reply = text => ContentService.createTextOutput(text);
  let o;
  try {
    o = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply('error: bad request');
  }
  if (o.key !== KEY) return reply('error: wrong password');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Order ID', 'Date', 'Time', 'Customer #', 'Items', 'Item count', 'Total']);
    }
    const ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().flat();
    if (!ids.includes(o.id)) {
      sheet.appendRow([o.id, o.date, o.time, o.customer, safe(o.items), o.count, o.total]);
    }
    return reply('ok');
  } finally {
    lock.releaseLock();
  }
}

// Stop text that starts with = + - @ from being treated as a formula.
function safe(text) {
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}
