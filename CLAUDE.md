# CLAUDE.md

Guidance for working in this repo. Read `docs/MEMORY.md` first — it has
the background on why this repo exists and what's been decided so far.
Update it when you learn or decide something durable; don't let context
live only in chat.

## What this repo is

A home for Resala's Google Apps Script web apps, developed locally with
`clasp` instead of only in the online Apps Script editor. One directory
per script project under `apps/<project-name>/`, created when a project
actually starts — don't pre-create project folders or reverse-engineer a
live deployment's internals into the repo speculatively; that's a
separate, deliberate decision each time, not default scaffolding.

## Rules specific to this repo

- **Branches get real names.** If a branch was auto-named by tooling
  (random-word slugs, session IDs, etc.) and nothing is committed to it
  yet, rename it to something descriptive before doing any work —
  `git branch -m <old> <new>`. Never leave throwaway-looking branch names
  in place once there's history on them.
- **Don't fabricate Apps Script server-side logic.** If a project's real
  `Code.gs` hasn't been pulled via `clasp` yet, don't guess at its
  implementation to fill the gap — leave it as a TODO and wait for real
  `clasp pull` access.
- **Secrets never go in `.gs`/`.html` files.** Use Apps Script's
  `PropertiesService` for anything secret, set manually per deployment.
  `.clasp.json` (real `scriptId`) and `.clasprc.json` (OAuth token) are
  both gitignored — never add them back, never print their contents.
- **`clasp push` vs `clasp deploy`**: push only updates the dev/HEAD
  version. Deploying to a production `/exec` URL that real users hit is
  a separate, more consequential step — treat it like a production
  release and confirm with the user first, don't deploy on your own
  initiative.
- If a project's UI is in Arabic (RTL), keep new UI text consistent with
  that project's existing voice/tone rather than introducing English
  labels.

## Workflow

See `docs/WORKFLOW.md` for the login/pull/push/deploy loop, and how a
deployed app's client code can be recovered from its public `/exec` URL
without `clasp` access, if that's ever useful — but doing that recovery
and committing the result is a deliberate call to make with the user,
not something to do proactively.
