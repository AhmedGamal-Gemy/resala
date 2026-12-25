# Migration plan

| Step | Work | Done when |
|---|---|---|
| 1 | Answer the questions below | Answers written here |
| 2 | Pilot sign-in and sync on fake data | A Gmail user is identified; 15 simulated editors run with no lost edit |
| 3 | Family entry (إدخال), with live sync | Two people edit one family without losing work |
| 4 | Bags (تعبئة, تموين, printed list) | Printed list matches the sheet |
| 5 | Re-visits, orders, delivery, central export | Central file shows the same totals |
| 6 | Dashboard and other services | Counts match تقرير |
| 7 | Import, freeze the old sheet, switch on one day | Checks below pass |

Release 1 does step 3 first, at the owner's request, inside a copy of the sheet. It writes to the tab إدخال directly, so nothing is imported yet.

Do not run two-way sync between the old sheet and the app.

## Import checks

Test the importer on 2026 data. It must reproduce:

| Check | Expected |
|---|---|
| Families | 387 (176 عام, 211 موسمي) |
| A / B / too high / seasonal eligible / not eligible / none | 126 / 25 / 17 / 171 / 9 / 39 |
| تعبئة families, ticks, bags | 291, 793, 1,251 |
| تموين families, ticks | 29, 203 |
| Re-visits: نعم / مؤجل / ملغي / blank | 37 / 1 / 2 / 6 |
| Delivered families, items | 27, 118 |

Before import: merge guide spellings, trim spaces, restore the phone's leading 0, list impossible IDs for review, and have the team compare bag ticks with paper lists. Export ticks as code + month while nobody is editing.

## Open questions

**Needed before building**
1. How many people edit at the busiest moment, and is a delay of about 5 s acceptable?
2. Can direct sheet editing stop at launch?
3. Which organisation-owned account will own the app, and who is the backup?
4. Who has which role, and who may see full national IDs?

**Needed before the related screen**
5. Should items requested by seasonal families be delivered?
6. What makes a family B? Is a family with no class "not evaluated yet"?
7. Do codes restart at MA1001 each year?
8. Duplicate ID or phone: block or warn?
9. Does a bag tick mean planned or delivered? Is م N a calendar month or a round number?
10. What does the coupon tick (BD) mean? Can class B get appliances?
11. Are the three price lists versions over time, or a choice?
12. Will 2027 use the same central file, and does that team need IDs and phones?
13. How are the other services tracked today?
