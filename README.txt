VIA SPOSITO — SOURCE PACKAGE (for rebuilding in another Claude Design account)
==============================================================================

This folder contains the EDITABLE SOURCE for the Via Sposito website — not the
production build. Upload this into a new Claude Design project when you want to
continue designing/editing the site in a different account.

(If you only need to publish the live site, use the "deploy" / "deploy-github"
folder instead — that is the production build with absolute paths.)


WHAT'S IN HERE
--------------
  Via Sposito.dc.html   The entire website — all 26 pages, navigation, forms,
                        galleries, popup, SEO and routing live in this one file.
  menu-data.js          All food/drink menu content for the three locations.
  catering-data.js      Catering & party package menu content.
  assets/               Every image, video, logo and favicon used on the site.
  menus-pdf/            Downloadable PDF menus linked from the menu pages.
  form-backend/         Google Apps Script + setup guide that powers the forms
                        (lead emails, PDF attachments, Google Sheet CRM).


HOW TO REBUILD IN A NEW CLAUDE DESIGN ACCOUNT
---------------------------------------------
1. Create a new project in the destination account.

2. Upload the contents of this folder, preserving the folder structure:
        Via Sposito.dc.html      <- at the project root
        menu-data.js             <- at the project root
        catering-data.js         <- at the project root
        assets/...               <- as a folder
        menus-pdf/...            <- as a folder

   The three root files must sit alongside each other, and assets/ and
   menus-pdf/ must be siblings of them. Relative paths depend on this.

3. Open "Via Sposito.dc.html" in the new project. It should render immediately.

   NOTE: support.js is deliberately NOT included. That file is the Design
   Component runtime and is generated automatically by the environment. If the
   page appears as raw {{ placeholder }} text on first open, ask Claude to
   re-save the component — the runtime will be written and it will render.

4. Ask Claude to continue from there, e.g. "read Via Sposito.dc.html and
   continue editing this site."


IMPORTANT: PATHS DIFFER BETWEEN SOURCE AND PRODUCTION
-----------------------------------------------------
  - THIS source file uses RELATIVE asset paths ("assets/...") so the in-app
    preview works on every route.
  - The PRODUCTION build uses ABSOLUTE paths ("/assets/...") so that deep links
    like /menus/colts-neck resolve correctly on a real domain.

When exporting a new production build from the destination account, ask Claude to
convert asset references to absolute paths and to include the SPA fallback files
(_redirects, vercel.json, .htaccess, 404.html) plus robots.txt and sitemap.xml.


LIVE INTEGRATIONS ALREADY WIRED IN
----------------------------------
  Reservations / Ordering / Gift cards : Toast links, per location
  Form submissions                     : Google Apps Script web app
                                         (see form-backend/)
  Creator flow                         : collabwithcreators.com embeds,
                                         ref=via-sposito
  Review links                         : Google, per location
  Footer credit                        : Smart Marketing

The forms post to a Google Apps Script URL hard-coded in Via Sposito.dc.html
(search for SHEET_ENDPOINT). Lead notifications go to the address set inside
form-backend/google-sheet-script.gs (search for NOTIFY_EMAIL). If the
destination account should use a different inbox or spreadsheet, follow
form-backend/GOOGLE-SHEET-SETUP.txt to create a new script and paste the new
/exec URL into SHEET_ENDPOINT.


SITE STRUCTURE (all inside the one .dc.html file)
-------------------------------------------------
  /                              Home
  /our-story                     Our Story
  /locations                     Locations hub
  /locations/<location>          Colts Neck | Old Bridge | Red Bank
  /menus                         Menus hub
  /menus/<location>              Full written menus per location
  /catering-private-events       Catering & Private Events hub
  /catering-private-events/<loc> Per-location page + form + gallery
  /contact                       Contact hub
  /contact/<location>            Per-location page + form + map
  /reservations                  Reservations hub (Toast)
  /order-online                  Order Online hub (Toast)
  /events                        Events + live music lineup
  /gift-cards-awards             Gift Cards & Rewards
  /join-team                     Careers + application form
  /collab-with-creators          Creator application (embed)
  /thank-you-signup              Creator account setup (embed, noindex)
  /thank-you                     Form confirmation page (noindex)

  <location> is one of: colts-neck | old-bridge | red-bank

PACKAGE OPTIMIZATION NOTE
-------------------------
This copy was optimized for upload size. Active site content and relative paths
are unchanged. Unused legacy export assets were removed, one unusually large
JPEG was re-encoded at its full pixel dimensions, and oversized raster menu PDFs
were optimized at high-quality 225 DPI.
