VIA SPOSITO - WEBSITE + BUILT-IN CRM
====================================
Live site:  https://viasposito.com
CRM:        https://viasposito.com/admin
Hosting:    Cloudflare Pages from GitHub (framework: None, no build command, output: /)

WHAT IS IN THIS FOLDER
----------------------
index.html / 404.html      The website (single page app, clean URLs)
crm.html                   The CRM, served at /admin
config.js                  window.FN_FORM_ENDPOINT = Apps Script Web App URL (shared by site + CRM)
crm-store.js               Shared client store (form submit, CRM sign-in, list/update/delete)
support.js                 Page runtime
menu-data.js, catering-data.js
assets/, menus-pdf/        Images, videos, menu PDFs
_redirects, _headers       Cloudflare Pages routing + security headers
vercel.json, .htaccess     Equivalent routing for Vercel / Apache hosts
robots.txt, sitemap.xml    /admin, /crm and /thank-you are excluded
google-apps-script/        Code.gs + appsscript.json for the Google Sheet backend
form-backend/              Original Google Sheet setup walkthrough

DEPLOY (GitHub -> Cloudflare Pages)
-----------------------------------
1. Upload the contents of this folder to the GitHub repo (replace the old files).
2. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git.
   Framework preset: None. Build command: (empty). Build output directory: /
3. Add the custom domain (viasposito.com and www).
4. In Code.gs, PAGES_PROJECT must match your Pages project name so preview
   URLs (*.<project>.pages.dev) can request CRM sign-in links.

APPS SCRIPT SETUP (one time, ~5 minutes)
----------------------------------------
The existing Google Sheet and its tabs keep working exactly as before. The new
script adds CRM columns (ID, Status, Notes, Resume, Resume Name, Page) to the
"All Submissions" tab automatically and backfills IDs for existing rows.

1. Open the Google Sheet -> Extensions -> Apps Script.
2. Replace the contents of Code.gs with google-apps-script/Code.gs.
3. Project Settings (gear) -> tick "Show appsscript.json manifest file", then
   replace its contents with google-apps-script/appsscript.json.
4. Save. Run "testInsert" once and authorize (Advanced -> Go to project if
   Google warns you). A sample row should appear in the sheet.
5. Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy.
   This KEEPS the same /exec URL, which is already in config.js.
   (Only if you create a brand-new deployment: paste the new URL into config.js.)
6. Run "sendTestSignInLink" to confirm sign-in email works. It emails a real
   link to the first address in ADMIN_EMAILS.

SIGN IN TO THE CRM
------------------
Go to https://viasposito.com/admin, enter an approved email and click
"Email me a sign-in link". The link expires in 15 minutes and works once.
Tick "Keep me signed in" for a 30-day session; otherwise the session lasts
12 hours and locks after 30 minutes idle.

Approved emails (edit ADMIN_EMAILS at the top of Code.gs, then redeploy as a
NEW VERSION):
  joey@smartmarketingg.com
  info@smartmarketingg.com
  viasposito@gmail.com

Notifications still go to viasposito@gmail.com (NOTIFY_EMAIL, unchanged).

FORMS CAPTURED
--------------
Contact          /contact/<location>                 -> Contact pipeline
Private Events   /catering-private-events/<location> -> Private Events pipeline
Careers          /join-team (with resume upload)     -> Hiring pipeline
Each form has a hidden honeypot field; bots that fill it are silently ignored.
After submitting, visitors land on /thank-you.

PIPELINE STAGES (stored as New / Contacted / Scheduled / Won / Closed)
  Contact:         New inquiry > Contacted > Visit booked > Guest > Closed
  Private Events:  New inquiry > Contacted > Tasting booked > Booked > Closed
  Careers:         Applied > Contacted > Interview > Hired > Not a fit

TROUBLESHOOTING
---------------
- Changed Code.gs but nothing changed? Deploy -> Manage deployments -> Edit ->
  New version. Edits do not go live until you do.
- Sign-in email never arrives: run sendTestSignInLink in the editor, then
  check Executions (clock icon) for errors; check spam and All Mail. Make
  sure the email is in ADMIN_EMAILS (lowercase) and you are on viasposito.com
  or a *.pages.dev preview (PAGES_PROJECT).
- "Too many requests": 5 sign-in links per 15 minutes per email. Run
  resetSignInLimits in the editor.
- Lock everyone out (lost phone, etc.): run signOutEverywhere.
- Forms post but no row: confirm Deploy -> Who has access = Anyone, and that
  config.js has the /exec URL. Check the "Errors" tab in the sheet.
- Resume missing: only PDF/DOC/DOCX under 10MB are accepted; they are saved
  to the private Drive folder "Via Sposito - Resumes (private)".
- Testing locally: index.html and crm.html only work on a web server (they
  load from the site root). Preview the editable source "Via Sposito.dc.html"
  and "CRM.dc.html" instead. Add ?preview=sample to the CRM URL to see the
  layout with sample data without signing in.
