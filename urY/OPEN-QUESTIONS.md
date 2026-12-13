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
| Q24 | T | The sale writes all its rows. **Closed 2026-12-13** (the writers exist and are tested). The open points are the rows below, Q30-Q35 | `vaNikam/vaNikam_viRpanY.qmz` | |
| Q25 | T | **Closed 2026-12-13.** `GET /api/v1/stock/expiring` and the report routes are written and tested. Still not written: manual accounting entries (expiry write-off, stock adjustments, opening balances) and GST returns | The library rules for write-off exist (`kaNakkiyal_காலாவதி_இழப்பு_பதிவு`) | `vaNikam/vaNikam_aRikkY.qmz` | |
| Q26 | T | Library `uqavi/` examples (one per function) are not written; suites are | Suites cover every rule; examples are owed under ARCHITECTURE section 9 | `eTamil_lang` branch `feat/nivaqi-libs` | |
| Q27 | T | CI cannot run the flow test until the new `nUlakam` families are released in `eTamil_lang` | No `ci.yml` added; run `karuvi/ottam_cOqaZY.qmz` locally with `ETAMIL_PATH` at the library worktree | — | |
| Q28 | P | Authentication: no sign-in route is written | The sale route verifies a bearer token; issuing one follows `examples/aluvalakam` (`கடவுச்சொல்_மறை`, `சீட்டு_ஆக்கு`) | — | |
| Q29 | T | eTamil 2.0.1's PostgreSQL driver limits (found by running it) | Cannot read `uuid`, `timestamptz` or `numeric` columns, and sends a parameter with a `::date` or `::jsonb` cast as binary, which PostgreSQL rejects. Worked around: SQL casts through text (`$1::text::date`), sums are cast `::bigint`, and the list builder selects explicit columns, never `*`. The proper fix is in the driver (prompt H3); until then every `SELECT` of a `uuid`/`timestamptz` must cast to text | `atiqqaLam/`, `itam/0003` | |
| Q30 | P | One payment method per sale; no split tender, no credit sale to a customer | Request field `payment` is `cash`, `upi` or `card`; one tender row for the whole payable. `sales_tender` can hold several rows, but `kaNakkiyal_விற்பனை_பதிவு` debits one account | `vaNikam_viRpanY.qmz` | |
| Q31 | T | The same product twice on one invoice is refused (400) | Merging would let two lines race for the same batch quantity read before either is written | `விற்_கோரிக்கை_சரிபார்` | |
| Q32 | T | Account codes come from `setting` keys `account.cash`, `bank`, `sales`, `output_cgst`, `output_sgst`, `output_igst`, `round_off`, `cost_of_sales`, `stock`; a missing key refuses the sale (500) | Demo values are in `payiRci/0001_demo.sql`; a real company supplies its own | `விற்_கணக்குகள்` | |
| Q33 | T | The sale reads stock from the company's first warehouse only | v1 has one counter. With two, the batch read would double count; choose a warehouse per sale before adding a second | `விற்_செய்` | |
| Q34 | R | A schedule that needs the register but not a prescription: the register row needs a prescription, so the sale is refused (422) unless prescription details are sent | Whether such a sale should be allowed is for a pharmacist; the register columns are Q3 | `விற்_செய்` | |
| Q35 | T | The sale route checks sign-in only, not a permission such as `sales.create`; claims are `tenant_id`, `company_id`, `user_id` | Token contents are decided when sign-in is built (Q28). A database error (for example a trigger refusing a closed period) aborts the request and the connection's transaction is rolled back; eTamil 2.0.1 has no catch for it | `அங்கீகாரம்`, `விற்பனை_உருவாக்கு` | |
| Q36 | P | Purchase orders (draft, confirmed, received) have no route: goods are received against a vendor's bill directly | `purchase_order` tables exist; the lifecycle is not built | `vaNikam_koLmutal.qmz` | |
| Q37 | R | A drug may only be bought from a vendor with a drug licence number and an end date not yet passed; otherwise 422 | Only presence and the date are checked (Q7 holds the format rules). Whether to block or only warn is for a pharmacist | `vaNikam_koLmutal.qmz` | |
| Q38 | R | Goods a customer returns go back on the shelf in the same batch at the cost they left at | Many pharmacies must not resell returned medicines. The alternative is a write-off to the expiry-loss account; choose before this is used | `vaNikam_tiruppam.qmz` | |
| Q39 | T | A purchase return of only free units, or any return that comes to nothing, is refused (422) | A ledger entry of zero cannot exist (a line must be a debit or a credit) | `vaNikam_tiruppam.qmz` | |
| Q40 | P | Returns have no time window and no permission check; the refund goes back the way the money came unless the request names a method | Policy (days allowed, who may approve a return) is the owner's | `vaNikam_tiruppam.qmz` | |
| Q41 | T | The purchase tax rate is the one in force on the vendor's BILL date; stock is received and posted today | A bill dated before any rate existed is refused, not taxed at today's rate | `vaNikam_koLmutal.qmz` | |
| Q42 | T | A sales return is priced from the invoice's stored figures, and its refund is rounded to a whole rupee as a sale is | Returns of parts can round differently from the original round-off; the shares add up to the original, the rounded refunds may not | `vaNikam_tiruppam.qmz` | |
| Q43 | T | A request's dates and types are validated in nUlakam (`atiqqaLam_நாள்_சரியா`, `atiqqaLam_முழு_எண்ணா`) because eTamil 2.0.1 stops the whole program on a bad date or on arithmetic over the wrong type | A host builtin that returns a result instead (prompt H-series) would remove the need | `atiqqaLam` | |
| Q44 | P | Expiry bands are 30, 60, 90 and 180 days, cut at the requested window (`days`, default 90, up to 730) | The owner may want other bands, for example 15 days for fast movers | `carakku_எல்லைகள்` | |
| Q45 | P | Stock inside the company's minimum days to sell (`min_days_sale`) is not sold by FEFO, so it shows in the expiring report but cannot leave through a sale | The way out for it (return to vendor, write-off, discount) is not built | `carakku_முதலில்_காலாவதி_எடு` | |
| Q46 | T | The income statement needs `from` and `to`; the trial balance and balance sheet default `as_of` to today | Income is a flow and "since the ledger began" is rarely wanted. Fiscal-year shortcuts can follow `fiscal_start_month` | `அ_வருமானம்` | |
| Q47 | T | Reports sum the ledger in SQL, one total per account, and hand those totals to the statement code; they do not load every line | Keeps a year of sales fast. The statements are still nUlakam's | `அ_பேரேடு` | |
| Q48 | R | The schedule register route lists the entries as written, with placeholder columns | The statutory columns and any print format are the owner's (Q3) | `அ_பதிவேடு` | |
| Q49 | P | No permission check on reports (`report.read` exists in the demo roles) and no paging beyond a 500-row cap with `truncated` | Same as Q35 until sign-in is built | `vaNikam_vaZi.qmz` | |
