> Detailed review notes (25 Dec 2026). Spreadsheet links and area names are removed on purpose.
> Where this differs from the main docs one level up, the main docs win.

# Re-visit, order, delivery and central file (الإعادة، طلبية، تم نزول، الطلبية المركزية)

Source: Excel exports of 25 Dec 2026. **[V]** = checked in the files. **[I]** = inferred, needs confirming.
Aggregates only; no names, IDs, phones or family rows.

Files:

| File | Spreadsheet ID | Basis |
|---|---|---|
| المعادي 2027 | `<spreadsheet-id>` | link given by the user |
| المعادي 2026 | `<spreadsheet-id>` | link in central المعادي!A1; its imported block is identical to the 2026 export (0 differing cells) [V] |
| الطلبية المركزية | `<spreadsheet-id>` | link in both Maadi files |

## 1. Headline findings

1. **The central file reads the 2026 Maadi file, not 2027.** All 8 branch tabs are linked to 2026 files. Until central المعادي!A1 is relinked, orders typed in 2027 will not reach the central file. [V]
2. **طلبية is a one-convoy scratch sheet, not a history.** It holds 5 codes now. All 27 delivered families have gone from it. [V]
3. **الإعادة is the only durable record**, and it stores no order date, no year and no record of what was ordered versus delivered. [V]
4. **The BD tick is not a gate before ordering.** All 5 families now in the order have BD = false, and 5 visited families have BD = true but are in neither the order nor the delivered list. [V] Its real meaning needs asking.
5. **A cancelled or postponed family can be ordered in full.** With nothing entered after the visit, طلبية falls back to the original request and never checks AB. [V from formula; no such family is in the current order]
6. **The price "lists" behave like price versions over time.** Convoys from May to July use list 2; August to October use list 3. [V] Meaning [I]
7. **Damaged-item swap is common, not enforced:** 14 of 20 oven families and 10 of 18 washer families in Maadi have a damaged item confirmed. [V]

## 2. Data dictionary

Fill = non-blank cells among the 46 families in 2026 (rows 4-49). A blank can mean zero.
Item order, used everywhere: سرير 120، مرتبة 120، بطانية، لحاف، مروحة، غ. عادية، غ. هاف، ثلاجة، سرير خشب، مرتبة 150، ب. فرن، ب. عروسة، منظم، أنبوبة، مسطح، سخان غاز، سخان كهرباء.

### 2.1 الإعادة (data rows 4-303, price rows 304-306 hidden)

| Col | Header | Type | Source | Allowed values | Fill 2026 |
|---|---|---|---|---|---|
| A | `='إدخال'!A1` (MA) | number, e.g. 1009 | typed | none; duplicates turn red | 46 |
| B | المنطقة | text | lookup عيني E | | 46 |
| C | الدليل | text | lookup عيني F | | 46 |
| D | اسم رب الأسرة | text | lookup عيني J | | 44 |
| E (hidden) | الرقم القومي لرب الأسرة | number | lookup عيني K | | 40 |
| F | اسم ربة الأسرة | text | lookup عيني L | | 46 |
| G (hidden) | الرقم القومي لربة الأسرة | number | lookup عيني M | | 44 |
| H | رقم الهاتف | number | lookup عيني N | | 46 |
| I | عدد الافراد | number | lookup عيني O | | 46 |
| J:Z | من الشيت الاونلاين: 17 items requested | number | lookup عيني V:AL | | 0-37 each |
| AA | ميزانية الأسرة قبل الإعادة | money | formula | | 42, plus 4 errors |
| AB | تم زيارة الأسرة ؟ | text | typed | `نعم,مؤجل,ملغي` | 40 |
| AC | no header | | unused; holds nothing | | 0 |
| AD | ليستة الأسعار | text | typed | `$AB$304:$AB$306` | 42 |
| AE | عدد الأجهزة بعد الإعادة | number | formula | | 46 |
| AF:AV | بعد الاعادة: 17 items after the visit | number | typed | decimal, minimum 0 | table below |
| AW:BB | تـأكيــــد التـــالـــف: شعلة، بوتاجاز، فرن، مسطح، غسالة، ثلاجة | number | typed | decimal, minimum 0 | 11, 3, 1, 0, 12, 0 |
| BC | ميزانية الأسرة بعد الإعادة | money | formula | | 42, plus 4 errors |
| BD | تسليم الكوبون وتجهيز للطلبية | checkbox | typed | true/false | 33 true |
| BE | ملاحظات | text | typed | | 10 |
| BF | نزول المساعدات (count in BF1) | checkbox | typed | true/false | 27 true |
| BG | تاريخ القافلة | text, no year | typed | 8 fixed values: `26/أبريل,25/مايو,26/يونيو,17/يوليو,31/يوليو,21/أغسطس,25/سبتمبر,23/أكتوبر` | 27 |

All list and number rules reject bad input.

Formulas (row 4):

```
B4   =ARRAYFORMULA(XLOOKUP($A$1&$A4, 'عيني'!$B:$B, 'عيني'!E:E))
     C→F  D→J  E→K  F→L  G→M  H→N  I→O  J…Z → V…AL (same pattern)
AA4  =IFS($AD4=$AB$304, SUMPRODUCT(J4:Z4,$AF$304:$AV$304),
          $AD4=$AB$305, SUMPRODUCT(J4:Z4,$AF$305:$AV$305),
          $AD4=$AB$306, SUMPRODUCT(J4:Z4,$AF$306:$AV$306))
AE4  =SUM(AF4:AV4)
BC4  = same as AA4 but on AF4:AV4
I1   =COUNT(A4:A306)          BF1 =COUNTIF(BF4:BF1003,true)
J2   =SUM(IFERROR(J4:J303,0))   (J:Z and AF:AV)     AW2 =SUM(AW4:AW303)  (AW:BB)
J3, AF3 … ='عيني'!V3 …         (item names)
AF304 =IMPORTRANGE(AE304,"list!b2:r4")   AE304 is a link to the central file
AB304:AB306 = الأسعار الأولى / "الأسعار الثانية " / الأسعار الثالثة   (typed; the second has a trailing space)
```

The lookups are exported as single-cell array formulas; whether the live cell has a visible ARRAYFORMULA wrapper was not checked.

Colour rules: duplicate code red; BD = true turns A:BE green with strikethrough; BF = true turns BF green; نعم shades AF:AV; ب. فرن (AP) shades AW:AZ; washers (AK+AL) shade BA; fridge (AM) shades BB. One dead rule (`#REF!=True`, A5:A8).

### 2.2 طلبية (rows 5-304; hidden price rows 305-308)

| Col | Header | Source |
|---|---|---|
| A | `='إدخال'!A1` | typed code. Number rule (≥1001) covers only A6, A12:A15, A22:A304 in 2026, and A12:A14, A22:A304 in 2027 |
| B, C, D, E | المنطقة، الدليل، اسم رب الأسرة، اسم ربة الأسرة | lookup الإعادة B, C, D, F |
| F:V | الأجهزة: 17 items | after-visit quantity, else requested |
| W:AB | التالف: 6 items | lookup الإعادة AW:BB |
| AC, AD, AE, AF | عدد الأفراد، الرقم القومي للأب، الرقم القومي للأم، رقم الهاتف | lookup الإعادة I, E, G, H |
| AG | blank divider | |
| AH, AI | عدد الأجهزة، عدد التوالف | `=SUM(F5:V5)`, `=SUM(W5:AB5)` |

Header cells:

| Cell | Meaning | Formula or value |
|---|---|---|
| A1 | family count | `=COUNTIF(A6:A304,">1000")` |
| D1 | توتال الطلبية | `=SUMPRODUCT(F2:V2,F3:V3)` |
| A3, B3, C3 | تاريخ القافلة: day, month, year | typed; B3 is a month dropdown. 2026: 22 / أكتوبر / 2026. 2027: blank / فبراير / blank |
| E2 | price list for the whole order | dropdown from B306:B308 |
| F2:V2 | unit prices | `=IFS($E$2=$B$306,F306,$E$2=$B$307,F$307,$E$2=$B$308,F$308)` |
| F3:AB3 | totals | `=SUM(IFERROR(F5:F304,0))` |
| F4:AB4 | item names | `='الإعادة'!AF3` … |
| B306:B308, F306:V308 | price lists | `='الإعادة'!AB304`, `='الإعادة'!AF304` … |

```
F12 =IF(XLOOKUP(A12,'الإعادة'!$A:$A,'الإعادة'!$AE:$AE)>0,
        XLOOKUP($A12,'الإعادة'!$A:$A,'الإعادة'!$AF:$AF),
        XLOOKUP($A12,'الإعادة'!$A:$A,'الإعادة'!$J:$J))      G…V: AG/K … AV/Z
W12 =XLOOKUP($A12,'الإعادة'!$A:$A,'الإعادة'!AW:AW)          X…AB: AX…BB
```

2026 fill: 5 codes, in A15:A19. A5:A14 are empty.

### 2.3 تم نزول (rows 4-303, all formulas)

| Col | Header | Formula |
|---|---|---|
| A:I | code, then the same 8 headers as الإعادة B:I (E and G hidden) | A4 `=FILTER('الإعادة'!A:I,'الإعادة'!BF:BF=true)` |
| J:Z | بعد الاعادة: 17 items | J4 `=XLOOKUP(A4,'الإعادة'!A:A,'الإعادة'!AF:BB)`, one per row, filling J:AF |
| AA:AF | تـأكيــــد التـــالـــف: 6 items | filled by J |
| AG | تاريخ القافلة | `=XLOOKUP(A4,'الإعادة'!A:A,'الإعادة'!BG:BG)` |

I1 `=COUNT(A4:A303)`; row 2 holds totals. 27 rows in 2026, matching the BF ticks exactly, with 0 quantity mismatches. [V]
It is a live view, not an archive: clearing BF removes the family. It has no money, notes or price list.

### 2.4 الطلبية المركزية

| Tab | Content |
|---|---|
| 8 branch tabs | A1 = link whose text is the branch name and year. A2 = `=IMPORTRANGE(A1,"طلبية!A1:Ai304")`. Everything below is imported, **one row lower** than in the branch |
| list | B1:R1 item names; A2:R4 three price lists (typed) |
| تجميع | one 3-row block per branch, in the order مدينة نصر، المعادي، مصر الجديدة، حلوان، اسكندرية، أكتوبر، فيصل، الدقي |

تجميع formulas (branch name in column A, column letters typed in hidden row 1):

```
F2 =INDIRECT($A2&"!"&F$1&"5")     item names   (branch طلبية row 4)
F3 =INDIRECT($A2&"!"&F$1&"4")     totals       (branch طلبية row 3)
A3, B3, C3 =INDIRECT(A2&"!A4") …  convoy date  (branch طلبية A3:C3)
D3 ="إجمالي الميزانية "&INDIRECT(A2&"!D2")   (branch D1)
E3 ="عدد الأسر "&INDIRECT(A2&"!A2")          (branch A1)
```

تجميع has **no grand total across branches**. Nothing in the central file reads its own `list` tab; only branches do. [V]

Prices in `list`:

| Item | List 1 | List 2 | List 3 |
|---|---|---|---|
| سرير 120 | 3000 | 3250 | 3250 |
| مرتبة 120 | 1605 | 1605 | 1605 |
| بطانية | 365 | 360 | 360 |
| لحاف | 425 | 425 | 425 |
| مروحة | 613 | 613 | 613 |
| غ. عادية | 1975 | 1975 | 1975 |
| غ. هاف | 3825 | 3825 | 3810 |
| ثلاجة | 11700 | 11700 | 5190 |
| سرير خشب | 0 | 0 | 1690 |
| مرتبة 150 | 0 | 1040 | 1040 |
| ب. فرن | 3035 | 3035 | 3920 |
| ب. عروسة | 5480 | 5480 | 5415 |
| منظم | 190 | 190 | 190 |
| أنبوبة | 725 | 725 | 725 |
| مسطح | 0 | 0 | 0 |
| سخان غاز | 0 | 1500 | 1500 |
| سخان كهرباء | 0 | 735 | 735 |

A price of 0 means unpriced [I]. Ordering that item adds nothing to the budget. No 2026 family was affected. [V]

## 3. Links between files

### Branch to central

| Central tab | A1 text | Linked spreadsheet ID |
|---|---|---|
| مدينة نصر | مدينة نصر 2026 | `<spreadsheet-id>` |
| مصر الجديدة | مصر الجديدة 2026 | `<spreadsheet-id>` |
| حلوان | حلوان 2026 | `<spreadsheet-id>` |
| **المعادي** | **المعادي 2026** | `<spreadsheet-id>` |
| اسكندرية | اسكندرية 2026 | `<spreadsheet-id>` |
| أكتوبر | أكتوبر 2026 | `<spreadsheet-id>` |
| فيصل | فيصل 2026 | `<spreadsheet-id>` |
| الدقي | مصدق 2026 | `<spreadsheet-id>` |

### Central to branch

| Maadi cell (same in 2026 and 2027) | Reads |
|---|---|
| إدخال!V3 | `list!B1:R1`: item names, which flow on to عيني, الإعادة, طلبية, تم نزول |
| الإعادة!AF304 | `list!b2:r4`: prices, which flow on to طلبية F306:V308 |

Price-list **names** are not imported. They are typed separately in each branch and in `list!A2:A4`, so a change has to be made in every file. Only Maadi was available; other branches are assumed to work the same way. [I]

### What must stay stable for the central file to keep working

If the web app replaces the Maadi sheet, it must keep a spreadsheet with:

- a tab named exactly `طلبية`;
- the fixed block A1:AI304 with: A1 count, D1 total, E2 price list, F2:V2 prices, A3:C3 date, F3:AB3 totals, F4:AB4 item names, families from row 5, and columns A:AI in the order in 2.2;
- the 17 + 6 item order, which is matched by **position** in both directions;
- read access granted to the central file (a new file needs the one-time IMPORTRANGE approval).

تجميع itself uses only A1, D1, A3:C3 and F3:AB4 of the branch sheet.
A generated export tab written by the app would satisfy this. [recommendation]

## 4. Real workflow and states

```mermaid
stateDiagram-v2
  [*] --> Requested: class A in عيني
  Requested --> Scheduled: number typed in الإعادة A
  Scheduled --> Visited: AB = نعم, quantities typed
  Scheduled --> Postponed: AB = مؤجل
  Scheduled --> Cancelled: AB = ملغي
  Postponed --> Visited
  Visited --> Ordered: number typed in طلبية A
  Visited --> CouponBD: BD ticked
  CouponBD --> Ordered: order of these two is unclear
  Ordered --> Delivered: BF ticked and BG date chosen
  Delivered --> [*]
```

2026 funnel [V]:

| Stage | Families |
|---|---|
| Class A in عيني | 126 |
| … with at least one item requested | 125 |
| Class B in عيني | 25 (20 with items requested) |
| Entered in الإعادة | **46, all class A** |
| Never entered in الإعادة | 80 class A, all 25 class B |

State of the 46:

| State | Count |
|---|---|
| No visit result yet | 6 (3 have a price list, 3 do not) |
| مؤجل | 1 |
| ملغي, BD false | 1 |
| ملغي, **BD true** | 1 |
| نعم, BD false, in current طلبية | 5 |
| نعم, BD true, not delivered, not in طلبية | 5 |
| نعم, BD true, BF true, date set | 27 |

Checks:

| Check | Result |
|---|---|
| Delivered without a date, or date without delivery | 0 |
| Delivered without BD or without نعم | 0 |
| نعم with no after-visit items | 0 |
| Cancelled with coupon ticked | 1 |
| Ordered with BD false | 5 of 5 |
| BD true, not delivered, not in the order | 6 (5 نعم, 1 ملغي) |
| Codes missing from عيني; duplicate codes | 0; 0 |

**The current order looks old.** It is dated 22 أكتوبر 2026. The export is from 25 Dec, two months later, and none of its 5 families is delivered. None of the 3 families delivered on 23/أكتوبر is in it. Either the date was not updated for the next convoy or delivery was not recorded. [V facts, I explanation]

## 5. Business rules

1. **Who gets a re-visit:** in practice only class A. Nothing enforces it; عيني column B includes class B, so a class B number would also be found.
2. **Quantity:** if الإعادة AE > 0 use the after-visit figures for **all** items, otherwise the original request for all. It is all-or-nothing, not per item. "Visited, needs nothing" cannot be expressed: total 0 brings the original request back.
3. **AB is not checked** by طلبية. The 2 ملغي and 1 مؤجل families have 9 requested items between them that would be ordered if their code were typed.
4. **The visit changes most requests.** Of 37 visited: 25 reduced, 9 increased, 2 same total but different items, 1 unchanged.

| Item | Requested (46 families) | After visit (37 families) |
|---|---|---|
| سرير 120 | 56 | 35 |
| مرتبة 120 | 57 | 44 |
| بطانية | 28 | 0 |
| مروحة | 4 | 5 |
| غ. عادية | 1 | 0 |
| غ. هاف | 24 | 18 |
| ثلاجة | 5 | 2 |
| سرير خشب | 0 | 7 |
| مرتبة 150 | 0 | 1 |
| ب. فرن | 28 | 20 |
| ب. عروسة | 0 | 1 |
| منظم | 2 | 14 |
| أنبوبة | 3 | 4 |
| لحاف، مسطح، both heaters | 0 | 0 |

   Blankets were requested by 18 of the visited families and approved for none.
5. **Price list:** chosen per family in الإعادة, and separately **once for the whole order** in طلبية E2. Nothing keeps the two equal. They agree now: both give 29,745. Lists 2 and 3 are the only ones used (24 and 18 families; 4 blank).
6. **Budget:** quantity x price. There is no cap, target or warning anywhere in these tabs.

| Group | Before visit | After visit |
|---|---|---|
| 37 visited | 474,374 | 372,060 |
| 27 delivered | 364,256 | 301,110 |

   Per visited family after the visit: average 10,056, range 3,035 to 24,445.
7. **Damaged-item swap** (after-visit quantity against confirmed damaged):

| | Maadi, 37 visited | All 8 branches, current orders (67 families) |
|---|---|---|
| Oven families | 20 | 26 |
| … with damaged شعلة/بوتاجاز/فرن/مسطح | 14 (70%) | 20 (77%) |
| Damaged stove item but no oven | 0 | 1 |
| Washer families | 18 | 44 |
| … with damaged غسالة | 10 (56%) | 21 (48%) |
| Damaged washer but no washer given | 2 | 1 |
| Fridge families, with damaged ثلاجة | 2, 0 | not tested |

   The two columns overlap: the 5 families in Maadi's current order are in both. So this is a normal expectation, not a hard rule. Families without an old appliance may be exempt. [I]
   In 13 of the 14 swapped-oven cases exactly one damaged item was recorded. The app should warn, not block.
8. **First-visit damage flags are not shown in الإعادة.** إدخال AM:AR and the confirmed AW:BB disagree often among the 37 visited: 18 flags were not confirmed and 8 confirmations had no earlier flag.
9. **منظم is not tied to ovens:** 10 of 20 oven families got one, and 4 families got one without an oven.

## 6. What is lost each month

طلبية has one block and one date. Typing the next convoy overwrites it. The central file is live, so it loses the same data at the same moment. Lost or never recorded:

- which families were in each past order, and the order date;
- ordered versus delivered quantities: a later edit in الإعادة changes "delivered" history silently;
- prices at the time: past budgets use live imported prices, so editing a list rewrites them (the 27 deliveries cost 282,560 on list 1, 290,850 on list 2 and 296,820 on list 3, against 301,110 recorded with mixed lists);
- order totals per convoy, per branch and across branches;
- failed or postponed deliveries, and the date of the re-visit, coupon and cancellation;
- who made each change (not in the tabs; Google version history may help).

Delivered families can still be regrouped by الإعادة BG, as below.

## 7. Volumes

Maadi 2026 deliveries [V]:

| Convoy | Families | Items | Damaged collected | Budget | Price list |
|---|---|---|---|---|---|
| 26/أبريل | 0 | 0 | 0 | 0 | |
| 25/مايو | 7 | 34 | 2 | 90,021 | 2 |
| 26/يونيو | 5 | 18 | 6 | 52,861 | 2 |
| 17/يوليو | 0 | 0 | 0 | 0 | |
| 31/يوليو | 5 | 19 | 4 | 44,693 | 2 |
| 21/أغسطس | 4 | 21 | 2 | 52,890 | 3 |
| 25/سبتمبر | 3 | 11 | 3 | 30,105 | 3 |
| 23/أكتوبر | 3 | 15 | 3 | 30,540 | 3 |
| **Total** | **27** | **118** | **20** | **301,110** | |

Not yet delivered: 5 in the current order (29,745) and 5 with BD ticked (41,205; four on list 2, one on list 3).

Current central file [V]:

| Branch | Date shown | Families shown | Budget | Items | Damaged |
|---|---|---|---|---|---|
| مدينة نصر | أكتوبر | 13 | 65,804 | 24 | 10 |
| المعادي | 22 أكتوبر 2026 | 5 | 29,745 | 14 | 3 |
| مصر الجديدة | ديسمبر 2026 | 5 | 47,055 | 17 | 5 |
| حلوان | نوفمبر | 8 | 32,635 | 11 | 7 |
| اسكندرية | 27 نوفمبر 2026 | 8 | 41,190 | 18 | 4 |
| أكتوبر | 27 نوفمبر 2026 | 6 | 30,325 | 10 | 6 |
| فيصل | 25 أكتوبر 2026 | 15 | 116,110 | 50 | 5 |
| الدقي | 27 نوفمبر 2026 | **2 (really 7)** | 45,720 | 20 | 3 |
| **Sum** | mixed months | 62 shown, **67 real** | 408,584 | 164 | 43 |

These are small volumes: 3 to 15 families per convoy per branch, served by about 9,300 lookup formulas in طلبية (300 rows x 31 columns).

## 8. 2026 compared with 2027

Same tabs, headers, formulas, imports and broken rows. Differences [V]:

| | 2026 | 2027 |
|---|---|---|
| الإعادة | 46 families | 1 sample, row 5: visited, BD true, BF false |
| طلبية codes | 5 | 0 |
| طلبية E2 | الأسعار الثالثة | **الأسعار الأولى** (oldest prices, several zeros) |
| طلبية date | 22 / أكتوبر / 2026 | blank / فبراير / blank |
| طلبية A number rule and colour rules | slightly different ranges | slightly different ranges |
| الإعادة BG dates | 8 dates | **same 8 dates**, not updated for 2027 |
| تم نزول | 27 rows | empty |
| Linked from central | yes | **no** |

## 9. Bugs and risks

### High
1. **Central المعادي!A1 points to 2026.** Relink at the year change, or 2027 orders are invisible centrally.
2. **طلبية rows 5-11, both files [V]:** B5:AF10 look up A6:A11 (one row down) and B11:AF11 are `#REF!`. Effects:
   - a code in **A5 is never looked up**, so that family is missing from the order and total;
   - codes in A6:A11 appear one row too high, beside the wrong code, though totals stay right;
   - row 11's error is hidden from totals by IFERROR.
   In 2026 codes start at A15, probably to avoid this [I]. None of the other 7 branches shows `#REF!`, and every code they contain resolves, so this is specific to Maadi.
3. **Cancelled, postponed or "needs nothing" families fall back to the original request** (طلبية F:V).
4. **Privacy:** طلبية AD:AF (both national IDs and phone) are imported into the central file, with names, for all 8 branches. Anyone who can open it sees them, though تجميع needs none of it. Hidden columns E and G in الإعادة and تم نزول are not protected either. Actual sharing settings were not checked.
5. **History is overwritten** (section 6).

### Medium
6. **طلبية A1** skips row 5 and counts numbers only. In الدقي, 5 of 7 codes are stored as text, so the central file shows 2 families instead of 7 while the budget covers all 7.
7. **Two price-list choices** (الإعادة AD, طلبية E2) can disagree.
8. **الإعادة AA/BC show #N/A** when no price list is chosen (4 rows in 2026).
9. **Convoy dates:** text without a year in BG, three separate cells in طلبية, and different days (22 against 23 أكتوبر).
10. **تجميع mixes months** (October to December) and has no total across branches.
11. **Position-based matching:** adding or reordering an item in `list` without changing every branch silently misprices orders.
12. **Same code twice in طلبية** turns red but is still counted and priced twice. A delivered family can be ordered again with no warning.

### Low
13. طلبية colour rules refer to `$BD6`, a column this tab does not have, plus a meaningless formula `ىش` and `#REF!=True`.
14. مصر الجديدة has no code prefix in its header cell.
15. The trailing space in "الأسعار الثانية " will break exact matching if someone retypes it.
16. Capacity 300 rows in all three tabs; 46 is the most used, so not urgent.
17. إدخال C (تاريخ الاستكشاف) is empty for every 2026 family, so request-to-delivery time cannot be measured.

## 10. Corrections to the first write-up

| First write-up | Finding |
|---|---|
| طلبية rows 5-10 look up A6-A11, row 11 #REF!, rows 12+ correct | **Confirmed in both files.** Add: only a code in A5 is lost; totals for A6:A11 stay right; central is affected too |
| Data flow shows central feeding Maadi only | **Incomplete.** The central file also imports طلبية!A1:AI304, from the 2026 file |
| Re-visit to order line is "1 to 0..1" | True only for the current screen. Past orders are not kept, so the app should allow many |
| "Order: convoy month" | It is day, month and year, and one price list for the whole order |
| Order quantity rule | Correct, but all-or-nothing and it ignores AB |
| Damaged swap "inferred" | Colour rules confirmed. Data: 70% for ovens, 56% for washers, so not a hard rule. ب. فرن means an oven stove here [I] |
| "ticking نزول المساعدات copies the family" | It is a live filter, not a copy. Unticking removes it |
| "3 price lists" as a choice | Used as successive versions over time in 2026 |
| طلبية A1 can be one short | Correct, and it also ignores codes stored as text |
| Price list is "imported" | Prices are; list names are typed locally |
| Not mentioned | BD contradictions, class A only, unvisited backlog, personal data copied to central, history loss, stale 2027 dates and price list |

## 11. For the app

- `orders` (convoy date, status, price list) and `order_lines` (family, item, qty, unit price **frozen at order time**), kept forever.
- `deliveries` separate from orders, with delivered quantity and date.
- One status field with allowed moves, instead of separate AB, BD and BF ticks; block ordering unless AB = نعم.
- `convoys` with real dates, shared by الإعادة and طلبية.
- `price_lists` with valid-from dates.
- A generated `طلبية` tab in the old layout for the central file, until the other branches move. Ask whether IDs and phones are needed in it.

## 12. Open questions

1. What does BD mean in practice: coupon given, ready to order, or already ordered? Where are the 5 BD-ticked, undelivered families?
2. Were the 5 families in the 22 أكتوبر order delivered? Was there any convoy after 23 أكتوبر?
3. Are price lists successive versions, or a choice (for example by supplier or quality)?
4. Is returning the damaged appliance required, and who is exempt?
5. Is class B never eligible for appliances, or not reached yet?
6. Will 2027 use the same central file, relinked, or a new one? Who owns it?
7. Does the central team need national IDs and phones?
8. Is there a budget limit per family or per convoy?

## 13. Not verified

- The other 7 branch files were not available; only what the central file shows was checked.
- Sharing settings and Apps Script code cannot be seen in Excel exports.
- The contents of ملاحظات were not read, because they may contain personal details.
