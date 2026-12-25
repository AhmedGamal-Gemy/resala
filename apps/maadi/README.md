# Maadi app, release 1: family entry

A simple Arabic page for phones. It reads and writes the tab `إدخال` of a **copy** of the Maadi sheet.

## What it does

- **Home:** add a family, search, and see each family's assessment. A button shows only families not assessed yet.
- **New family:** four short steps. The last one shows everything for a check before saving.
- **Family page:** all the data, with an edit button for each part.
- **Sync:** other open pages show a save within about 5 seconds (15 when idle).

Not here yet: bags, visits, orders, deleting a family. An earlier draft of the first three is in the git history.

## Install on the copy (no programming needed)

You need the four ready files from the developer: `Code.gs`, `index.html`, `notice.html`, `appsscript.json`.

Before you start: use a private window and sign in to **one** Google account only, the one that will own the app. With several accounts signed in, Google often opens the wrong one.

**A. Make the copy**

1. Open the sheet, then **File > Make a copy**.
2. Put the word **تجربة** in the new name. The app refuses to save in a file without it. Work only in the copy.

**B. Paste the files**

1. In the copy: **Extensions > Apps Script**. A new tab opens.
2. Click the gear (**Project Settings**) and tick **Show "appsscript.json" manifest file in editor**. Go back to the editor (`< >`).
3. Open each ready file in Notepad or any text editor, select all, and copy.
4. Click `Code.gs`, delete what is there, and paste. Do the same for `appsscript.json`.
5. Click **+ > HTML**, name it exactly `index`, and paste over what is there. Repeat with the name `notice`.
6. Save with **Ctrl+S**.

**C. Prepare the sheet** (the owner's first visit to the page also does this by itself)

1. Reload the copy. After a few seconds a menu called **التطبيق** appears.
2. Choose **1. تجهيز الملف**. Google asks for permission. If it says the app is not verified, choose **Advanced**, then **Go to ...**.
3. Wait for "تم تجهيز الملف". If it does not appear, choose the menu item again.

**D. Publish the page**

1. In the Apps Script tab: **Deploy > New deployment**, then the gear, then **Web app**.
2. Execute as **Me**. Who has access: **Only myself**. Then **Deploy**.
3. Copy the link that ends in `/exec` and open it. You should see the families.

**If the page says it cannot open the sheet**, or Google refuses the permission: in `appsscript.json` change `https://www.googleapis.com/auth/spreadsheets.currentonly` to `https://www.googleapis.com/auth/spreadsheets`, save, run C.2 again, and publish a new version. This lets the app's code open any of your sheets, so use it only if needed.

**Updating later:** paste the new files, then **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy**. The link stays the same. Check "Who has access" each time: the file `appsscript.json` says "Only myself", and an update can bring that back.

## Let other people in

The copy holds real family data, so agree on this with the sheet's owner first.

1. In **Manage deployments > Edit**, change who has access:

| Choice | Meaning |
|---|---|
| **Anyone** | The person only needs their link. Simplest on phones |
| **Anyone with Google account** | They must also be signed in to Google. A little stricter, but may fail when several accounts are signed in |

   In both cases the page shows nothing without a personal link.

2. In the sheet: **التطبيق > 2. رابط لشخص جديد**. Paste the `/exec` link once, type the name, and send the person the link shown. It is shown only once.
3. Wrong `/exec` link pasted? **التطبيق > 3. تصحيح رابط التطبيق**.
4. To stop someone: **التطبيق > 4. إيقاف رابط شخص**. It normally works at once, and within 2 minutes at most.

Every link shows and edits **every** family, and links do not expire. So: one link per person, and stop the links when the season ends.

Whoever holds a link can enter as that person, so send it privately.

## Undo a mistake

- **What changed?** The hidden tab `_app_log` lists each save with the old and the new value (**View > Hidden sheets**).
- **Put one family back:** **التطبيق > 5. استرجاع أسرة من نسخة سابقة**. Type the code and the day. It shows what will change and asks first, and warns if another family now has that code or national ID. It also brings back a family whose row was emptied.
- **Where the copies come from:** before the first save of each day the app copies all families to a hidden tab `_app_backup_<date>`. It keeps the last 14 days on which someone saved. Changes made later the same day are only in the log.
- **These copies are inside the same file.** They do not help if the file itself is lost. Once a week, also use **File > Make a copy**, and keep it private.

## Rules while the app is in use

- **Do not add families directly in the sheet.** The app and a person could pick the same row at the same moment.
- Small corrections in `إدخال` are fine. Open pages reload by themselves.
- **Avoid sorting or deleting rows.** Open pages are not told. The app checks that a row still holds the same family before it writes, and refuses if not. Reload the page after such a change.
- Never edit the hidden column A. Families without a valid code, or sharing one, are not shown. Home says how many there are.

## What it protects, and its limits

- **Two people, one family:** different fields are both kept. If both change the same field, national IDs included, the second person chooses.
- **Lost connection:** the save is sent again with the same number, and `_app_log` recognises it. This holds while the save is among the last 5,000 lines of the log.
- **Page closed before the save got through:** the phone keeps that one edit, with what was typed, and sends it when the same link is opened again on the same phone, within 7 days. It is removed as soon as the server answers or the link is stopped. Some phones refuse this storage, so the message says not to close the page. A form that was not yet saved is not kept.
- **Repeated national ID:** a warning, which can be overridden. Same phone or same name: a gentle hint.
- **National IDs:** never sent to the page once saved, only "مسجل". They can be replaced in the app, not erased.
- **Old values that do not fit** (a word in a date or quantity cell, an area no longer listed) are shown, and stay until someone changes that field.

| Tab | Use |
|---|---|
| `إدخال` | Reads and writes typed columns only. Never writes A, B, AY, BA or rows 1-3 |
| `تقرير` F3:F22 | Reads the area list |
| `_app_users`, `_app_log` | Hidden tabs made by setup: who may enter; who changed what |
| `_app_backup_<date>` | Hidden daily copies of the families, values only |

Setup also removes the old date dropdown from `إدخال` column C, which only accepts last season's dates, and saves a random secret in Script Properties.

## For developers

Needs Node 22. No Google account, and only made-up data.

```bash
cd apps/maadi
npm start              # http://localhost:8080
npm test               # server, page checks, bundle
npm run test:browser   # needs Playwright; SHOTS=<existing folder> saves screenshots, DARK=1 for dark colours
npm run bundle         # writes the four ready files to dist/
```

| Path | Content |
|---|---|
| `server/Config.gs` | Tab names, columns, lists. Start here if a column moves |
| `server/Main.gs`, `Menu.gs`, `Setup.gs`, `Auth.gs` | Entry points, sheet menu, first-time setup, access |
| `server/Fields.gs`, `Sheet.gs` | One field: read, check, turn into cells; the only file that touches the families tab |
| `server/Families.gs`, `FamilyCommands.gs` | What a family is and how it is recognised; add, edit, conflicts, duplicates |
| `server/Commands.gs`, `Log.gs`, `Sync.gs` | Saving with a lock; the log and safe retries; "what changed since" |
| `server/Backup.gs` | Daily copies, and putting one family back |
| `client/core-*.html` | Shared controls, talking to the server, moving between screens |
| `client/family-fields.html` | Field names and how values are shown |
| `client/screen-*.html`, `form-*.html`, `main.html` | Screens; form questions, checks and saving; events |
| `tools/bundle.js` | Makes `dist/` |
| `tests/` | A strict stand-in for Google, made-up families, tests |

**Install with clasp instead of pasting:** copy the Script ID from Project Settings, turn on the Apps Script API at script.google.com/home/usersettings, run `npm install` and `npm run clasp:login` in the repo root, create `apps/maadi/.clasp.json` (git ignores it) with `{ "scriptId": "<Script ID>", "rootDir": "." }`, then run `npx clasp push` in `apps/maadi`. This replaces everything in that script project. Continue with step C.
