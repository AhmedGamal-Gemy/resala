# Maadi convoy app: migration docs

**First priority: simplicity.** The owner's main complaint is that the sheet is complex and hard to use. When a feature makes a screen harder, simplicity wins.

**Goal:** replace direct editing of the "المعادي" Google Sheet with an Apps Script web app (Arabic, RTL) that is fast, handles several people editing at once, and keeps everyone's edits in sync.

**Status (25 Dec 2026):** release 1, family entry only, is written in [apps/maadi](../../apps/maadi/README.md) and tested on a computer. It is not installed yet, and no sheet was changed.

| Doc | Content |
|---|---|
| [current-system.md](current-system.md) | How the sheet works: flow, rules, known problems |
| [data-model.md](data-model.md) | Tables for the app, and where each column comes from |
| [app-design.md](app-design.md) | Speed, concurrency, sync, security |
| [migration-plan.md](migration-plan.md) | Steps, checks, open questions |
| [reference/](reference/) | Every column, formula, validation and count, per tab |

Based on Excel exports of المعادي 2027 (template), المعادي 2026 (real use) and الطلبية المركزية. Excel exports do not show sharing settings, edit history, comments or Apps Script code.

**Do not add** names, national IDs, phones, exports, or spreadsheet links to this repo.
