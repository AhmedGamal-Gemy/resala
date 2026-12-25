# Project memory / background

This file exists so future sessions (human or Claude) don't have to
rediscover context that only lives in chat history. Keep it updated as
decisions get made — append, don't rewrite history.

## Why this repo exists

Ahmed (the repo owner) is preparing ahead of an expected ask from Resala
(the org he volunteers/works with). The trigger was a conversation he had
with a colleague (Mariam) about how painful the current Google Sheets
workflow is for one of their reporting processes. He proposed building a
proper UI instead of editing raw sheets, and mentioned it to another
contact (Kholoud) over chat, along with a link to an already-deployed
Google Apps Script web app example of that kind of thing (a convoy/
"قافلة" report form).

Nothing has been formally requested by Resala yet — this repo is prep
work, a dev environment, so Ahmed has tooling ready whenever something
is actually requested. **No specific app has been started here yet.**

## Decisions made in this repo

- Dev tooling is `clasp` (Google's official Apps Script CLI), invoked
  via an npm script (`npm run clasp:login`) so nobody needs a global
  install.
- Apps Script projects will live under `apps/<project-name>/`, one
  directory per deployed script, created when a project actually starts
  — not pre-scaffolded speculatively.
- `.clasp.json` (contains a project's real `scriptId`) and `.clasprc.json`
  (contains the OAuth token) are both gitignored — see
  `docs/WORKFLOW.md` for how each person sets theirs up locally.
- Branches in this repo get descriptive names, not harness-generated
  random ones — rename immediately if a tool creates one before any
  commits exist.

## Open questions / next steps

- No formal ask from Resala yet. When one lands, start the relevant
  project under `apps/<name>/` following `docs/WORKFLOW.md`.

## Maadi sheet migration (25 Dec 2026)

- **First project chosen by Ahmed:** replace the Maadi convoy Google Sheet
  (المعادي 2027) with an Apps Script web UI. Goals: fast, concurrent users,
  edits synced between them. Step one is documentation, before any code.
  This supersedes "No specific app has been started here yet" above.
- **Ahmed's main issue is user experience:** the sheet is too complex and
  has no simple UI. Simplicity comes before every other goal.
- Docs live in `docs/maadi/`; start at its `README.md`.
- Recommended, **not yet confirmed by Ahmed**: Apps Script + private Sheet,
  storage behind one module so it can move to Firestore.
- The central order file (الطلبية المركزية) reads the `طلبية` tab by
  position, so any replacement must keep that layout.
- This GitHub repo is public. Keep names, national IDs, phones, exports and
  spreadsheet links out of it.
- **Release 1 scope (Ahmed, 25 Dec 2026):** family entry only, stored in the
  tab `إدخال` of a copy of the sheet. Code and install steps are in
  `apps/maadi/`. Bags, visits and the convoy order were drafted, then removed;
  commit `f95bbce` has them.
- **Safety additions (25 Dec 2026), after an independent review:** daily hidden
  copies, one-family restore, old and new values in the log, and unsent edits
  kept on the phone. How they work is in `apps/maadi/README.md`.
- **Income against A/B is only a hint, above 1500.** The 2026 sheet mixes them
  often (for example B with a negative income), so a strict rule would be wrong.
- Still open for the team: a trial on real phones, and the day everyone moves
  from the old sheet to the app.
