# Open decision questions

The build proceeds without stopping. Wherever a choice is the owner's, a
**default was taken and recorded here** so the work can be corrected cheaply.
Each row: what was assumed, where it lives in the code, and what to change if the
answer differs. Answer by editing the **Answer** column; nothing is final until
then.

Legend: **R** regulatory (needs a pharmacist or adviser, nothing seeded as fact) ·
**P** product/commercial · **T** technical.

| # | Type | Question | Default taken | Where it lives | Answer |
|---|---|---|---|---|---|
| Q1 | R | Which Indian state(s) is the pilot pharmacy in (state code, GST place of supply, state drug-licence rules)? | Tamil Nadu (`33`), single company | `payiRci/` demo seed only | |
| Q2 | R | Which drug schedules need a prescription, and which need a register? | Table shape shipped **empty-by-fact**: demo rows for H, H1 and X are marked `unverified` and are not statutory claims | `marunqakam` schedule table | |
| Q3 | R | Exact fields of the Schedule H1 register entry | Placeholder fields: date, patient name, address, doctor name, doctor registration no., drug, batch, quantity | `marunqakam/viqikaL.qmz` | |
| Q4 | R | Prescription validity (days) and repeat-fill limits | Validity 180 days, no repeat limit — **arguments, not constants** | function arguments | |
| Q5 | R | Minimum days to expiry accepted on **receipt** and on **sale** | 90 days receipt, 30 days sale, both configurable per company | company settings | |
| Q6 | R | GST rate and HSN per product | **No rate seeded.** A missing rate refuses the sale (a `தவறு`) rather than assuming zero | `tax_rate` table (empty) | |
| Q7 | R | Drug-licence number formats (retail, wholesale), FSSAI, GSTIN | GSTIN checksum only; licence numbers stored as free text with a non-empty check | `pawkALi` | |
| Q8 | P | Pricing model | MRP-inclusive selling price; line discount as a percentage off MRP; purchase at PTR; scheme = "buy N get M free" per product | `vaNikam` | |
| Q9 | P | Are credit (on-account) sales in v1.0? | Cash/UPI/card at counter only; B2B invoices payable later via `payment_match` | sales module | |
| Q10 | P | Document numbering format and gaplessness | `PREFIX/FY/000001` per company, per fiscal year, gapless | `atiqqaLam/qotareN` | |
| Q11 | P | Loose (partial-strip) sale allowed? | Yes, reference unit is the tablet; changeable per product | product `allow_loose` | |
| Q12 | P | Fiscal year | Indian, 1 April – 31 March | company settings | |
| Q13 | P | Inventory valuation | Weighted average, recomputed on every receipt | `carakku` | |
| Q14 | P | Rounding of invoice total | Round to nearest rupee with an explicit round-off line | `vaNikam` | |
| Q15 | P | Who may override the near-expiry sale block? | Role `pharmacist`, audited | permissions seed | |
| Q16 | T | Money in memory is exact decimal and stored as `BIGINT` paise. Is the existing paise library (`paNam/kAcu`) to be the only money type? | Yes | all modules | |
| Q17 | T | UUIDv7 generation needs host builtins that do not exist in eTamil 2.0.1 | Interim: keys are `BIGINT IDENTITY` surrogate plus a `uid UUID` column defaulted by PostgreSQL `gen_random_uuid()`; switch when H1 lands | migrations | |
| Q18 | T | Row-level security through the driver is untested | RLS policies are written but the **application predicate is the authority**; RLS stays off until prompt H3 passes | migrations | |
| Q19 | T | Which eTamil release does CI pin? | 2.0.1 | `.env.example` | |
| Q20 | T | Where do the new `nUlakam` families land? | Branch `feat/nivaqi-libs` of `Maruff/eTamil_lang`, off tag `v2.0.1`; **not pushed, not merged** | `D:/src/eTamil-nivaqi-libs` | |
| Q21 | T | PostgreSQL | **Closed 2026-12-13.** Portable PostgreSQL 16.16 installed at `D:/src/_tools/postgres-16.16` (port 54329, trust auth on 127.0.0.1, dev only). All four migrations and the seed run clean from an empty database; 33 database checks and 14 eTamil-on-PostgreSQL checks pass | `itam/`, `karuvi/pg_cOqaZY.qmz` | |
| Q22 | T | The front end follows decision 0016 (Next.js static export, eTamil-ciRal). That repo is not consumed yet | A minimal Next.js app with plain CSS tokens; it calls the API only | `mukappu/` | |
| Q23 | T | Does eTamil 2.0.1's PostgreSQL driver accept `?` placeholders? | **Closed: no.** It rejects `?` and accepts `$1, $2`. All app SQL and the list-query builder now use `$n` | `atiqqaLam/`, `vaNikam/`, `kaNakku/` | |
| Q24 | T | The sale handler stops before writing rows (invoice, lines, stock moves, journal, register entry) | All rules are applied and the figures are final; the writers are the next increment, to be written and tested once PostgreSQL is available | `vaNikam/vaNikam_cEvY.qmz` | |
| Q25 | T | `GET /api/v1/stock/expiring` (used by the Expiring screen) and the purchase, returns, accounting and report routes are not written | Library rules exist for each (`carakku`, `kaNakkiyal`); routes are thin and follow the sale route's shape | `vaNikam/`, `kaNakku/`, `carakku/` | |
| Q26 | T | Library `uqavi/` examples (one per function) are not written; suites are | Suites cover every rule; examples are owed under ARCHITECTURE section 9 | `eTamil_lang` branch `feat/nivaqi-libs` | |
| Q27 | T | CI cannot run the flow test until the new `nUlakam` families are released in `eTamil_lang` | No `ci.yml` added; run `karuvi/ottam_cOqaZY.qmz` locally with `ETAMIL_PATH` at the library worktree | — | |
| Q28 | P | Authentication: no sign-in route is written | The sale route verifies a bearer token; issuing one follows `examples/aluvalakam` (`கடவுச்சொல்_மறை`, `சீட்டு_ஆக்கு`) | — | |
| Q29 | T | eTamil 2.0.1's PostgreSQL driver limits (found by running it) | Cannot read `uuid`, `timestamptz` or `numeric` columns, and sends a parameter with a `::date` or `::jsonb` cast as binary, which PostgreSQL rejects. Worked around: SQL casts through text (`$1::text::date`), sums are cast `::bigint`, and the list builder selects explicit columns, never `*`. The proper fix is in the driver (prompt H3); until then every `SELECT` of a `uuid`/`timestamptz` must cast to text | `atiqqaLam/`, `itam/0003` | |
