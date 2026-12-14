# nivaqi v1.0 — build status

Written 2026-12-13.

## Where v1.0 stands (updated 2026-12-13, after the ezuqqu rename and the MVP run)

The MVP now runs end to end. `powershell -File tODakku.ps1` starts PostgreSQL, builds a demo company (Annai Medicals:
4 users, 4 vendors, 8 customers, 50 products, 75 days of sales, restocks, returns, vendor payments, a write-off, one expired
and several short-dated batches), the eTamil API and the Next.js front end at http://127.0.0.1:3000/.

- Every name in scripts, the database, the API and the nUlakam libraries is ezuqqu (decision 0021); the checkers report 0 findings.
- Suites on a fresh database all pass: database checks, reports 101, purchase and returns 133, retail sale 65, eTamil layer 14,
  flow 15, Tamil twin 26, the whole pharmacy over its routes 174 (sign-in, permissions, masters, lists, dashboard, accounting, pharmacy).
- `mukappu` builds; a browser walk-through of sign-in, dashboard, counter sale with a prescription, invoice, stock expiry, pharmacy,
  purchases, accounting and reports worked; a script through the web proxy ran 46 checks on every write route (masters, bill,
  part and full payment, idempotent replay, sale, oversell refused, returns, write-off, journal, permissions, books agree afterwards).
- **Not production:** passwords and the JWT secret in `tODakku.ps1` are demo values; the tax groups DEMO-5/12/18 and the drug schedules
  DEMO-RX / DEMO-RX-REG are placeholders flagged `verified = FALSE`; the real GST rates and schedules must be entered by the owner.
- Demo roles: `admin/admin123`, `pharmacist/pharma123`, `accountant/books123`, `storekeeper/store123`.
- The front end has not been through a screen-reader pass or tested on a phone-sized screen beyond the responsive layout.
- Nothing from the rename and the MVP work is committed or pushed in either repository.

## Production readiness (2026-12-14)

What was found missing after the MVP ran, and what was done (details in `urY/DEPLOY.md`, `OPEN-QUESTIONS.md` Q52 and Q55-Q62, decision 0022):

- **Done:** production mode and first-run set-up with no demo data and no demo secrets; backup and restore; authorisation re-read from the database on every
  request (a switched-off user stops at once); change your own password, user and role management with a last-administrator guard; tax rates and drug
  schedules entered by the owner with a source and a verified flag, and a dashboard warning until all are verified; a new fiscal year's document series
  starts by itself; the web server is a proper front door (headers, rate limit, size limit, timeout, log); a skip link, field labels and visible focus,
  checked at a phone width; `npm test` (10 end-to-end checks) and 226 checks in the route suite.
- **Corrected:** Q52 had claimed a demo date override reached HTTP. It does not; only the loader and the tests pass one.
- **Not done, and not something the program can do for the owner:** the real tax rates and drug schedules; TLS, host and database hardening; an
  independent security review; a load test (Q61); a screen-reader pass; credit sales and credit limits (Q62); GST returns.

The sections below are the earlier history and are kept as written.

## Built and verified (run with eTamil 2.0.1)

Library code in `eTamil_lang`, worktree `D:/src/eTamil-nivaqi-libs`, branch `feat/nivaqi-libs` (off tag `v2.0.1`):

| Family | File | Suite |
|---|---|---|
| `carakku` (quantity, batch, expiry, FEFO, weighted-average value) | `nUlakam/carakku/alavu.qmz`, `qokuqi.qmz` | `carakku_cOqaZY.qmz`: 43 of 43 |
| `marunqakam` (schedule table, prescription, sale decision, register line, substitutes, licence) | `nUlakam/marunqakam/viqikaL.qmz` | `marunqakam_cOqaZY.qmz`: 23 of 23 |
| `vaNikam` (tax carved from MRP, state split, discount, schemes, document totals with round-off, margin, credit check) | `nUlakam/vaNikam/vilY.qmz` | `vaNikam_cOqaZY.qmz`: 32 of 32 |
| `kaNakkiyal` additions (sale, purchase, expiry write-off, reversal entries) | `nUlakam/kaNakkiyal/viRpaZY_paqivu.qmz`, `carakku_paqivu.qmz` | covered by the vaNikam suite and the flow test |
| `atiqqaLam` slice (accumulating validation, fiscal year and document number, permissions and record rule, last-manager guard, list-query builder that always carries tenant and company) | `nUlakam/atiqqaLam/atiqqaLam.qmz` | `atiqqaLam_cOqaZY.qmz`: 31 of 31 |

Cross-module flow in this repo: `karuvi/Ottam_cOqaZY.qmz`, 15 of 15: purchase, FEFO sale, scheduled-drug refusal, expiry
write-off, reversal; the trial balance balances after every step and the stock account equals the batch values.
The Tamil-twin check passes.

Run any of them:

```powershell
$env:ETAMIL_PATH = "D:/src/eTamil-nivaqi-libs"
D:/src/_tools/etamil-2.0.1/etamil-windows-x64/etamil.exe --vm nUlakam/carakku/carakku_cOqaZY.qmz
D:/src/_tools/etamil-2.0.1/etamil-windows-x64/etamil.exe --vm karuvi/Ottam_cOqaZY.qmz
```

## Verified against a real PostgreSQL 16.16 (added 2026-12-13)

Portable PostgreSQL at `D:/src/_tools/postgres-16.16`, started on port 54329.

- `itam/0001..0004_*.sql` and `payiRci/0001_mAqiri.sql` apply clean from an empty database.
- `itam/tests/0001_kattuppAtukaL.sql`: **33 database checks pass** (balance, immutability, closed period, reversal reason, batch and move rules, idempotency, empty tax and schedule tables).
- `karuvi/pg_cOqaZY.qmz`: **14 of 14** eTamil-on-PostgreSQL checks: SET LOCAL context, gapless numbers, audit row, tenant-scoped generated list query, a sale entry written by `kaNakku/kaNakku_kaLam.qmz` and re-checked by the database, rollback leaves nothing.
- Driver limits found by running it are in `OPEN-QUESTIONS.md` Q29.

## The sale, end to end (added 2026-12-13)

`vaNikam/vaNikam_viRpaZY.qmz` now writes every row of a counter sale in one transaction: invoice, lines, stock moves (at weighted-average cost), schedule register entries, prescription, journal (built by `nUlakam`, re-checked by the database), tender, audit.

- `karuvi/viRpaZY_pg_cOqaZY.qmz`: **55 of 55** against PostgreSQL (FEFO across two batches, totals and journal agree in the tables, a retried key does not sell twice, nine kinds of refusal write nothing, a scheduled drug needs a valid prescription and is registered, UPI debits the bank account, a missing account setting stops the sale).
- Real HTTP: the server was started with `etamil --server` against a throwaway database and sent requests with `curl`: no token 401, bad token 401, sale 200 with its number, replay 200, too much stock 409, bad JSON 400.
- Found by running: a Tamil `பிழை` field in error bodies and Tamil keys inside `picks` broke decision 0016 and the client's `error` field; both are now ASCII. The prescription was passed to the rule with the wrong field names; it is now mapped.

## Purchase and returns (added 2026-12-13)

Three routes join the sale: `POST /api/v1/purchases/bills`, `/api/v1/sales/returns`, `/api/v1/purchases/returns` (modules `vaNikam_koLmuqal.qmz`, `vaNikam_qiruppam.qmz`; `vaNikam_vazi.qmz` authorises and dispatches). Migration `itam/0005_qiruppam.sql` adds return lines and stored receipt figures.

- `karuvi/koLmuqal_qiruppam_pg_cOqaZY.qmz`: **133 of 133** against PostgreSQL. A purchase with free units, the same lot joining its batch, across-state IGST, some thirty refusals (bad types, dates, vendors, licences, rates, totals) that write nothing, a sale then three returns that add up to the sale to the paisa (including cost, which does not divide evenly), refunds by cash and UPI, goods back to the vendor limited to what is on the shelf, three one-unit returns that give back exactly the tax paid, and a trial balance and stock account that agree after all of it.
- Real HTTP (`etamil --server` and `curl`, a throwaway database): bill, duplicate bill 409, sale, sales return, purchase return, bad body 400, no token 401. Stock 110 - 20 + 5 - 10 = 85 and the books balanced.
- The new library functions (`atiqqaLam_nAL_cariyA`, `atiqqaLam_muzu_eNNA`, `atiqqaLam_urYyA`, `atiqqaLam_eNNA`, `vaNikam_vari_cEr`, `vaNikam_koLmuqal_vari`, `vaNikam_koLmuqal_kUttu`, `vaNikam_vikiqap_pawku`) have suites (atiqqaLam 58, vaNikam 46) on branch `feat/nivaqi-libs`, uncommitted.
- Found by running: eTamil stops the WHOLE program on a date it cannot read (`'garbage' is not a date`) or on arithmetic over the wrong type, so a request could crash the server. Every request field is now type-checked and every date validated before use, in the sale as well. A token that is signed but lacks a claim is refused (401).

## Expiring stock and reports (added 2026-12-13)

Six read-only routes (module `vaNikam_aRikkY.qmz`, dispatched by `vazi_pati` in `vaNikam_vazi.qmz`): `GET /api/v1/stock/expiring`, `/reports/stock-valuation`, `/trial-balance`, `/income-statement`, `/balance-sheet`, `/schedule-register`. The Expiring screen in `mukappu/` already called `/stock/expiring?nAtkaL=90`; it now has its endpoint, with the fields it reads.

- `karuvi/aRikkY_pg_cOqaZY.qmz`: **101 of 101** against PostgreSQL. Stock is bought and sold through the real purchase and sale code, so the ledger the reports read was written by the code under test. Covers the expiry window and bands (expired, 30, 90), an emptied batch left out, valuation against the stock account (a 30000 gap reported as `reconciles: false` and then closed), trial balance, income statement and balance sheet agreeing with the sales that made them, the register with its limit, and every bad parameter (letters, negatives, SQL, impossible dates, from after to).
- Real HTTP (`etamil --server`, `curl`): all six routes on a throwaway database. Stock 150 bought, 10 sold, the books balanced, valuation reconciled, a bad `nAtkaL` 400, no token 401, and no connection left idle in a transaction.
- New library functions with suites: `atiqqaLam_urYyilirunqu_muzu_eN` (68 in atiqqaLam), `carakku_ellYkaL`, `carakku_iruppu_kUttu`, `carakku_maqippItu_oppItu` (54 in carakku), on `feat/nivaqi-libs`, uncommitted.
- Found by running: FEFO would not sell the batch with 20 days left (the company's minimum days to sell), so a sale took the 75-day batch. That is the rule working, and it means stock inside that window can only be written off or returned, never sold.

## Written, syntax-checked only, NOT run

- `mukappu/`: Next.js sources; dependencies not installed, not type-checked, not built.

## Not built

Purchase orders, accounting entries by hand (write-off, adjustments), GST returns, sign-in; payments to vendors; split tender, credit sales and sales returns; a permission check on the sale route; the `/stock/expiring`
route; `uqavi/` examples; CI; Playwright; the nUlakam README table rows. See `OPEN-QUESTIONS.md` Q21-Q28.

## Findings worth knowing

- eTamil reserves more words than the keyword table lists: `அட்டை குறியீடு சுற்று வரம்பு உடல் தலைப்பு நிலை_குறி வரி எண்`
  cannot be variable or parameter names. Each cost a failed run.
- The host sorts records only by a NUMBER field, so a text sort (expiry dates) is written in eTamil (`carakku_kAlAvaqi_varicY`).
- The earlier gap re-check searched a stale branch checkout; see `gap-recheck-2026-12-13.md`.
