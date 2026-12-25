# App design

The full target design. Release 1 covers family entry only and is simpler in places; [apps/maadi/README.md](../../apps/maadi/README.md) says what exists. Desk research; nothing is load-tested. Sources and full limits: [reference/apps-script-research.md](reference/apps-script-research.md).

## Recommendation

Apps Script + a private Google Sheet, with all storage behind one module so it can move to Firestore later.

| Need | Apps Script + Sheet | Start with Firestore instead if |
|---|---|---|
| People editing at once | about 5-15 (estimate); 30 is borderline | regularly more than 15 |
| Others see an edit | about 5 s; 10 s or more under load (estimate) | 1-2 s is required |
| Offline | weak | needed in the field |

## Simple (comes first)

- Home shows tasks, not tables: new family, bags, visits, convoy order.
- Phone first, large buttons, everyday Arabic. No column codes.
- One question group per screen. A new family takes four short steps.
- Each family page shows one next action.
- Never type a family code. Pick from a list or search by name.
- Calculate what can be calculated (bags, totals) and hide what does not apply.
- Every tap that changes data can be undone (later; not in release 1).
- Sync stays invisible unless two people change the same field.

A clickable prototype with made-up data exists outside this repo. Test it with two or three real users before building.

## Fast

- Load the family list once, then search and filter in the browser.
- Show the user's own edit immediately, with جارٍ الحفظ / تم الحفظ / تعذر الحفظ.
- Batch reads and writes; no formulas or `IMPORTRANGE` in the data file.
- Keep recent changes and sessions in CacheService. Never read PropertiesService on each poll.

## Synced

- Every save adds a row to `_changes` with a rising number, `rev`.
- Each browser asks "what changed since N?": every 5 s when active, 15 s when idle, stopped when hidden.
- Incoming changes never overwrite a field the user is typing in.

## Concurrent

1. The browser sends only changed fields: `{opId, id, baseVersion, changes: {field: {from, to}}}`.
2. The server checks session, role and values, then takes the script lock.
3. If `opId` was already applied, it returns the first result, so retries are safe.
4. Different fields merge automatically. The same field changed twice shows both values and asks.
5. Linked fields (class; delivered + date) are checked as a group.
6. Data, `row_version`, `_changes` and `rev` go in **one** Sheets API `batchUpdate`, which is all-or-nothing.

Saves run one at a time, about 30-60 a minute at most (estimate). That, not reading, is the main limit.

## Hard limits (official, Gmail accounts)

30 simultaneous executions per user, 6 minutes per run, 100 KB per cache item, 60 Sheets API writes per minute per user. Workspace does not raise the 30. Plan as if the whole team shares those 30 when the app runs as the owner; Google does not state this clearly.

## Security

- App runs as an organisation-owned account. Users get no access to the data file.
- In that mode Google does not reveal a Gmail user's email, so a small separate sign-in script is needed. **Pilot this first; it is unproven.**
- Allow-list and roles are checked on the server for every call.
- Full national IDs only for roles that need them. Printing is limited by role.
- `_changes` is the audit log. Take scheduled backups.

## Files

| File | Access |
|---|---|
| Data | owner account only |
| Report, without IDs or phones | team, read-only |
| Central export: `طلبية` tab in the old layout | central file only; leave IDs and phones blank unless that team needs them |
