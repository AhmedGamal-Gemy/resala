# Current system

2026 and 2027 have the same 15 tabs, formulas and bugs. Counts below are from 2026.

## Flow

```mermaid
flowchart TD
  CEN[("الطلبية المركزية (8 branches)")] -->|item names, prices| IN
  RPT["تقرير: area and date lists"] -->|dropdowns| IN["إدخال: 387 families"]
  IN -->|class A or B| AY["عيني: 151"]
  AY -->|code typed by hand| RE["الإعادة: 46"]
  RE -->|code typed again| ORD["طلبية: one convoy at a time"]
  ORD -->|"A1:AI304, live"| CEN
  RE -->|delivered tick| DN["تم نزول: 27"]
  IN -->|تعبئة| TB["تعبئة: 291"] -->|month + area| KT["كشف تعبئة: printed list"]
  IN -->|تموين| TM["تموين: 29"]
  IN --> SV["Hidden: أسقف 65, ميا وبنا 12, مسنين 5, براعم 22, محو أمية 25"]
  IN -->|income too high| C["C: 17"]
```

## Rules

| # | Rule | Enforced today? |
|---|---|---|
| 1 | Code = `MA` + (1000 + serial in hidden column A) | Formula, tied to the row |
| 2 | One class per family. عام: A, B, too high. موسمي: eligible, not eligible | No, but always followed |
| 3 | Class is a human decision. Only 6 of 25 B families fit the 750-1500 label | No |
| 4 | تعبئة = (A or B or seasonal eligible), not تموين, not محو أمية | Formula |
| 5 | Bags = 2 for 6+ people, else 1 | Formula, no override |
| 6 | Only A and B families can reach الإعادة. In 2026 only A did | Partly |
| 7 | Order uses after-visit quantities if their total is above 0, otherwise the whole original request | Formula |
| 8 | Budget = quantity x price list. No limit exists | Formula |
| 9 | Damaged item expected when an oven, washer or fridge is given | Colours only |
| 10 | Duplicate IDs and phones are coloured, not blocked | Colours only |

**On rule 9:** a reported damaged item nearly always goes with a matching request (141 of 145). The reverse is weaker: only 14 of 20 oven families and 10 of 18 washer families had one confirmed. Warn, do not block.

## Appliance workflow

Requested → number typed in الإعادة → visited (نعم / مؤجل / ملغي) → coupon tick (BD) → ordered → delivered (BF + convoy date).

Of 46 families: 27 delivered, 10 visited but not delivered, 1 postponed, 2 cancelled, 6 with no result. BD does not work as a clear step: 5 ordered families lack it, and 5 have it without being ordered or delivered.

## Problems the app must fix

| Severity | Problem |
|---|---|
| High | Bag ticks in تعبئة and تموين belong to a row position, not a family. Adding one family can change about 65 histories. Proven as a mechanism; not proven to have happened in 2026 |
| High | طلبية rows 5-10 read the next row's code and row 11 is `#REF!`. A code in A5 is lost |
| High | A cancelled or postponed family can be ordered with its full original request |
| High | طلبية is overwritten for each convoy. Past orders, prices and ordered-versus-delivered differences are lost |
| High | The central file reads the **2026** Maadi file. 2027 orders will not reach it until it is relinked |
| High | National IDs and phones are copied into the central file |
| Decide | 131 seasonal families have 398 requested pieces that never leave إدخال |
| Medium | كشف تعبئة offers at most 7 areas per month; two months had 10 |
| Medium | Family bag totals count months, not bags (793 shown, 1,251 actual) |
| Medium | Visit date is blank for all 387 families |
| Medium | Same ID as father and mother is not detected (4 cases) |
| Medium | عيني shows only 300 families per class; the rest are in hidden rows |
| Medium | 2027 still has last season's visit and convoy dates, and price list 1 |
| Low | Guide names are free text: 43 spellings for about 25 people |
| Low | Services in the hidden tabs have no delivery record. طبيات and مشروع have no tab |

## Contract with the central file

Whatever replaces the sheet must still provide a tab named exactly `طلبية` with this block:

| Cells | Content |
|---|---|
| A1, D1, E2 | family count, total cost, price list |
| A3:C3 | convoy day, month, year |
| F2:V2, F3:AB3, F4:AB4 | prices, totals, item names |
| Row 5 on, A:AI | one family per row, same columns as today |

The 17 + 6 items are matched **by position**, so their order must not change.
