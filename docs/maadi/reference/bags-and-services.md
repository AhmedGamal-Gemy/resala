> Detailed review notes (25 Dec 2026). Spreadsheet links and area names are removed on purpose.
> Where this differs from the main docs one level up, the main docs win.

# Bags and services: تعبئة, كشف تعبئة, تموين, أسقف, ميا وبنا, مسنين, براعم, محو أمية, and إدخال BA:BK

Sources: Excel exports of المعادي 2027 (template, 1 sample family) and المعادي 2026 (387 families in إدخال, rows 4-411, with 21 blank rows between them). Read-only. Aggregates and area names only.

Labels: **[V]** verified in the files; **[I]** inferred. Google checkboxes are not exported as validations, so "checkbox" is inferred from TRUE/FALSE cells. The exports have no edit history or comments.

## 0. Headlines

1. [V] تعبئة is the tab in heavy use: 291 of 387 families, 793 ticks, 1,251 bags, months م 2 to م 8.
2. [V] تموين: 29 families, and all 29 are ticked for exactly months 1-7.
3. [V] The five hidden service tabs are read-only filtered views. They have no tick, date or status column, so the workbook does not record whether a service was delivered.
4. [V] New bug: the area dropdown in كشف تعبئة can offer at most 7 areas, but م 2 and م 3 each had 10 areas and م 5 had 8.
5. The tick-drift risk is real by design [V], but 2026 contains no proof that it happened (section 4).

## 1. Data dictionary

### 1.1 Shared family columns (A:N in تعبئة, تموين and the five service tabs)

All come from one spilled formula in column A. Nothing in A:N is typed next to a listed family. `DATA` = `'إدخال'!$B$4:$O$1003`, so tab column A = إدخال B, B = إدخال C, and so on to N = إدخال O.

| Col | Header | Type | From إدخال | Fill in 2026 تعبئة (of 291) | Fill in تموين (of 29) |
|---|---|---|---|---|---|
| A | م | text code `MA1001`... | B, `=$A$1&1000+A4` | 291 | 29 |
| B | تاريخ الاستكشاف | date (d/mmm/yy) | C | **0** | **0** |
| C | القرية | text | D | 291 | 29 |
| D | المنطقة | text | E | 291 | 29 |
| E | اسم الدليل | text | F | 288 | 29 |
| F | اسم الاسره في الكشف | text | G | 227 | 24 |
| G | صافي الدخل | number | H | 285 | 29 |
| H | الحالة الاجتماعية | text | I | 288 | 29 |
| I | اسم رب المنزل | text | J | 270 | 26 |
| J | رقم بطاقة الأب | 14-digit number | K | 249 | 22 |
| K | اسم ربة المنزل | text | L | 291 | 28 |
| L | رقم بطاقة الأم | 14-digit number | M | 284 | 27 |
| M | رقم للوصول للأسرة | phone stored as number | N | 280 | 29 |
| N | عدد الأفراد | number | O | 290 | 29 |

Validations on these spilled columns (J and L between 2.0E13 and 3.2E13; M between 1.0E9 and 1.599999999E9) do nothing useful, because the cells are formula output. The effective checks are on إدخال K, M and N. Phones are numbers, so the leading 0 is not stored.

### 1.2 تعبئة (headers rows 1-4, data rows 5-1004)

| Cell / col | Header | Kind | Formula or content |
|---|---|---|---|
| A5 | م | formula, spills A:N | `=SORT(FILTER(DATA,'إدخال'!BA4:BA1003=TRUE),4,1)` (by area, ascending) |
| O5:O1004 | عدد الشنط | formula per row | `=IF(N5>=6,2,1)` |
| P:AA, 5-1004 | توزيع الشنط في القوافل الشهرية: م 1 ... م 12 | **typed** checkbox | TRUE/FALSE, all 12,000 cells populated |
| AB5:AB1004 | تراكمي شنط الأسرة | formula per row | `=SUM(COUNTIF(P5:AA5,TRUE))` |
| P2:AA2 | (no label) families that month | formula | `=COUNTIF(P5:P1004,TRUE)` |
| P3:AA3 | (no label) bags that month | formula | `=SUMPRODUCT(P5:P1004,$O$5:$O$1004)` |

Colours: ticked cell purple; O = 1 or 2 in two colours; row B:AB shaded by AB = 1, 2, 3, 4, and red for 5 or more.

### 1.3 كشف تعبئة (selectors row 1, headers row 2, data rows 3-202)

| Cell / col | Header | Kind | Formula or content |
|---|---|---|---|
| B1 / C1 | التوزيعة رقم | **typed** dropdown | list `$J$4:$U$4` (م 1 ... م 12), rejects other values |
| D1 / E1 (merged E1:G1) | المنطقة | **typed** dropdown | list `$I$5:$I$14`, rejects other values |
| H1 | (no label) total bags | formula | `=SUM(H3:H102)` |
| A3:A202 | م | static | 1 to 200, printed even where there is no family |
| B3 | spills B:H | formula | `=FILTER('تعبئة'!I:O,'تعبئة'!D:D=E1,INDIRECT("'تعبئة'!"&XLOOKUP(C1,J4:U4,J3:U3))=TRUE)` |
| B | اسم رب المنزل | from تعبئة I | 33 of 34 filled in the saved م 8 / <area> view |
| C | رقم بطاقة الأب | تعبئة J | 32 / 34 |
| D | اسم ربة المنزل | تعبئة K | 34 / 34 |
| E | رقم بطاقة الأم | تعبئة L | 32 / 34 |
| F | رقم للوصول للأسرة | تعبئة M | 34 / 34 |
| G | عدد الأفراد | تعبئة N | 34 / 34 |
| H | عدد الشنط | تعبئة O | 34 / 34 |
| I3 / I4 / I5 | المطلوب | helper | I4 `=C1`; I5 `=FILTER(J5:U11,J4:U4=I4)` (areas for the chosen month) |
| J3:U3 | helper | static | `p:p` ... `aa:aa` (column addresses for INDIRECT) |
| J4:U4 | helper | static | م 1 ... م 12 |
| J5:U5 | helper, spills down | formula | `=UNIQUE(FILTER('تعبئة'!$D:$D,'تعبئة'!P:P=TRUE))`, and so on to AA |

### 1.4 تموين (headers rows 1-2, data rows 3-102; the sheet ends at row 102)

| Cell / col | Header | Kind | Formula or content |
|---|---|---|---|
| A3 | م, spills A:N | formula | `=FILTER(DATA,'إدخال'!BB4:BB1003=TRUE)` (not sorted) |
| O:Z, 3-102 | توزيع الشنط في القوافل الشهرية: 1 ... 12 | **typed** checkbox | O-U ticked for all 29 families; V-Z empty |
| AA3:AA102 | تراكمي شنط الأسرة | formula | `=SUM(COUNTIF(O3:Z3,TRUE))` |

There is no bag-count column and no monthly total row. Colour rules on AA = 1 to 12 work; an older set points to AB, which is empty.

### 1.5 أسقف, ميا وبنا, مسنين, براعم, محو أمية (hidden, columns A:N only)

| Tab | A3 formula | Families in 2026 |
|---|---|---|
| أسقف | `=FILTER(DATA,'إدخال'!BC4:BC1003=TRUE)` | 65 |
| ميا وبنا | `=FILTER(DATA,'إدخال'!BD4:BD1003=TRUE)` | 12 |
| مسنين | `=FILTER(DATA,'إدخال'!BE4:BE1003=TRUE)` | 5 |
| براعم | `=FILTER(DATA,'إدخال'!BF4:BF1003=TRUE)` | 22 |
| محو أمية | `=FILTER(DATA,'إدخال'!BG4:BG1003=TRUE)` | 25 |

Fill of the shared columns (non-blank cells):

| Tab | A | B | C | D | E | F | G | H | I | J | K | L | M | N |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| أسقف | 65 | 0 | 65 | 65 | 63 | 59 | 63 | 65 | 60 | 57 | 65 | 60 | 64 | 65 |
| ميا وبنا | 12 | 0 | 12 | 12 | 12 | 12 | 12 | 12 | 11 | 10 | 12 | 10 | 12 | 12 |
| مسنين | 5 | 0 | 5 | 5 | 5 | 5 | 5 | 5 | 3 | 3 | 5 | 5 | 5 | 5 |
| براعم | 22 | 0 | 22 | 22 | 19 | 7 | 20 | 20 | 22 | 22 | 22 | 22 | 21 | 22 |
| محو أمية | 25 | 0 | 25 | 25 | 24 | 16 | 25 | 25 | 23 | 23 | 25 | 24 | 24 | 25 |

**Blocks.** Each tab repeats a two-row header plus 100 data rows, with formulas in A3, A105, A207, A309, A411, A513, A615, A717 and A819. The eight lower blocks are the same in all five tabs: `=FILTER(DATA,'إدخال'!BB106:BB1105=TRUE)`, then BB208:BB1207, ... BB820:BB1819. A919:A1001 holds typed numbers 918 to 1000.

- [V] They use the تموين flag, not the tab's own flag, and all eight show `#N/A` in 2026.
- [I] The `#N/A` is probably a size mismatch: the mask runs past إدخال's last row (1003). A no-match result is unlikely for A105, since 25 تموين families sit at row 106 or below.
- [I] Purpose: the layout looks copied from an older تموين tab with one block per month or batch. The colour rules still test column P = 1 to 12, which is empty here. The blocks can be dropped.

### 1.6 إدخال BA:BK (header row 3, count row 2, data rows 4-1003)

BA1 group title: احتياجات الأسر العامة. Row 2 is `=COUNTIF(BA4:BA1003,"true")` and so on for BA:BI.

| Col | Header | Kind | 2026 count | 2027 |
|---|---|---|---|---|
| BA | تعبئة | **formula** `=AND(OR(AT4=TRUE,AU4=TRUE,AW4=TRUE),BB4=FALSE,BG4=FALSE)` | 291 | 1 |
| BB | تموين | typed checkbox | 29 | 0 |
| BC | أسقف | typed checkbox | 65 | 0 |
| BD | ميا و بناء | typed checkbox | 12 | 0 |
| BE | مسنين | typed checkbox | 5 | 0 |
| BF | براعم | typed checkbox | 22 | 0 |
| BG | محو أمية | typed checkbox | 25 | 0 |
| BH | طبيات | typed checkbox, **no tab** | 8 | 0 |
| BI | مشروع | typed checkbox, **no tab** | 28 | 0 |
| BJ | نوع المشروع | typed free text | 28 (14 spellings) | 0 |
| BK | درجة الاستحقاق | typed dropdown A,B | 28 (A 26, B 2) | 0 |

BI, BJ and BK are always filled together. BJ needs a clean list: freezer appears as فريزر 9 and ديب فريزر 3, grocery as بقالة 3 and محل بقالة 1, sewing machine as ماكينة خياطة 3 and مكنه خياطه 1.

## 2. Relationships

| From | To | How |
|---|---|---|
| إدخال AT/AU/AW, BB, BG | إدخال BA | formula, same row |
| إدخال BA | تعبئة A:N | FILTER + SORT by area |
| إدخال BB | تموين A:N | FILTER |
| إدخال BC...BG | five hidden tabs | FILTER |
| تعبئة N | تعبئة O | bag rule |
| **family ↔ monthly tick** | تعبئة P:AA, تموين O:Z | **row position only, no code** |
| تعبئة D, I:O, P:AA | كشف تعبئة | FILTER by area and month |

- Only كشف تعبئة reads تعبئة. No other tab, including تقرير, refers to any tab in this scope. [V]
- تعبئة and تموين are mutually exclusive (rule). أسقف, ميا, مسنين, براعم, طبيات and مشروع can be combined with either.
- Service flags per family, excluding تعبئة: none 226, one 130, two 29, three 2. This needs a many-to-many table.
- 29 families have neither تعبئة nor any service.

## 3. Rules and actual 2026 use

**Automatic flag [V].** BA matches the rule on all 1,000 rows, with no overrides. 322 families are class A, B or مستحق شنط; 28 leave for تموين and 3 for محو أمية, giving 291. By class: A 113, B 25, seasonal eligible 153. Seasonal families are therefore in the monthly rotation: about 2.6 ticks each, against 2.9 for class A.

**Bag rule [V].** 6 or more people = 2 bags, otherwise 1. 166 families get 2 and 125 get 1. One listed family has no size, so it silently gets 1. The count cannot be overridden, although some notes in إدخال AZ mention a bag count.

**Months [V].**

| | م 1 | م 2 | م 3 | م 4 | م 5 | م 6 | م 7 | م 8 | م 9-12 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Families | 0 | 168 | 139 | 74 | 113 | 86 | 103 | 110 | 0 | 793 |
| Bags | 0 | 249 | 232 | 120 | 172 | 134 | 172 | 172 | 0 | 1,251 |
| Areas | 0 | 10 | 10 | 5 | 8 | 5 | 7 | 4 | 0 | |

- Families are **not** served monthly. Ticks per family: 2 for 100 families, 3 for 171, 4 for 20. None has 0 or 1.
- Gap between ticks: 2 months 249 times, 3 months 152, 4 months 57, 5 months 13, 1 month 31.
- 289 of 291 had a first tick in م 2 or م 3. Commonest patterns: 3-6-8 (57), 2-5 (42), 2-4-8 (27), 2-4-7 (25), 3-5-7 (23).
- [I] Distribution is planned by area in rotating groups. The app should offer "tick a whole area for a month", with exceptions.

**Families by area in تعبئة:** <area> 84, <area> 69, <area> 34, <area> 22, <area> 20, <area> 15, <area> 13, <area> 12, <area> 10, <area> 9, <area> 2, <area> 1.

**Cumulative [V].** AB counts months, not bags: 793 shown against 1,251 actual, so 458 bags are missing from the family totals. The monthly totals in row 3 are correct.

**تموين [V].** All 29 families have months 1-7, so 203 ticks. [I] That uniformity suggests filling down in bulk rather than ticking each delivery.

**Which tabs are used:** تعبئة and تموين have typed ticks; كشف تعبئة was last set to م 8 / <area>; the five hidden tabs hold no typed records. Services are used as flags in إدخال only.

## 4. Can ticks drift to the wrong family?

**Mechanism: proven [V].** A:N is one live formula output; P:AA is typed. Nothing ties a tick to a code. The list changes when a family is added, cleared, reclassified, moved to another area, or ticked تموين / محو أمية.

**Size of the effect [V, simulated on 2026 data].** Adding one family at a random position would change the tick history shown for about 65 existing families on average (maximum 119 of 291). Removing one gives about 64. O and AB recalculate, so nothing looks broken.

**Did it happen in 2026? Not provable from these files.**

| Test | Result | Meaning |
|---|---|---|
| Ticks on rows with no family | 0 in تعبئة, 0 in تموين | No orphan evidence. A shift by a few rows need not leave any |
| Static copies or pasted lists | none in the tabs in scope | No workaround found |
| List equals current flags | yes, 291 = 291, all cells match | Names are current; says nothing about ticks |
| Alignment of ticks with area borders | م 5, م 7 and م 8 fit best at zero shift; م 5 and م 8 clearly | Against a large uncorrected shift since those months |
| Same test for م 2, م 3, م 4, م 6 | no clear best position | Uninformative |
| Families with neither م 2 nor م 3 | 2 (one <area>, one <area>) | Oddities, equally explained by real visits |
| Back-to-back months | 31 times, mostly in area-sized groups | Looks like real scheduling |

A small shift, a shift later corrected by hand, or errors inside one area cannot be excluded. Google version history or paper lists could settle it.

**Unexplained anomaly [V].** The exported تموين list is not in the order its formula should give. Families from إدخال rows 26, 34, 71 and 98 come last, after row 407. The set is right and every tick is identical, so there is no visible harm today. The cause is unknown. It is one more reason not to import ticks by position without a check.

**Migration:** export code + month pairs in one snapshot while nobody is editing, then have the team spot-check each area against paper lists.

## 5. 2026 versus 2027

- [V] In this scope, headers, formulas, validations, colour rules and merges are identical. All the bugs below exist in 2027.
- Only differences: data; كشف تعبئة selected month (م 8 against م 1; area <area> in both); helper column I hidden in 2027.
- 2026 never used the visit date (0 of 387 filled); the 2027 sample row has one.
- 2027 has one sample family in تعبئة and no ticks.

## 6. Bugs, risks and capacity

| Severity | Where | Problem |
|---|---|---|
| High | تعبئة P:AA, تموين O:Z | Ticks tied to row position (section 4) |
| High | كشف تعبئة I5 | `FILTER(J5:U11,...)` returns only 7 areas, and E1 rejects anything not listed. By list order, م 2 loses <area>, <area> and <area>; م 3 loses <area>, <area> and <area>; م 5 loses <area>. Fix: J5:U24, and extend the dropdown range |
| Medium | تعبئة AB | Counts months, not bags |
| Medium | تعبئة O | Blank family size gives 1 bag, no override |
| Medium | five hidden tabs, A105...A819 | Wrong flag, offset range, `#N/A` |
| Medium | five hidden tabs | No delivery status or date |
| Low | كشف تعبئة H1 | Sums rows 3-102 only. Largest real list was 55, so it did not matter in 2026 |
| Low | كشف تعبئة A3:A202 | Always numbered to 200, so a print can run on past the last family |
| Low | تعبئة O (blank rows) | Shows 1 on 709 empty rows |
| Low | تموين colour rules | Old rules point to empty AB |
| Low | إدخال AS3 | `COUNTIF(AS5:AS1004,"موسمي")` skips row 4 |
| Low | كشف تعبئة J3:U3 | Column letters stored as text; inserting a column in تعبئة breaks the list silently |

| Tab | Capacity | 2026 volume | Used |
|---|---|---|---|
| إدخال | 1,000 rows | last used row 411 | 41% |
| تعبئة | 1,000 | 291 | 29% |
| كشف تعبئة list / total | 200 / 100 | largest 55 | 28% / 55% |
| كشف تعبئة areas per month | **7** | **10** | **exceeded** |
| تموين | 100 | 29 | 29% |
| أسقف | 100 | 65 | 65% |
| محو أمية / براعم / ميا وبنا / مسنين | 100 each | 25 / 22 / 12 / 5 | at most 25% |

[I] A service tab with more than 100 families would show `#REF!`, because the headers at row 103 block the spill.

## 7. What the printable كشف تعبئة must contain

Current content [V]: month, area, total bags; then per family a serial number, اسم رب المنزل, رقم بطاقة الأب, اسم ربة المنزل, رقم بطاقة الأم, رقم للوصول للأسرة, عدد الأفراد, عدد الشنط. Page setup: A4 portrait, right-to-left, gridlines, centred, no print area and no repeated header row.

Keep all of these. Suggested additions [I], to confirm with the team:
- family code, so the paper list can be entered back reliably;
- family count beside the bag total;
- a received/signature box and the print date;
- the header repeated on each page, and numbering that stops at the last family.

Families can lack a father's name or ID, so the mother's fields must always print. The sheet holds national IDs and phones, so printing should be limited by role.

**Order of work:** a family appears here only after its month is ticked. So ticks are made *before* the list is printed, and may mean "planned", not "delivered". [I] The app should store both states.

## 8. Corrections to the first write-up

1. **§5.3:** right that the lower blocks use BB and are offset. Add: they return `#N/A`, not تموين families, so they are dead rather than misleading.
2. **§5.1:** mechanism confirmed. State that no actual drift was found or can be proven from 2026.
3. **§5.6:** correct but had no effect in 2026. The 7-area limit was missed and matters more.
4. **§3, "Family to Monthly bags, 1 to 12":** it is 0 to 12, and really 2 to 4 per family by month 8.
5. **§2, "Monthly bags":** تموين has no bag count; only تعبئة does.
6. **§4.3:** "seasonal eligible" families are 153 of 291, more than half of the bag list.
7. **§5.8:** confirmed: طبيات (8 families) and مشروع (28) have no tab. The five hidden tabs also have no delivery tracking.
8. **§5.12:** confirmed for this scope: `tdata` (تعبئة B5:N554) is not used.

## 9. Open questions

1. Does a تعبئة tick mean planned or delivered?
2. Is م N a calendar month or a distribution number? تعبئة has no م 1, while تموين has month 1.
3. Should seasonal families be in the regular rotation?
4. Who decides exceptions to the bag count, and should they be recorded?
5. Were the 29 تموين families really served in all seven months?
6. How are أسقف, ميا وبنا, براعم and the other services tracked today: on paper, or in another file?
7. Did staff notice missing areas in كشف تعبئة, and how did they print them?

## 10. Method and limits

Cached values and formulas were both read with openpyxl. Checks run: tab contents against إدخال by code, the BA rule on 1,000 rows, bag rule and totals, tick alignment, and the saved كشف list against the ticks (34 families, 49 bags, exact match). Nothing was recalculated in Google Sheets, so behaviour on overflow is inferred.
