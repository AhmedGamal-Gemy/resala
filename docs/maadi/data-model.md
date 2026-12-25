# Data model

One private spreadsheet, one tab per table, **no formulas**. Every record has `id` (random, permanent), `row_version`, `updated_at`, `updated_by`, `deleted`. IDs and phones are stored as text.

```mermaid
erDiagram
  areas ||--o{ families : has
  guides ||--o{ families : refers
  families ||--o| brides : has
  families ||--o{ family_items : "requested, rechecked, damaged"
  families ||--o{ family_services : gets
  families ||--o{ revisits : has
  families ||--o{ bag_deliveries : receives
  families ||--o{ order_lines : in
  convoys ||--o{ orders : has
  orders ||--o{ order_lines : contains
  price_lists ||--o{ orders : prices
```

| Table | Fields | From the sheet |
|---|---|---|
| `families` | year, code, visit_date, village, area_id, guide_id, list_name, net_income, marital_status, father_name, father_nid, mother_name, mother_nid, phone, size, visit_type, class, class_reason, notes | إدخال B:O, AS:AX, AZ |
| `brides` | family_id, name, nid, groom, status, engagement_date, wedding_date, date_note | إدخال P:U |
| `family_items` | family_id, stage, 23 quantity columns | requested إدخال V:AL; damaged reported AM:AR; rechecked الإعادة AF:AV; damaged confirmed AW:BB |
| `family_services` | family_id, service, status, date, project_type, project_grade | إدخال BB:BK |
| `revisits` | family_id, result, visit_date, price_list_id, coupon_given, notes | الإعادة AB, AD, BD, BE |
| `convoys` | date (with year), status | الإعادة BG, طلبية A3:C3 |
| `orders` | convoy_id, price_list_id, status, 17 frozen prices | طلبية E2, F2:V2 |
| `order_lines` | order_id, family_id, 17 ordered, 17 delivered, 6 collected, delivered_at | طلبية, الإعادة BF |
| `bag_deliveries` | family_id, year, month, type (تعبئة / تموين), planned, delivered_at, bags, override_reason | تعبئة P:AA, تموين O:Z |
| `price_lists` | name, valid_from, 17 prices | central `list` |
| `areas`, `guides` | name, active | تقرير F, إدخال F (merge spellings) |
| `users` | email, role, areas, active | new |
| `_changes`, `_sessions`, `_meta` | see app-design.md | new |

## Decisions in this model

- **Items stay as columns**, one row per family and stage. One save touches one row.
- **Bags are one row per family, month and type.** Unique, so a double delivery is impossible, and planned and delivered are separate.
- **Unique key is year + code.** Codes are stored and never recalculated or reused.
- **Item keys:** مسطح and ثلاجة exist as both aid and damaged items, so use separate keys (`cooktop`, `damaged_cooktop`).
- **Calculated in code, not stored:** تعبئة eligibility, default bag count, budgets, totals, family bag total.
- **Not migrated:** C, تقرير, عيني, تم نزول, كشف تعبئة and the hidden service tabs. They become screens or filters.
