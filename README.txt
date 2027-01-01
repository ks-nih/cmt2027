CLIMATE MODELLER'S TOOLKIT: COURSE WEBSITE

Files
  index.html                 The page
  css/style.css              All styling
  js/config.js               Form link and deadline (edit this)
  js/main.js                 Countdown, tabs, terrain viewer, menu
  data/schedule.json         Sessions
  assets/                    Images and fonts
  google-form/Code.gs        Creates the Google Form (do not upload to the server)

The form is already connected (js/config.js). Steps 1 and 2 are needed only
if you want to replace it with a new one.

Step 1: create the form
  1. Open https://script.google.com and start a new project.
  2. Paste in google-form/Code.gs, save, run createApplicationForm, approve access.
  3. Copy the "Form link" from the execution log.

Step 2: connect it
  Paste the link into formUrl in js/config.js. Every Apply button then opens the form.
  Open the form in a private window to confirm that outsiders can see it.

Step 3: publish
  Upload everything except google-form/ and this file, keeping the folder structure.

Changing the schedule later
  Edit data/schedule.json. The published page loads it automatically.
  index.html holds a copy for visitors without JavaScript, and for opening the
  page by double-click, so make the same change there.

Changing dates
  The deadline logic is in js/config.js. The dates in the text are in index.html,
  the "closed" message is in js/main.js, and the form has its own in Code.gs.
