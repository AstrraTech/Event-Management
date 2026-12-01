/* Verifies the Google Sheets integration without Google: serves a CSV (shaped like a Google Form response sheet)
   from a local HTTP server, runs the real importer twice (dedupe), checks the Apps Script webhook payload, and tests image validation. */
import 'dotenv/config';
import http from 'node:http';
import assert from 'node:assert/strict';

const csv = [
  'Timestamp,Business Name,Owner Name,Contact Number,WhatsApp Number,Email Address,City,Area,Address,Google Maps Location,Category / Service,Price Range,Photos,Social Media Links,Business Proofs,Anything else',
  '11/02/2026 10:15:00,Import Test Decorators,Meera P,98 7654 3210,,m@example.com,Pune,Baner,"Plot 4, Baner",https://maps.app.goo.gl/q,Decoration,"₹20k-₹1L",https://example.com/1.jpg,@meera_decor,GST,"Weddings, sangeet"',
  '11/03/2026 11:00:00,Import Test Venue,Sanjay K,9123456780,9123456780,,Pune,Wakad,Wakad road,,Function Hall,,,,,',
  '11/03/2026 11:05:00,,,,,,,,,,,,,,,',
].join('\n');

let hook: any = null;
const server = http.createServer((req, res) => {
  if (req.url === '/sheet.csv') { res.setHeader('Content-Type', 'text/csv'); res.end(csv); return; }
  if (req.url === '/hook' && req.method === 'POST') { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { hook = JSON.parse(b); res.end('ok'); }); return; }
  res.statusCode = 404; res.end();
});

async function main() {
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as any).port;
  process.env.GOOGLE_SHEET_CSV_URL = `http://localhost:${port}/sheet.csv`;
  process.env.GOOGLE_SHEETS_WEBHOOK_URL = `http://localhost:${port}/hook`;
  process.env.GOOGLE_SHEETS_WEBHOOK_SECRET = 's3cret';
  const { db } = await import('../src/lib/db');
  const { importFromSheet, forwardToSheet } = await import('../src/lib/sheets');
  const { saveImage } = await import('../src/lib/storage');
  await db.vendorApplication.deleteMany({ where: { businessName: { startsWith: 'Import Test' } } });

  const a = await importFromSheet();
  assert.deepEqual(a, { total: 3, created: 2, skipped: 0, invalid: 1 });
  const b = await importFromSheet();
  assert.deepEqual(b, { total: 3, created: 0, skipped: 2, invalid: 1 }, 're-import must not duplicate');
  const row = await db.vendorApplication.findFirstOrThrow({ where: { businessName: 'Import Test Decorators' } });
  assert.equal(row.phone, '9876543210'); assert.equal(row.areaText, 'Baner'); assert.equal(row.source, 'GOOGLE_SHEET');
  assert.equal(row.photoLinks.length, 1); assert.equal(row.status, 'NEW'); assert.equal(row.submittedAt.getFullYear(), 2026);
  console.log('  ✔ sheet import maps columns, normalises phone, skips blanks, dedupes on re-run');

  const f = await forwardToSheet({ businessName: 'X' });
  assert.equal(f.sent, true); assert.equal(hook.secret, 's3cret'); assert.equal(hook.businessName, 'X');
  console.log('  ✔ webhook forward sends secret + payload');
  process.env.GOOGLE_SHEETS_WEBHOOK_URL = 'http://localhost:1/none';
  assert.equal((await forwardToSheet({})).sent, false);
  console.log('  ✔ webhook failure is swallowed (never blocks a vendor submission)');

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const url = await saveImage(new File([new Uint8Array(png)], 'a.png', { type: 'image/png' }));
  assert.match(url, /^\/uploads\/\d+-[a-f0-9]+\.png$/);
  await assert.rejects(saveImage(new File([new Uint8Array(Buffer.from('<script>alert(1)</script>'))], 'x.png', { type: 'image/png' })), /Only JPG, PNG or WebP/);
  await assert.rejects(saveImage(new File([new Uint8Array(6 * 1024 * 1024)], 'big.png', { type: 'image/png' })), /5 MB/);
  console.log('  ✔ upload accepts real images, rejects disguised files and oversize files');

  await db.vendorApplication.deleteMany({ where: { businessName: { startsWith: 'Import Test' } } });
  const { unlink } = await import('node:fs/promises'); await unlink(`public${url}`).catch(() => undefined);
}
main().then(() => { console.log('\nAll sheet/storage checks passed'); process.exit(0); }).catch((e) => { console.error('FAILED', e); process.exit(1); }).finally(() => server.close());
