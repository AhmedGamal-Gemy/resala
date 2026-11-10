# Apps Script development workflow

This repo develops Google Apps Script projects locally with
[`clasp`](https://github.com/google/clasp) and keeps them under version
control, instead of editing code only in the online Apps Script editor.

## One-time setup (per person, per machine)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Log in to clasp with your Google account. In a headless/remote
   environment (no local browser popup), use the no-localhost flow:
   ```bash
   npm run clasp:login
   ```
   This prints a URL. Open it on any device, approve access, and paste
   the code it gives you back into the terminal. This writes
   `~/.clasprc.json` — a credential file, **never commit it**, and it's
   already gitignored if it ever ends up inside the repo.

## Starting a project that already has a live deployment

1. Get the project's real `scriptId`. Whoever owns the Apps Script
   project opens it at script.google.com, then
   **Project Settings → Script ID**, and shares that ID (it is not
   secret by itself, but treat it like any other project identifier —
   don't paste it into public issues/chats unnecessarily).
2. Create the project directory and a `.clasp.json` inside it:
   ```bash
   mkdir -p apps/<project-name>
   cat > apps/<project-name>/.clasp.json <<EOF
   { "scriptId": "<the real scriptId>", "rootDir": "." }
   EOF
   ```
   `.clasp.json` is gitignored (`apps/**/.clasp.json`) — each developer
   keeps their own, pointing at the same `scriptId`.
3. Pull the real source:
   ```bash
   cd apps/<project-name> && clasp pull
   ```
   This is the point where the project's actual `.gs`/`.html` files
   enter the repo — don't hand-write or reverse-engineer them before
   this step.

## Starting a brand-new project (no live deployment yet)

```bash
mkdir -p apps/<project-name>
cd apps/<project-name>
clasp create --type webapp --title "<title>"
```
This creates the script project on Google's side and writes the real
`.clasp.json` + starter files locally.

## Day-to-day loop

```bash
cd apps/<project-name>
clasp pull     # fetch latest source from the Apps Script project
# ...edit files...
clasp push     # push your local changes back up
clasp open-web-app   # open the live web app in a browser to sanity check
```

- `clasp push` updates the **HEAD deployment** (the version the Apps
  Script editor shows), which is what "Test deployments" use. It does
  **not** move the version that `/exec` production URLs point to.
- To actually roll a new version out to the production `/exec` URL, use
  `clasp deploy`, or do it from the Apps Script editor's Deploy menu.
  Treat this like a production push — confirm with whoever owns the
  live app before deploying, and never do it on your own initiative.
- Commit the pulled/edited source to git as normal (`git add`, `git
  commit`) — git is the source of truth for history and review; clasp is
  just the sync mechanism to/from Google's servers.

## Secrets

- Don't hardcode secrets in `.gs`/`.html` files. Use Apps Script's
  `PropertiesService.getScriptProperties()` and set the value either
  from the Apps Script editor's "Project Settings → Script Properties"
  UI, or via `clasp` (it can't set these remotely — set them once
  manually per deployment). Document the property *name* (not the
  value) in the project's own README so the dependency is visible.
- Local-only config (if ever needed, e.g. a `.env` for a build step) goes
  in `.env`, which is gitignored; commit an `.env.example` with the
  variable names and no real values.

## Recovering a deployed app's client-side code without clasp access

If you ever need to see what a *live* `/exec` URL is currently serving
without having the `scriptId` (e.g. to sanity-check what's actually
deployed), Apps Script HtmlService pages work like this:

1. `GET` the `/exec` URL. You get a bootstrap HTML page with a `<script
   nonce="...">goog.script.init("...")</script>` call, not the real UI.
2. The string passed to `goog.script.init` is a JSON object (JS-string
   escaped with `\xHH` byte escapes) containing a `userHtml` field — the
   actual client HTML, and `functionNames` — the list of server-side
   functions the client is allowed to call via `google.script.run`.
3. Decoding `\xHH` escapes byte-for-byte (not as Unicode) and then
   re-interpreting the result as UTF-8 recovers the real HTML with
   correct Arabic/emoji text. This only recovers the **client-side**
   HTML/CSS/JS — never the server-side `.gs` logic, which stays private
   to whoever owns the script.

This is a diagnostic trick for looking at what's live, not a substitute
for real `clasp` access — treat anything recovered this way as
reference-only unless the user asks for it to be committed.
