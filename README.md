# resala

Home for Resala tooling: Google Apps Script web apps developed locally
with [`clasp`](https://github.com/google/clasp) and version-controlled
here, instead of only living in the online Apps Script editor.

See `docs/MEMORY.md` for background on why this repo exists, and
`docs/WORKFLOW.md` for how to set up and develop a project once there is
one.

## Structure

Each Apps Script project gets its own directory under `apps/<name>/`
once it actually exists (none has been created yet — this repo is
currently just the dev environment scaffolding). Within each project
directory: the `.gs`/`.html` source, an `appsscript.json` manifest, and
a `.clasp.json` (gitignored, machine-specific — see `.clasp.json`
handling in `docs/WORKFLOW.md`).

## Quick start

```bash
npm install
npm run clasp:login     # one-time, per machine — see docs/WORKFLOW.md
```

From there, starting a new project under `apps/<name>/` and pulling its
real source is covered in `docs/WORKFLOW.md`.
