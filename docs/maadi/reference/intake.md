> Detailed review notes (25 Dec 2026). Spreadsheet links and area names are removed on purpose.
> Where this differs from the main docs one level up, the main docs win.

# Intake review: إدخال, عيني, C, تقرير

Independent extraction from the two local exports ("المعادي 2027" and "المعادي 2026").
Aggregates only: no names, IDs, phones or family rows. Cell references give positions, never contents.

**Labels.** [V] = verified in the file (formula, validation or cached value). [I] = inferred.
Counts are 2026 unless stated. Base = **387 family rows** (a row counts if any non-checkbox column C:BK is filled).

## 0. Main points

1. 2026 and 2027 are the same workbook: no differences in headers, formulas, validations or colour rules in these four tabs, apart from three checkbox cells and the lists/data typed into تقرير. [V]
2. **Visit date (إدخال C) is empty on all 387 families in 2026.** Volume by month cannot come from the family records. [V]
3. **A/B is a human judgement, not an income bracket.** Only 6 of 25 B families have income in 750-1500. [V]
4. Exactly one class tick is the norm: 348 families have one, 39 have none, 0 have more than one. [V]
5. **Aid requests of seasonal families go nowhere.** 131 of 171 "مستحق شنط" families have requested items (398 pieces), but عيني takes only A and B. [V]
6. Guide is free text: 43 spellings for about 24-26 guides. [V count, I for the true number]

## 1. Data dictionary

### 1.1 إدخال (A1:BK1003; headers rows 1-3, data rows 4-1003, frozen at C4; A and AY hidden)

One row per family. "Fill" = filled rows out of 387. All dropdown/number validations are strict (invalid input rejected) and allow blank.

| Col | Group (row 1) | Header (row 3, or row 1 if merged) | Type | Typed / formula | Validation | Fill 2026 |
|---|---|---|---|---|---|---|
| A | `MA` (A1, merged A1:B3; prefix) | none | number | typed constant 1..1000, hidden | none | n/a |
| B | same | none (code) | text | `=$A$1&1000+A4` gives MA1001..MA2000 | none | n/a |
| C | عدد الأسر التي تم إدخالها علي الشيت (C1:G2) | `تاريخ الاستكشاف ` (trailing space) | date, or text "العينة العشوائية" | typed | list `'تقرير'!$B$3:$B$22` | **0 (0%)** |
| D | same | القرية | text | typed | **none** | 387 (100%) |
| E | same | المنطقة | text | typed | list `'تقرير'!$F$3:$F$22` | 387 (100%) |
| F | same | اسم الدليل | text | typed | **none** | 379 (98%) |
| G | same | اسم الاسره في الكشف | text | typed | none | 299 (77%) |
| H | `=count(O4:O1003)` (H1:I2, families entered) | صافي الدخل | number, may be negative | typed | none | 370 (96%) |
| I | same | الحالة الاجتماعية | text | typed | list متزوج, آعزب, أرملة, مطلقة | 384 (99%) |
| J | - | اسم رب المنزل | text | typed | none | 358 (93%) |
| K | - | رقم بطاقة الأب | 14-digit number | typed | decimal between 2.0E13 and 3.2E13 | 328 (85%) |
| L | - | اسم ربة المنزل | text | typed | none | 386 (99.7%) |
| M | - | رقم بطاقة الأم | 14-digit number | typed | same as K | 377 (97%) |
| N | - | رقم للوصول للأسرة | 10-digit number (leading 0 lost) | typed | decimal between 1.0E9 and 1.599999999E9 | 371 (96%) |
| O | - | عدد الأفراد | number | typed | none | 386 (99.7%) |
| P | العرائس (P1:P2) | `اسم العروسة ` | text | typed | none | 17 |
| Q | مخطوبة (label for count) | رقم بطاقة العروسة | 14-digit number | typed | **none** | 13 |
| R | `=COUNTIF(S4:S1003, Q1)` | اسم العريس | text | typed | none | 12 |
| S | مكتوب كتابها (label for count) | حالة العروسة | text | typed | list مخطوبة, مكتوب كتابها | 17 |
| T | `=COUNTIF(S4:S1003, S1)` (T1:U2) | ميعاد الخطوبة | mixed | typed | none | 12 |
| U | same | ميعاد الزواج | mixed | typed | none | 13 |
| V-AL | المساعدات العينية (V1:AL1) | 17 items, see below | quantity | typed | none | see below |
| AM-AR | التالف (AM1:AR1) | 6 items, see below | quantity | typed | none | see below |
| AS | نوع الاستكشاف | row 2 `=countif(AS4:AS1003,"عام")`; row 3 `=countif(AS5:AS1004,"موسمي")` | text | typed | list عام, موسمي | 387 (100%) |
| AT | العام (AT1:AV1) | `A "0-750"` | checkbox | typed | checkbox | 126 ticked |
| AU | same | `B "750-1500"` | checkbox | typed | checkbox | 25 |
| AV | same | `"الدخل عالي جدا"` | checkbox | typed | checkbox | 17 |
| AW | موسمي (AW1:AX1) | مستحق شنط | checkbox | typed | checkbox | 171 |
| AX | same | غير مستحق | checkbox | typed | checkbox | 9 |
| AY | - | none, hidden | number | `=COUNTIF(AT4:AX4,true)` (missing on row 397) | none | helper |
| AZ | - | ملاحظات | text | typed | none | 266 (69%) |
| BA | احتياجات الأسر العامة (BA1:BI1) | تعبئة | boolean | `=and(or(AT4=true,AU4=true,AW4=true),BB4=false,BG4=false )` | none | 291 true |
| BB | same | تموين | checkbox | typed | checkbox | 29 |
| BC | same | أسقف | checkbox | typed | checkbox | 65 |
| BD | same | ميا و بناء | checkbox | typed | checkbox | 12 |
| BE | same | مسنين | checkbox | typed | checkbox | 5 |
| BF | same | براعم | checkbox | typed | checkbox | 22 |
| BG | same | محو أمية | checkbox | typed | checkbox | 25 |
| BH | same | طبيات | checkbox | typed | checkbox | 8 |
| BI | same | مشروع | checkbox | typed | checkbox | 28 |
| BJ | - | نوع المشروع | text | typed | none | 28 (all BI families) |
| BK | - | درجة الاستحقاق | text | typed | list A, B | 28 (26 A, 2 B) |

The "checkbox" entries are inferred from stored TRUE/FALSE in every row; xlsx export drops Google's checkbox validation. [I]

Row 2 totals: V:AR `=sum(X4:X1003)`; AT:BI (except AY, AZ) `=countif(X4:X1003, "true")`.

**Item names, V3:AL3** come from one formula in V3 that spills across:
`=IMPORTRANGE("<spreadsheet-url>","list!B1:R1")`
AM3:AR3 are typed.

| Col | Item | Families | Pieces | | Col | Item | Families | Pieces |
|---|---|---|---|---|---|---|---|---|
| V | سرير 120 | 186 | 255 | | AH | منظم | 9 | 9 |
| W | مرتبة 120 | 194 | 256 | | AI | أنبوبة | 19 | 19 |
| X | بطانية | 111 | 146 | | AJ | مسطح | 0 | 0 |
| Y | لحاف | 0 | 0 | | AK | سخان غاز | 0 | 0 |
| Z | مروحة | 14 | 15 | | AL | سخان كهرباء | 0 | 0 |
| AA | غ. عادية | 18 | 18 | | **AM** | شعلة (damaged) | 51 | 51 |
| AB | غ. هاف | 130 | 130 | | **AN** | بوتاجاز (damaged) | 39 | 39 |
| AC | ثلاجة | 16 | 16 | | **AO** | فرن (damaged) | 2 | 2 |
| AD | سرير خشب | 0 | 0 | | **AP** | مسطح (damaged) | 7 | 7 |
| AE | مرتبة 150 | 3 | 3 | | **AQ** | غسالة (damaged) | 45 | 46 |
| AF | ب. فرن | 158 | 158 | | **AR** | ثلاجة (damaged) | 5 | 5 |
| AG | ب. عروسة | 4 | 4 | | | | | |

Quantities are only ever 1, 2 or 3. Beds and mattresses go up to 3, blankets to 2; everything else is 1 except two single cases of 2 (fan, damaged washing machine).

**Colour rules that carry meaning** [V]

| Cells | Condition | Effect | Meaning |
|---|---|---|---|
| K, M, N | value repeats in the same column | orange (N has its own colour rule too) | possible duplicate |
| Q | value repeats in Q | coloured | duplicate bride ID |
| K, M, N | J or L filled, cell empty | red | **required once a parent name exists** |
| N, O | G filled, cell empty | red | **phone and size required once a list name exists** |
| K, M:O | filled | pale yellow (overrides the red) | done |
| P:U | S = مخطوبة / مكتوب كتابها | pink / blue | bride status |
| AT:AX | AY > 1 | red | more than one class |
| AT:AX | ticked | green | |
| AT:AV / AW:AX | AS = عام / موسمي | text becomes visible | only the matching group applies |
| BJ:BK | BI = TRUE | pale yellow | project details needed |

### 1.2 عيني (A1:AS1003; rows 304-503 and 804-1003 are hidden)

A read-only view of A and B families. Everything is formula-driven.

| Range | Header | Formula |
|---|---|---|
| A4 (A4:A503), A504 (A504:A1003) | none | typed vertical titles: "الأسر ذات الاستحقاق A" / "... B" |
| B4 → spills B:AR | الكود, then إدخال C:AR | `=sort(FILTER(AllData, 'إدخال'!AT4:AT1003=true),4,1)`; sort column 4 = المنطقة |
| B504 → spills B:AR | same | `=FILTER(AllData, 'إدخال'!AU4:AU1003=true)`; **not sorted** |
| C:O | same headers as إدخال C:O | spill |
| P:U | في حالة وجود عروسة (P1:U2), same six bride headers | spill |
| V:AL | المساعدات العينية; row 3 `='إدخال'!V3` ... `AL3` | spill; row 2 `=sum(V4:V1003)` |
| AM:AR | التالف; شعلة, بوتاجاز, فرن, مسطح, غسالة, ثلاجة (typed) | spill; row 2 sums |
| AS4:AS1003 | ملاحظات | `=XLOOKUP(B4,'إدخال'!B:B,'إدخال'!AZ:AZ)` per row |

`AllData` = `'إدخال'!$B$4:$AR$1003`. Validations on K, M, N (M6 missing) have no use because the cells are spill output.
2026: 151 rows = 126 A + 25 B. All match إدخال ticks and the A block is sorted by area. 107 of 151 have notes.

### 1.3 C (A1:K201): families with income too high

| Col | Header | Content |
|---|---|---|
| A | م | typed 1..200 |
| B | الكود | B2 `=FILTER('إدخال'!B4:B1003,'إدخال'!AV4:AV1003=true)` |
| C, D, E | القرية, المنطقة, اسم الدليل | C2 `=FILTER('إدخال'!D4:F1003,'إدخال'!AV4:AV1003=true)` |
| F-K | اسم رب المنزل, رقم بطاقة الأب, اسم ربة المنزل, رقم بطاقة الأم, رقم للوصول للأسرة, عدد الأفراد | F2 `=FILTER('إدخال'!J4:O1003,'إدخال'!AV4:AV1003=true)` |

2026: 17 rows. 2027: `#N/A` because nobody is ticked. No other tab reads C. Income, list name and marital status are left out.

### 1.4 تقرير (A1:L22): lookup lists plus dashboard

| Range | Header | Type | Content |
|---|---|---|---|
| A3:A22 | الإستكشافات: م | typed | 1..20 |
| B3:B22 | التاريخ | typed | "العينة العشوائية", then 19 Fridays 2025-11-07 to 2026-03-13. **Source of the إدخال C dropdown** |
| C3:C22 / D3:D22 | عام / موسمي | typed by hand | visits made that day |
| F3:F22 | المناطق: المنطقه | typed | area names. **Source of the إدخال E dropdown**, 20 slots |
| G3:G22 | العدد | formula | `=COUNTIF('إدخال'!$E:$E,F3)` |
| H11:H19 | none | typed helper | column letters BA..BI |

| Cell | Label | Formula | 2026 | 2027 |
|---|---|---|---|---|
| J3 | إجمالي الإستكشافات العامة | `=SUM(C3:C22)` | 266 | 90 |
| J4 | إجمالي الإستكشافات الموسمية | `=SUM(D3:D22)` | 230 | 0 |
| J5 | إجمالي ما تم تقييمه حتى الأن "عام فقط" | **typed number** | 169 | 90 |
| J6 | إجمالي ما تم إدخاله حتى الأن | `='إدخال'!H1` | 386 | 1 |
| I7 / K7 | إدخال (**also the tab name used by INDIRECT**) | `=sum(K8:K10)` | 63.2% | 1.1% |
| J8, K8 | عدد الأسر المستحقة A | `='إدخال'!AT2`, `=iferror(J8/J3,0)` | 126, 47.4% | 1 |
| J9, K9 | عدد الأسر المستحقة B | `='إدخال'!AU2`, `=iferror(J9/J3,0)` | 25, 9.4% | 0 |
| J10, K10 | عدد الأسر ذو الدخل العالي | `='إدخال'!AV2`, `=iferror(J10/J3,0)` | 17, 6.4% | 0 |
| J11, K11:K12 | عدد الموسمي المستحقة | `='إدخال'!AW2`, `=(J11+J12)/J4` | 171, 78.3% | 0, #DIV/0! |
| J12 | عدد الموسمي الغير مستحق | `='إدخال'!AX2` | 9 | 0 |
| J13 | عدد أسر التعبئة والإطعام | `=INDIRECT($I$7&"!"&H11&"2")` (BA) | 291 | 1 |
| J14 | عدد أسر التموين | same with H12 (BB) | 29 | 0 |
| J15 | عدد الأسر المستحقين أسقف | H13 (BC) | 65 | 0 |
| J16 | عدد الأسر المستحقين ميا | H14 (BD) | 12 | 0 |
| J17 | عدد الأسر لمسنين | H15 (BE) | 5 | 0 |
| J18 | عدد الأسر لبراعم | H16 (BF) | 22 | 0 |
| J19 | عدد الأسر لمحو أمية | H17 (BG) | 25 | 0 |
| J20 | عدد الأسر لطبيات | H18 (BH) | 8 | 0 |
| J21 | عدد الأسر لمشاريع | H19 (BI) | 28 | 0 |

The helper letters sit two rows above the formulas that use them. The mapping is correct.

## 2. Relationships

**Into these tabs**

| From | To | How |
|---|---|---|
| Central file, tab `list` B1:R1 | إدخال V3:AL3 | IMPORTRANGE (item names, by position) |
| تقرير B3:B22, F3:F22 | إدخال C, E | dropdown |
| إدخال B:AR | عيني | FILTER on AT, then AU |
| إدخال AZ | عيني AS | XLOOKUP by code |
| إدخال B, D:F, J:O | C | FILTER on AV |
| إدخال E, H1, row 2 totals | تقرير G, J | COUNTIF, direct refs, INDIRECT |

**Out to the other tabs** [V]

| Source | Used by |
|---|---|
| إدخال A1 (`MA`) | الإعادة A1, تم نزول A1, طلبية A4 |
| عيني E, F, J:O, V:AL | الإعادة B:Z rows 4-303, `XLOOKUP($A$1&$A4, 'عيني'!$B:$B, ...)` |
| عيني V3:AL3 | الإعادة J3:Z3 and AF3:AV3; تم نزول J3:Z3 |
| `DATA` (إدخال B4:O1003) where BA | تعبئة A5, `=sort(FILTER(DATA,...),4,1)` |
| `DATA` where BB / BC / BD / BE / BF / BG | تموين / أسقف / ميا وبنا / مسنين / براعم / محو أمية, cell A3 |

BH, BI, BJ, BK, AX, C (tab) and عيني AM:AS feed no other tab, apart from the counts in تقرير.
Because الإعادة reads عيني, **only A and B families can have a re-visit**. 2026: 46 re-visit codes, all A, no duplicates; 105 of 151 A/B families are not on الإعادة.

## 3. Business rules, and what people do

### 3.1 Class against income (H)

| Class | Families | Income missing | Negative | 0-750 | 750-1500 | >1500 | Median |
|---|---|---|---|---|---|---|---|
| A "0-750" | 126 | 0 | 58 | 55 | 12 | 1 | 10 |
| B "750-1500" | 25 | 0 | 14 | 2 | **6** | 3 | -540 |
| الدخل عالي جدا | 17 | 2 | 3 | 1 | 0 | 11 | 2,560 |
| مستحق شنط | 171 | 6 | 107 | 35 | 18 | 5 | -290 |
| غير مستحق | 9 | 0 | 3 | 1 | 0 | 5 | 1,785 |
| none | 39 | 9 | 23 | 3 | 0 | 4 | -340 |

- Treating a negative as below 750, A matches its label for 113 of 126 (90%), B for 6 of 25 (24%), "too high" for 11 of 15 with income (73%).
- 208 of 370 incomes are negative, so H is probably income minus expenses [I].
- Income per person does not explain it either: no B family falls in 750-1500 per person.
- App: suggest a class from income, but let the evaluator choose, and ask for a reason on mismatch.

### 3.2 Class ticks and visit type

- Visit type is always filled: 211 موسمي, 176 عام.
- Ticks always fit the type: عام only gets A/B/too high, موسمي only gets مستحق/غير مستحق. No exceptions.
- No class: 39 (31 موسمي, 8 عام). 17 of them are literacy families (BG), so literacy may be an alternative outcome [I].
- App: one field `class` with five values plus "not evaluated", limited by visit type.

### 3.3 Services

- تعبئة formula matches the ticks on all 387 rows.
- تموين and محو أمية never occur together (0).
- Services ticked per family, excluding تعبئة: 0 = 226, 1 = 130, 2 = 29, 3 = 2.
- They are not limited to eligible families: "too high" families have 6 أسقف, 2 محو أمية, 1 تموين, 1 طبيات, 1 مشروع.
- مشروع, نوع المشروع and درجة الاستحقاق are always filled together (28 of 28). Project grade differs from family class (4 B-class families have grade A).
- نوع المشروع is free text: 14 spellings in 28 rows (fridge/freezer and sewing machine each written several ways).

### 3.4 Items

| Class | Families with a requested item | Pieces requested | Damaged pieces |
|---|---|---|---|
| A | 125 of 126 | 509 | 96 |
| B | 20 of 25 | 67 | 12 |
| Too high | 4 of 17 | 17 | 1 |
| مستحق شنط | **131 of 171** | **398** | 35 |
| none | 17 of 39 | 38 | 6 |

- Swap pattern, strongly supported by data but not enforced: damaged stove/oven goes with ب. فرن (92 of 95); damaged washing machine with a requested one (44 of 45); damaged fridge with a requested one (5 of 5). The reverse is weaker: 66 of 158 ب. فرن requests have no damaged item.
- غ. عادية and غ. هاف are never both requested.
- Bed and mattress quantities are equal in 167 of 202 families that request either.
- ب. عروسة: all 4 are families with a bride.

### 3.5 Family and identity data

- Marital status: متزوج 317, أرملة 46, مطلقة 20, آعزب 1, blank 3. Father name is filled for 35 of 46 widows, so J does not mean "living in the home".
- Family size 1 to 11, most often 6 (107), then 5 (77), 7 (68).
- IDs: every K, M, Q value has 14 digits and every phone has 10. Validation works on length, not on meaning:

| Check | Father K (328) | Mother M (377) | Bride Q (13) |
|---|---|---|---|
| Impossible birth date | 3 | 2 | 0 |
| Unknown governorate code | 0 | 2 | 0 |
| Gender digit does not fit the column | 11 | 5 | 1 |
| Born before 1930 | 4 | 0 | 0 |

- 2 families have no ID at all; 16 have no phone (13 موسمي).
- Duplicates: 1 father ID on 2 rows; mother IDs all unique; 5 phones on 2 rows each. Phone sharing can be legitimate.
- **Not caught by the colour rule, because it only compares within one column:** 4 IDs appear both as father and mother; 2 of them inside the same row.
- Father names repeated: 1 pair. Mother names repeated: 0.
- Phones start with 11 (350), 10 (12), 12 (5), 15 (4) after the lost zero.

### 3.6 Free text

- **Area:** 100% from the list, 12 used. `<area> ` has a trailing space in the list itself (تقرير F3) and so on all 29 families.
- **Village:** no list, but one value everywhere (<area>).
- **Guide:** 43 spellings; 35 after trimming spaces; 26 after unifying أ/ا, ة/ه, ى/ي; about 24 allowing for near matches. 66 rows have extra spaces. 4 guides work in 2 areas each; the other 22 in one.
- **List name (G):** 170 of 176 عام families have it, but only 129 of 211 موسمي. Usually 2-3 words; it equals the mother's name in 17 rows and never the father's.
- **Notes:** short (median 16 characters, max 117), no phone-like numbers. Most common keywords: appliances (27), beds/blankets (11), تموين (9), bride/marriage (7).
- **Bride dates:** T has 8 dates (one is year 1905, a typing error), 3 bare years, 1 text. U has 7 dates, 5 text, 1 bare year. Need an "approximate" option.

## 4. Volumes

| Measure | 2026 |
|---|---|
| Family rows | 387 (rows 4-411, 21 blank rows between) |
| Counted by H1 / J6 | 386 (one family has no size) |
| عام / موسمي | 176 / 211 |
| Capacity | 1,000 rows, 39% used |

| Area | Total | عام | موسمي |
|---|---|---|---|

<area> and بدون منطقة are listed but unused.

**By month.** Family dates are empty, so the only source is the hand-typed table in تقرير:

| Month | عام | موسمي |
|---|---|---|
| Random sample (no date) | 78 | 13 |
| Nov 2025 | 88 | 58 |
| Dec 2025 | 0 | 59 |
| Jan 2026 (2 Jan only) | 100 | 100 |
| Feb-Mar 2026 | 0 | 0 |
| **Total** | **266** | **230** |

- The typed total is 496 visits against 387 entered: 90 عام and 19 موسمي are missing from إدخال, or the typed counts are off.
- The round 100/100 on 2 Jan looks like an estimate [I].
- Intake is a burst: up to 200 families in one day. This sets the concurrent-entry load.

## 5. 2026 against 2027

| Aspect | Result |
|---|---|
| Headers, formulas, validations, colour rules, merges, named ranges, hidden columns | identical |
| Checkbox gaps | rows 397-399 have no cells in AT, AU, AV in both files; AX also missing there in 2026 only. AY397 has no formula in both |
| Area list (تقرير F) | 2026: 14 areas. 2027: 6 areas (<area>, <area>, النادي, <area> الشرعية, <area>, <area> معاذ بن جبل) |
| Visit dates (تقرير B) | **the same 2025-11 to 2026-03 dates in both** |
| Visit counts | 2027 has one entry: 90 عام on 2025-12-05 |
| Data | 2027: 1 family in row 4; row 5 has only a visit type |

## 6. Bugs and risks

### High
1. **Seasonal requests are lost** (see 3.4): عيني B4 and B504 read only AT and AU. Confirm whether this is intended.
2. **The code is a row position** (إدخال B, from A). It holds only while nobody sorts, or inserts or deletes rows. The B formula follows A, so sorting A with the rest keeps it; sorting C:BK alone moves every family to a new code. Deleting a row loses a code.
3. **No visit date is recorded** (إدخال C, 0 of 387), so nothing can be reported by date.
4. **عيني overflow:** more than 500 A families hit A/B row 504 and the whole A list becomes #REF!. That empties الإعادة too. 126 used so far. **It fails earlier in practice:** rows 304-503 and 804-1003 are hidden, so the 301st A family and the 301st B family are already invisible.

### Medium
5. **تقرير J5 is typed.** 2026 shows 169, but A + B + too high = 168.
6. **تقرير percentages** divide entered families by hand-typed visit counts (K8:K11), so they mix two sources.
7. **2027 dates are last season's** (تقرير B4:B22). The dropdown will reject real 2027 dates until they are replaced.
8. **Duplicate check misses father/mother cross-matches** (إدخال K against M), and it warns without blocking.
9. **INDIRECT by text** (تقرير J13:J21): renaming إدخال, changing I7 or inserting columns breaks or silently shifts the counts.
10. **Item names are matched by position** to the external file. If central reorders `list!B1:R1`, existing quantities change meaning. If access is lost, all item headers fail.
11. **Rows 397-399** lack checkboxes for A, B and too high; AY397 is missing, so a double tick there would not turn red.

### Low
12. إدخال AS3 counts `AS5:AS1004`, so a موسمي family in row 4 is not counted. No effect in 2026.
13. H1 counts families by size (O), so a family without a size is missed (386 against 387).
14. إدخال AS2 in 2027 shows 2 for 1 family because of the stray value in AS5.
15. تقرير K11 has no IFERROR: #DIV/0! in 2027.
16. عيني colour rule on B4:U1003 is `#REF!=True` (dead). AS shows #N/A on every unused row; C shows #N/A when empty.
17. Phones and IDs are stored as numbers: leading zero lost on phones. The app should store text.
18. The area list has 20 slots; the dropdown and counts stop at F22.
19. مسطح and ثلاجة appear both as requested (AJ, AC) and damaged (AP, AR). They must be keyed by column, not by name.

## 7. Corrections to the first write-up

| Write-up | Correction |
|---|---|
| Code = MA + (1000 + row number) | It is 1000 + the serial in hidden column A, which is row number **minus 3** |
| "No formula connects net income to A/B" | Correct, and the data goes further: B does not follow its income label |
| Visit date is a family field and a relationship | It exists but was never used in 2026 |
| Duplicates "are highlighted" | Correct, but within one column only; father/mother cross-matches are missed |
| Damaged-item swap (inferred from colours) | Now supported by data: 141 of 145 cases |
| J5 shown as 90 | 90 is the 2027 value; 2026 has 169 against a real 168 |
| Not mentioned | Red "required" colours for K, M, N, O; class is mutually exclusive and tied to visit type; seasonal requests never reach عيني; stale 2027 dates; AS3 offset; H1 undercount; rows 397-399; project grade is separate from family class |
| Suggested `guides` table | Needed: 43 spellings to merge first. Also add `villages`, `project_types` and `visits` (date, area, planned count) |

Confirmed as written: data flow for these tabs, the تعبئة rule, عيني ordering, the 500-row limit (visible limit is 300), K11, and no tab for طبيات/مشروع.
Not checked here: rules inside الإعادة, طلبية, تعبئة, كشف تعبئة, تموين, تم نزول.

## 8. Questions for the team

1. Should items requested for seasonal families be delivered, or only recorded?
2. What makes a family B rather than A?
3. How is صافي الدخل calculated, and why is it often negative?
4. Is a family with no class "not evaluated yet", or is literacy an outcome of its own?
5. Why is the visit date left blank? Should the app fill it from the visit day?
6. When the same ID or phone appears twice, block or warn?
7. Were the 109 visits missing from إدخال rejected, or never entered?
8. Do codes restart at MA1001 each year? If so the app key must be year + code.
