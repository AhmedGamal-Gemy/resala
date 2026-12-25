> Detailed review notes (25 Dec 2026). Spreadsheet links and area names are removed on purpose.
> Where this differs from the main docs one level up, the main docs win.

# Architecture for a fast, concurrent, synced app on Apps Script + Google Sheets

Research date: 25 Dec 2026. Design only, no app code. Nothing here was load-tested.

Labels used:
- **[official]**: read on the linked Google page on the research date.
- **[community]**: seen only on a non-official page.
- **[estimate]**: my own assumption or calculation. Measure it in the pilot.
- **[unconfirmed]**: could not be confirmed on an official page.

---

## 0. Recommended design

**Build Apps Script + Google Sheet first, with a storage layer that can later be swapped for Firestore.** It suits roughly 5-15 people editing at once. Other users see a change in about 5 seconds, not instantly. Up to 30 is plausible but needs a load test. If the owner needs changes visible in 1-2 seconds, sustained use by more than about 15 editors, or offline work in the field, start with Firestore instead of tuning polling.

```
Browser (Arabic RTL, HtmlService)
  memory store + outbox --google.script.run--> main app: "execute as me", access "Anyone (signed in)"
        ^                                         |  every call: session -> role -> validation
        |                                         |- READ : one CacheService get (session + recent changes)
        '--- delta every 5 s (adaptive) ----------|- WRITE: script lock -> version check -> ONE atomic batchUpdate
                                                  v
                        private data spreadsheet (owner account only, no formulas)
                                                  |  scheduled, one-way
                                                  v
                        read-only report spreadsheet (no national IDs or phones)

Sign-in: small separate "gate" script, "execute as user accessing", email scope only
         -> short-lived signed ticket -> main app checks the allow-list
```

| Topic | Decision |
|---|---|
| Execution | Main app runs as an organisation-owned account. The sheet is not shared with users. |
| Identity | Separate gate script gets the verified email; the main app issues its own session. |
| Data | New private spreadsheet, one tab per entity, stable stored IDs, no formulas. |
| Sync | `_changes` tab with a global revision `rev`; clients ask "what changed since N?" |
| Polling | 5 s active, 15 s idle, stopped when the tab is hidden, +/-20% jitter, backoff on errors. |
| Saving | Changed fields only, with the row version and an operation ID, inside one short script lock. |
| Atomicity | Row change + log row + `rev` go in one Sheets API `batchUpdate`. |
| Direct edits | Stop them. Give people a read-only report file instead. |
| Move to Firestore | When a threshold in section 6 is reached. |

---

## 1. Limits that matter

### 1.1 Numbers

| Limit | Gmail account | Workspace | Source |
|---|---|---|---|
| Simultaneous executions per **user** | **30** | 30 | [quotas](https://developers.google.com/apps-script/guides/services/quotas) [official] |
| Simultaneous executions per **script** | 1,000 | 1,000 | same |
| Runtime per execution | 6 min | 6 min | same |
| Properties reads/writes | **50,000/day** | 500,000/day | same |
| Property value / store size | 9 KB / 500 KB | same | same |
| Total **trigger** runtime | **90 min/day** | 6 h/day | same |
| Triggers | 20 per user per script | same | same |
| URL Fetch calls | 20,000/day | 100,000/day | same |
| Script versions | 200 per script | same | same |
| Parallel `google.script.run` calls per page | 10; the 11th waits | same | [HTML communication](https://developers.google.com/apps-script/guides/html/communication) [official] |
| Cache value / key | 100 KB / 250 characters | same | [Cache](https://developers.google.com/apps-script/reference/cache/cache) [official] |
| Cache items | 1,000; above that it keeps the 900 farthest from expiry | same | same |
| Cache lifetime | default 600 s, max 21,600 s (6 h); may be evicted earlier | same | same |
| Sheets API reads | 300/min per project, **60/min per user** per project | same | [Sheets API limits](https://developers.google.com/workspace/sheets/api/limits) [official] |
| Sheets API writes | 300/min per project, **60/min per user** per project | same | same |
| Spreadsheet size | 20 million cells or 100 MB | same | [Drive limits](https://support.google.com/drive/answer/37603) [official]; the Apps Script [best-practices page](https://developers.google.com/apps-script/guides/support/best-practices) still says 10 million |
| Active editing of one Google file | 100 open tabs or devices | same | [Drive sharing](https://support.google.com/drive/answer/2494822) [official] |

Google says these quotas can change without notice. The table shows that **paying for Workspace does not raise the 30-execution limit**.

### 1.2 Consequences

1. **Do not read PropertiesService on each poll.** 15 users polling every 5 s for 8 hours is 86,400 reads, above the 50,000/day Gmail limit. Polls should use CacheService only.
2. **The cache is not storage.** Entries can vanish early, so each cached item must be rebuildable from the sheet.
3. **Sheets API writes are capped at 60/min for the whole team** if everything runs as one account. *(The 60 is official; pooling under one account is inferred from how the app runs.)*
4. **No daily total-runtime or call quota for web apps is published [unconfirmed].** The quotas page lists a daily runtime only for triggers, but also describes a "Service using too much computer time for one day" error. Heavy polling could meet an undocumented limit. This is another reason for adaptive polling and a multi-day pilot.

### 1.3 LockService

- `getScriptLock()` blocks a section of code for **all** users. `getDocumentLock()` returns **null** in a web app, so use the script lock ([LockService](https://developers.google.com/apps-script/reference/lock/lock-service)) [official].
- `tryLock(ms)` returns true/false; `waitLock(ms)` throws. The lock is released automatically when the script ends ([Lock](https://developers.google.com/apps-script/reference/lock/lock)) [official].
- It only stops other code that asks for the same lock. It does **not** stop a person typing in the sheet, or a different script project. *(Inferred from its script scope.)*
- No fairness or queue-order guarantee was found [unconfirmed].

### 1.4 "Execute as me" versus "execute as user accessing"

| | Execute as **me** (`USER_DEPLOYING`) | Execute as **user accessing** (`USER_ACCESSING`) |
|---|---|---|
| Runs as | Always the owner ([web apps](https://developers.google.com/apps-script/guides/web)) [official] | The visiting user [official] |
| Sheet permission | Only the owner needs access; the sheet stays private | Each user needs edit access, so can also open the sheet directly and bypass the app |
| `Session.getActiveUser().getEmail()` | **Blank for ordinary Gmail users**; generally works only for the developer or the same Workspace domain ([Session](https://developers.google.com/apps-script/reference/base/session)) [official] | Available after consent (this follows from the same page; test with Gmail) |
| `Session.getEffectiveUser()` | The owner, so never use it as the editor's name [official] | The user |
| Consent screen | Users may see none ([authorization](https://developers.google.com/apps-script/guides/services/authorization)) [official] | Consent, plus an "unverified app" warning for sensitive scopes when published from Gmail ([verification](https://developers.google.com/apps-script/guides/client-verification)) [official] |
| User cap | None found for this mode | **100 new users in total** once the unverified screen is shown ([Google Cloud help](https://support.google.com/cloud/answer/7454865)) [official] |
| 30 simultaneous executions | **Shared by the whole team** [community] | 30 per user [community] |
| Daily quotas | Owner's (inferred) | Each user's (inferred) |

The page does not say who is charged in "execute as me" mode. A [community answer](https://stackoverflow.com/questions/64608948/simultaneous-executions-limit-in-google-apps-script) says all users share one 30-execution pool; I saw it only as a search excerpt because the page blocked my fetch. **Plan for the shared pool and check it in the load test.**

**Choice: execute as me.** With national IDs in the file, giving every user edit access is the worse risk. The price is a shared pool of 30 and a sign-in step.

### 1.5 Sign-in for Gmail users

| Option | Assessment |
|---|---|
| **A. Gate script (recommended)** | A second, tiny script runs as the visiting user and requests only the email scope. It reads the email and signs a ticket `{email, expiry, nonce}`. The user clicks through; the main app verifies it, checks the allow-list and issues a session. |
| B. Personal invite code | Simple, but codes can be shared. The email is claimed, not proved. Good fallback. |
| C. Google Sign-In button inside HtmlService | It needs the page's address registered as an authorised origin ([setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)) [official]. HtmlService pages run in a Google sandbox iframe, so this may not work [unconfirmed]. |
| D. Everyone in one Workspace domain | Email works even with "execute as me", but everyone needs a domain account. |

Gate details:
- It must be a **separate script project**. Scopes belong to the project, so sharing one would ask users for spreadsheet access.
- The signing secret goes in Script Properties of both projects, set by hand.
- Ticket: valid 60 seconds, usable once. Session: random token, stored hashed, valid 8 hours.
- Keep the session in the cache with a fallback copy in a `_sessions` tab. This avoids property reads on polls.
- Users will see the script owner's email on the consent screen [official, web apps page]. Use an organisation account, not a personal one.
- **Pilot first:** prove that a Gmail user gets a non-blank email, and see whether a warning appears for an email-only scope. Both are [unconfirmed]. Also test people signed in to several Google accounts.

---

## 2. Performance

### 2.1 What Google says

- Fewer service calls is the main rule. Read everything in one call, compute in memory, write in one call. Google's example went from about **70 seconds to 1 second** ([best practices](https://developers.google.com/apps-script/guides/support/best-practices)) [official].
- Avoid libraries in UI-heavy scripts: they slow every short `google.script.run` call [official, same page].
- Load the page shell first, then fetch data asynchronously; do not build data in templates ([HTML best practices](https://developers.google.com/apps-script/guides/html/best-practices)) [official].
- `IMPORTRANGE` always goes over the network, even between your own files. Closed ranges are faster than open ones, and volatile functions such as `NOW()` cause extra recalculation ([Sheets performance](https://support.google.com/docs/answer/12159115)) [official].
- `IMPORTRANGE` waits for the source to finish calculating, is capped at 10 MB per request, checks hourly while open, and is delayed further when chained ([IMPORTRANGE](https://support.google.com/docs/answer/3093340)) [official].

### 2.2 Speed you can expect

There is no official response-time figure.
- Empty `google.script.run` call: 800-3,000 ms, reported by one user ([forum](https://groups.google.com/g/google-apps-script-community/c/M0UHwkNKYUE)) [community].
- Per operation: cache about 63 ms, properties about 80 ms, Firestore REST about 350 ms, SpreadsheetApp 800+ ms ([benchmark](https://justin.poehnelt.com/posts/apps-script-key-value-stores/)) [community]. Its code comments give different cache and property figures, so treat these as rough.

**The network round trip dominates, so the UI must not wait for the server.**

### 2.3 Design rules

1. **Keep a local copy.** After loading, search, filter, sort and navigation run in the browser with no server call.
2. **Load in two steps.** First a light list (code, name, area, class, status, version): about 150 KB for 1,000 families [estimate]. Then the full rows in pages, or a family when opened. Load one year at a time.
3. **Optimistic saving.** The change shows at once with a small state mark: `جارٍ الحفظ` / `تم الحفظ` / `تعذر الحفظ`. Never show "saved" before the server confirms it.
4. **Outbox.** Combine edits to the same family for 2-3 s, or send on section change. Keep at most one save in flight per user, because calls may not run in the order sent [official, HTML communication page].
5. **Unsaved work.** Warn before closing. Browser storage inside the HtmlService iframe may not be reliable [unconfirmed], so do not promise recovery after closing the tab.
6. **No formulas in the data file.** Move FILTER/VLOOKUP/QUERY logic to code or to the report file. This also removes the bug where bag ticks slide to another family.
7. **Price lists:** replace live `IMPORTRANGE` with a scheduled or button-driven import into a `prices` tab. Store the unit price on each order so old orders do not change.

### 2.4 SpreadsheetApp or the Sheets advanced service?

| | SpreadsheetApp | Sheets API (advanced service) |
|---|---|---|
| Separate areas in one call | Several calls | One `batchUpdate` |
| All-or-nothing | No guarantee found | **Yes**: updates are "applied together atomically" ([batchUpdate](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate)) [official] |
| Published per-minute quota | None found | 60 reads and 60 writes/min per user [official] |

**Use both: read with SpreadsheetApp, commit with one Sheets API `batchUpdate`.** A save then uses one write request. Do not mix writes from both in one execution.

If 60/min becomes limiting, the per-user quota can be reviewed in a standard Cloud project; approval is not guaranteed [official, limits page].

### 2.5 Cache layout

| Key | Content | Lifetime |
|---|---|---|
| `tail` | Current `rev` plus roughly the last 200 changes, kept under 90 KB | 120 s, refreshed by each save or rebuild |
| `sess:<hash>` | Email, role, areas | 5 min, then re-read from the sheet |
| `list:<year>:<n>` | Light family list in pages | 10 min, tagged with its `rev` |

- One `getAll([sess, tail])` serves a normal poll.
- Arabic text uses about 2 bytes per letter in UTF-8, so split by measured bytes, not characters.
- A lost `tail` is rebuilt from `_changes`. **Rebuild under the lock**, or an old copy can overwrite a newer one.
- The 120 s lifetime limits damage if a save commits but dies before updating the cache. The next save must also check that `tail.rev` is the expected value, and rebuild if not.

---

## 3. Sync without websockets

HtmlService offers no server push that I could find in the pages reviewed, so use a revision log and polling.

### 3.1 Change log

`_changes` columns: `rev`, `ts`, `actor`, `op_id`, `entity`, `entity_id`, `row_version`, `patch` (JSON), `old` (JSON), `source` (app / direct / job).

- `rev` is one global counter, increased **only inside the lock**, so nobody sees revision 58 before 57.
- Use a counter, not time: time can tie or drift.
- Deletes are logged as `deleted=true`; rows are never physically removed.

### 3.2 Poll

`sync(session, sinceRev)`:

| Case | Reply |
|---|---|
| `rev == sinceRev` | "no change" (a few bytes) |
| Gap is covered by `tail` | The changes after `sinceRev`, filtered by role |
| Gap is older than `tail` | Read the missing rows from `_changes` |
| Gap is very large | "Reload" |

The client applies changes in `rev` order, ignores any it already has, and **never overwrites a field the user is editing**. The reply to a save also includes changes since `sinceRev`, so an active user needs fewer polls.

### 3.3 Load against the 30 limit

Average simultaneous executions = users x call time / interval. Call times of 1 s and 3 s cover the community range above.

| Users | Interval | Calls/min | Busy slots at 1 s | Busy slots at 3 s | Calls in 8 h |
|---:|---:|---:|---:|---:|---:|
| 5 | 3 s | 100 | 1.7 | 5 | 48,000 |
| 5 | **5 s** | 60 | 1 | 3 | 28,800 |
| 5 | 10 s | 30 | 0.5 | 1.5 | 14,400 |
| 15 | 3 s | 300 | 5 | 15 | 144,000 |
| 15 | **5 s** | 180 | 3 | 9 | 86,400 |
| 15 | 10 s | 90 | 1.5 | 4.5 | 43,200 |
| 30 | 3 s | 600 | 10 | **30 (limit)** | 288,000 |
| 30 | **5 s** | 360 | 6 | 18 | 172,800 |
| 30 | 10 s | 180 | 3 | 9 | 86,400 |

These are averages and **exclude saves, page loads and bursts**. Aim to keep polling at 15 slots or fewer. So:
- up to 15 users: 5 s;
- 16-30 users: 8-10 s;
- have the server send the interval, so it can be raised during a busy day without a new release.

### 3.4 Saves are the tighter bottleneck

All saves pass through one lock, one at a time.

| Lock held | Maximum saves/min | Comfortable (about 60%) |
|---:|---:|---:|
| 1.0 s | 60 | 36 |
| 1.5 s | 40 | 24 |
| 2.0 s | 30 | 18 |

[estimate]. The Sheets API cap of 60 writes/min sits at a similar level. Demand if each active editor saves every 45 s [estimate]: 5 users = 7/min, 15 users = 20/min, **30 users = 40/min**. Thirty active editors is therefore borderline, and saving on every keystroke or cell is not possible.

A save waiting for the lock also uses one of the 30 slots, so keep waits short.

### 3.5 Polling behaviour

- **Active** (input in the last 2 minutes): 5 s. **Idle:** 15 s. **Idle over 10 minutes:** 60 s.
- **Hidden tab:** stop, then sync immediately on return. Browsers slow timers in background tabs anyway ([Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)).
- **Jitter:** +/-20% so clients do not call together.
- **Never overlap:** schedule the next poll only after the previous one ends.
- **Errors:** 5, 10, 20, 40, then 60 s plus random time. After three failures show `الاتصال غير مستقر`. If `rev` is stale for 60 s, show the last sync time.

---

## 4. Concurrency

### 4.1 Save changed fields, not whole rows

If A edits the phone and B edits the area, a whole-row save by B would undo A's phone. A patch saves only the changed fields:

`{opId, entity, id, baseVersion, changes: {field: {from, to}}}`

### 4.2 Save sequence

1. Outside the lock: check session, role, allowed fields and formats.
2. `tryLock(5000)`. If it fails, return `BUSY`; the client keeps the edit and retries with the **same** `opId`.
3. Has this `opId` been applied? If so, return the first result.
4. Find the row **by stable ID** (read the ID column now; never trust a row number from the client). Read the row and its version.
5. Compare versions, as in 4.3.
6. Recheck rules that need current data: duplicate national ID, category rules, one bag per family and month.
7. One `batchUpdate`: changed cells + `row_version` + `updated_at/by` + `_changes` row + new `rev`.
8. Update `tail`, release the lock in `finally`, and reply.

**`flush`:** Google says to call `SpreadsheetApp.flush()` before releasing the lock when working with a spreadsheet ([Lock](https://developers.google.com/apps-script/reference/lock/lock)) [official]. This is essential for any path that writes with SpreadsheetApp. The API call in step 7 is sent when it runs.

**Lock scope:** one script lock for all writes. Apps Script has no per-family lock, and a home-made one in the cache would not be safe. Do no email, Drive, IMPORT or report work inside the lock.

### 4.3 Conflicts

| Situation | Result |
|---|---|
| `baseVersion` is current | Save |
| Row is newer, but this field still equals `from` | Save (automatic merge) |
| Same field changed to the same value | Treat as saved |
| Same field changed to a different value | **Conflict:** save nothing from this operation |

Conflict screen, one field at a time: `عدّل [الاسم] هذا الحقل منذ دقيقة` with both values and two buttons: `استخدام تعديلي` / `الإبقاء على القيمة الحالية`. Choosing "mine" sends a new operation against the new version.

- Fields that depend on each other (class A/B/income/seasonal, delivery flag plus date) are checked **as a group**, not merged separately.
- Quantities are set as values, not as "+1", so retries are safe.
- Optional: "someone is editing this family" as a hint only, refreshed through polling. Do not hard-lock families: closed tabs leave locks behind.

### 4.4 Retries

The client creates `opId` once per save. A reply can be lost after the save succeeded, so every retry reuses it. Check the recent IDs in `tail` first, then `_changes`. A unique family + month + type key also stops double bag delivery even if a new ID is sent by mistake.

### 4.5 Stable IDs

- Each record gets a hidden random ID that never changes.
- Keep `MA1001` as the readable code, but **store** it. Today it is calculated from the row number, so it changes if rows move. Assign new codes from a counter inside the lock. Never reuse a code.
- Include the year (separate `year` column) so 2026 and 2027 codes do not collide.

### 4.6 Limits of Sheets as a database

- A single `batchUpdate` is atomic. If one request in it is invalid, nothing is applied. But Google adds that the result may still be altered by other collaborators' changes [official, batchUpdate page]. This is one more reason to stop direct edits.
- There are no transactions covering read + check + write, no rollback across calls, no unique constraints and no foreign keys. The lock and server code provide all of these.
- Bulk jobs should commit in small batches and be restartable.

### 4.7 Table shape

Keep the 17 items as **columns** in the storage tab, one row per family and stage (requested, rechecked, damaged), instead of a row per item. That is at most about 3,000 rows rather than tens of thousands, and one family saves in one row. The code can still present them as a normalised list, which is the shape to use after a move to a database.

Suggested tabs: `families`, `brides`, `family_items`, `family_services`, `revisits`, `orders`, `bag_deliveries` (one row per family + type, 12 month columns), `prices`, `convoys`, `areas`, `guides`, `users`, `_changes`, `_sessions`, `_meta`.

---

## 5. People editing the sheet directly

### 5.1 What `onEdit` misses

- **Script and API writes do not fire triggers.** This is useful: the app's own saves will not loop ([triggers](https://developers.google.com/apps-script/guides/triggers)) [official].
- Simple triggers need a bound script, run at most 30 s, cannot open other files and may not know the user [official, same page].
- `value` and `oldValue` exist only for **single-cell** edits. After a paste you get the range, not the old values ([events](https://developers.google.com/apps-script/guides/triggers/events)) [official].
- Structural changes such as added or removed rows need an installable **change** trigger ([installable triggers](https://developers.google.com/apps-script/guides/triggers/installable)) [official]. A deleted row's contents are not listed in the event fields.
- Formula or `IMPORTRANGE` recalculation is not described as an edit; assume it does not fire [unconfirmed].
- Rapid edits may not each produce a run, so do not rely on one trigger per edit [unconfirmed].
- Trigger runtime counts toward 90 min/day on Gmail. An every-minute job of 5 s uses 120 min/day, over the limit; an hourly 30 s job uses 12 min.

### 5.2 Recommendation: remove direct editing

Make the data file private to the owner account. Nobody else opens it, so protected ranges are not the main defence. Google itself says protection "shouldn't be used as a security measure", because people can still copy and export ([protect ranges](https://support.google.com/docs/answer/1218656)) [official].

Give people a **read-only report file** without national IDs or phones, refreshed by the app. Keep familiar layouts such as `كشف تعبئة` there and as printable screens.

**Emergency edits** by the owner still need reconciliation:
1. The app stores a `row_hash` on each row it writes.
2. An hourly job, plus a "sync now" button, takes the lock and compares hashes.
3. Differences are validated and logged as `source=direct`, with a new `rev`, so other users receive them.
4. Duplicate IDs, missing rows or bad values go to an "issues" list and are **not** guessed.

**Migration:** do not run two-way sync between the old sheet and the app. Pilot on a copy, freeze the old file, import, compare counts and totals, then switch on one day. Keep the old file read-only.

---

## 6. Alternatives and when to move

| | Apps Script + Sheet | Firestore + web app | AppSheet |
|---|---|---|---|
| Others see a change | About 5 s; up to about 10-20 s | Pushed by listeners; usually well under a few seconds [estimate] | Automatic refresh **about 30 minutes** ([help](https://support.google.com/appsheet/answer/10107437)) [official]; manual or quick sync sooner |
| Concurrent editing | One save at a time | Transactions per document | Whole row, **last writer wins** ([help](https://support.google.com/appsheet/answer/10104702)) [official] |
| Offline | Weak | Built in, but offline edits are last write wins ([offline](https://firebase.google.com/docs/firestore/manage-data/enable-offline)) [official] | Yes |
| Gmail sign-in | Needs the gate | Firebase Authentication | Built in |
| Cost | Free | Free tier, then pay per use | Free for up to 10 test users; $5 or $10/user/month for Starter/Core ([pricing](https://about.appsheet.com/pricing/)) [official]; non-profit discount available |
| Custom Arabic UI | Full control | Full control | Limited [my assessment] |
| Work | Medium | Higher: rules, hosting, sheet export | Lowest |

**AppSheet is not recommended:** row-level last-writer-wins and slow automatic refresh conflict with "every edit fully synced".

### 6.1 Honest limits of "real time" with a sheet

With a 5 s poll [estimate]:
- your own edit appears immediately;
- server confirmation: about 1.5-4 s, longer in a queue;
- other active users: about **5 s typical, 10 s or more under load**;
- idle users: up to about 20 s; hidden tabs: on return.

It will **not** feel like Google Sheets, where typing appears live. A Firebase "doorbell" that only says "something changed" could cut idle polling, but if every save makes 30 clients call Apps Script at once it can fill the 30 slots. It is not a real fix for heavy use.

### 6.2 Firestore facts

- Free tier: 50,000 reads, 20,000 writes and 20,000 deletes a day, 1 GiB stored ([quotas](https://firebase.google.com/docs/firestore/quotas)) [official].
- Each listener is charged one read per changed document ([pricing](https://firebase.google.com/docs/firestore/pricing)) [official].
- Example: 30 users each loading 1,000 families = 30,000 reads. The remaining 20,000 cover about 666 one-document changes seen by 30 users. Two full loads per user would exceed the free tier.
- Beyond that, listed prices are $0.03 per 100,000 reads and $0.09 per 100,000 writes in the default region shown; other regions may differ ([Cloud pricing](https://cloud.google.com/firestore/pricing)) [official]. Reads and writes at this size should cost very little. A billing account is required.
- Firestore managed backups need billing [official, quotas page].
- Transactions **fail offline** ([transactions](https://firebase.google.com/docs/firestore/manage-data/transactions)) [official].
- Do not call Firestore only from Apps Script: that keeps the 30-slot limit. The benefit comes from the browser listening directly. That page should be on Firebase Hosting, because sign-in inside the HtmlService iframe is [unconfirmed]. The Sheet becomes a one-way report export.

### 6.3 Move when any of these holds for a week

- more than about 15 people editing at the same time;
- 95% of saves take longer than 5 s, or more than 1% return `BUSY`;
- more than about 25 saves/min sustained;
- peak executions above 20 of 30;
- a real need for updates under 3 s, or offline field work;
- several branches sharing one system.

To keep the move cheap: put all storage access in one module, keep stable IDs and `rev` log, and let the UI know only `load`, `sync` and `save`.

---

## 7. Security


### 7.1 Now
1. Set General access to **Restricted**; list only named people.
2. Check the older yearly files, the central-orders file and existing copies too.
3. Review who has access. Closing the link does not recall copies already made.

### 7.2 Roles (draft)

| Role | See | Change |
|---|---|---|
| Admin | Everything | Everything, users, restore |
| Coordinator | All families, full details | Families, classification, re-visits, orders |
| Data entry | Families, IDs masked in lists | Family data, not classification or delivery |
| Distribution | Name, code, area, bag count | Delivery ticks only |
| Viewer | Totals and reports without personal data | Nothing |

An optional area limit can apply to each role.

### 7.3 Server rules

- **Every callable function checks session, role and record scope.** Hiding a button is not security. Any top-level function whose name does **not** end in `_` can be called from the browser; names ending in `_` are private ([HTML communication](https://developers.google.com/apps-script/guides/html/communication)) [official]. Expose about 5 functions; make the rest private.
- Accept only known fields. Take the user's name from the session, never from the request.
- `sync` must filter by role as strictly as the first load. Otherwise it leaks hidden fields.
- The allow-list lives in `users`. With a 5-minute session cache, removal takes up to 5 minutes; an "end sessions" button clears it at once.
- Deploy with access `ANYONE` (signed-in), not `ANYONE_ANONYMOUS` ([manifest](https://developers.google.com/apps-script/manifest/web-app-api-executable)) [official]. This limits visitors to signed-in accounts but does not identify them, so the allow-list is still needed.
- Never send `ScriptApp.getOAuthToken()` to the browser [official warning, web apps page].
- Store IDs and phones as **text** to keep leading zeros and all 14 digits. Write user text as literal strings so `=...` cannot become a formula. Escape it on screen.
- No personal data in URLs, logs, error messages or the repository. Mask IDs in lists; show the full value on request and log that view.

### 7.4 Audit
`_changes` holds who, when, what, old and new values. Also log sign-ins, refusals, exports, role changes and full-ID views. The log contains personal data, so it needs the same protection. Archive it yearly.

### 7.5 Backup
- Daily copy of the data file to a private folder; keep 30 daily and 12 monthly. One trigger can do this.
- Weekly copy to a second organisation account, because losing the owner account would lose the app and data together.
- Version history alone is not enough: Google says revisions may be merged, and named versions are limited to 15 per spreadsheet ([version history](https://support.google.com/docs/answer/190843)) [official].
- Practise a restore before launch and every quarter.

### 7.6 Owner account and law
- Use a dedicated organisation account with two-step verification and a documented recovery person. Do not use a volunteer's personal account.
- Limit who can edit the script: an editor can read all data through it.
- Egypt has a personal data protection law. I did **not** research its requirements; ask someone qualified about consent, retention and storing national IDs.

---

## 8. Tests before building everything

| # | Test | Pass |
|---|---|---|
| 1 | Gate with 3 ordinary Gmail accounts, on phones too | Email is correct; steps are acceptable |
| 2 | 15 then 30 simulated clients polling for 30 min | No "too many scripts running" error |
| 3 | Same, plus 20 then 40 saves/min | 95% of saves under 5 s; none lost or doubled |
| 4 | Two users edit different fields, then the same field | Merge, then conflict screen |
| 5 | Drop the reply after a save, then retry | Applied once |
| 6 | Empty the cache during use | Recovers, no missed `rev` |
| 7 | Call each function without a session or with a low role | Always refused |
| 8 | Run the 15-user load for 3 working days | No daily-limit error |

Record call time, lock wait, lock hold, `BUSY` count and conflicts from day one.

## 9. Decisions for the owner

1. **How many people edit at the same busy moment?** Up to 15: this design. 30 or more: start with Firestore.
2. **Is about 5 seconds acceptable for others to see a change?**
3. **Is offline use needed during visits or distribution?**
4. **Agree to stop direct sheet editing** and use a read-only report file?
5. **Which organisation account owns everything**, and who is its backup?
6. **Sign-in:** Google gate (recommended) or personal codes?
7. **Who has which role**, and who may see full national IDs?
9. **How long to keep** family data, backups and logs?

## 10. Not confirmed

- That "execute as me" shares one pool of 30: community source only.
- Any daily limit on web app calls or runtime.
- Real latency from Egypt; all speed figures are community reports or estimates.
- Email availability and warning screen in the gate for Gmail users.
- Browser storage and Google/Firebase sign-in inside the HtmlService iframe.
- Whether formula recalculation or rapid edits always, or ever, fire triggers.
