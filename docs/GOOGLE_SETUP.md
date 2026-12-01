# Google Forms, Sheets & Maps setup

Everything here is optional — the site works without it — but this is the flow described in the project brief:
**vendor submits Google Form → responses land in Google Sheets → admin imports → you verify → listing goes live.**

## 1. Create the vendor Google Form
Create a form with these questions (titles can vary — the importer matches by keywords):

| Question title (suggested) | Maps to |
|---|---|
| Business name | business name |
| Owner name | owner |
| Contact number | phone |
| WhatsApp number | WhatsApp |
| Email | email |
| City / Area | city, area (use two questions: "City" and "Area") |
| Address | address |
| Google Maps location link | map link |
| Category / Service | category |
| Price range | price range |
| Photos (links, or file upload) | photos |
| Social media links | social links |
| Business details / proofs | proofs |
| Anything else | notes |

> File-upload questions require respondents to sign in to Google. Asking for **links** (Drive/Instagram/website) is simpler for most vendors.
> Ask for ID/GST **numbers** only by phone/secure channel — never store them in the form or the database.

Then **Send → Link** and **Send → `<>` Embed**. Put them in `.env`:
```
NEXT_PUBLIC_GOOGLE_FORM_URL="https://forms.gle/…"
NEXT_PUBLIC_GOOGLE_FORM_EMBED_URL="https://docs.google.com/forms/d/e/…/viewform?embedded=true"
```
The "List your business" page then shows the form embedded, plus the on-site form as an alternative.

## 2. Publish the responses sheet as CSV
Form → **Responses → Link to Sheets**. In the sheet: **File → Share → Publish to web →** choose the responses tab, format **CSV → Publish**. Copy the link:
```
GOOGLE_SHEET_CSV_URL="https://docs.google.com/spreadsheets/d/e/…/pub?output=csv"
```
> Anyone with the link can read a published sheet. Don't put anything private in the columns, or use the Sheets API with a service account instead (the importer is isolated in `src/lib/sheets.ts`).

## 3. Import in the admin
**Admin → Applications → Import from Google Sheet.** New rows become applications (status *New*). Re-running never duplicates rows. Then:
1. Review the application, call the vendor.
2. **Create draft listing** (never auto-published, never auto-verified).
3. Edit the listing, add photos, tick verification checks, set **Approved**.

## 4. (Optional) Send on-site applications to the same sheet
Paste `docs/google-apps-script.js` into the sheet's Apps Script editor, deploy as a web app, then set:
```
GOOGLE_SHEETS_WEBHOOK_URL="https://script.google.com/macros/s/…/exec"
GOOGLE_SHEETS_WEBHOOK_SECRET="<same secret as in the script>"
```
Applications submitted on the website are always saved in the database first; the sheet copy is best-effort.

## 5. Google Maps
- **No key needed** to start: venue pages use a keyless embed plus "Get directions" / "Open in Google Maps" links.
- **Recommended:** create a key in Google Cloud Console, enable **Maps Embed API**, restrict it to your domain (HTTP referrers), and set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
- For accurate pins, fill the listing's **Google Maps link** and/or latitude & longitude in the admin.
