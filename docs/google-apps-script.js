/**
 * Google Apps Script web app — appends applications submitted on the website to your Google Sheet.
 * Optional. Lets ONE sheet hold both Google Form responses and on-site applications.
 *
 * Setup (see docs/GOOGLE_SETUP.md):
 *  1. Open the Google Sheet that receives your Google Form responses → Extensions → Apps Script.
 *  2. Paste this file, change SECRET, save.
 *  3. Deploy → New deployment → type "Web app" → Execute as: Me → Who has access: Anyone → Deploy.
 *  4. Copy the web-app URL into GOOGLE_SHEETS_WEBHOOK_URL and the SECRET into GOOGLE_SHEETS_WEBHOOK_SECRET.
 */
var SECRET = 'change-me-to-a-long-random-string';
var SHEET_NAME = ''; // leave empty to use the first sheet

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) return out({ ok: false, error: 'unauthorized' });
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
    // Column order matches a typical Google Form sheet; adjust to your headers if needed.
    sheet.appendRow([
      new Date(), data.businessName, data.ownerName, data.phone, data.whatsapp || '', data.email || '', data.city, data.area || '',
      data.address, data.mapsUrl || '', data.category, data.priceRange || '', data.photoLinks || '', data.socialLinks || '',
      data.proofsNotes || '', data.details || ''
    ]);
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
