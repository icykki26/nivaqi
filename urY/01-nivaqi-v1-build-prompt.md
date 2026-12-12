# nivaqi v1.0 — master build prompt for Claude Code

Paste everything below the line into Claude Code, run from a checkout of
`icykki26/nivaqi` (local: `D:/src/nivaqi`). Run `02-etamil-nulakam-enhancement-prompts.md` first (or
alongside): this prompt consumes the libraries that file builds.

Written 2026-12-13. Companion to `urY/ARCHITECTURE.md` and `urY/CAPABILITIES.md`.
Where they and this prompt disagree, Claude Code asks which wins (ground rule 1)
and records the answer in `urY/DECISIONS/`.

This repo already holds the founding architecture (`urY/ARCHITECTURE.md`,
`urY/CAPABILITIES.md`, `urY/DECISIONS/0001-0018`) and `karuvi/` (the Tamil-twin
check). Those are **kept and built on**, not rebuilt. Early sketches from the
abandoned `Maruff/eTamil-nivaqi` repo (Rust backend, `NUMERIC` money, `SERIAL`
keys) are superseded by the decisions here.

---

## PROMPT START

You are building **nivaqi v1.0** (நிவதி — *niRuvaZa vaLa qittamital*, enterprise
resource planning), an ERP MVP for a **pharmacy business**. The repository is
`icykki26/nivaqi`, which already contains the architecture docs and decision records.

### 0. Ground rules (read first, obey throughout)

1. **Existing content; destructive steps need my confirmation.** Read
   `urY/ARCHITECTURE.md`, `urY/CAPABILITIES.md`, every file in `urY/DECISIONS/`
   and `karuvi/` first. Default: **keep them and build v1.0 on top** (they were
   settled by the owner). Where this prompt conflicts with them (e.g. v1.0 is
   pharmacy-only rather than the MNC-first wave plan; React + Vite rather than
   Next.js), list each conflict and ask me which wins, then record it as a new
   numbered file in `urY/DECISIONS/`. If I ever ask for a rebuild from scratch,
   show `git status` and the tracked-file list, say what you will keep, and delete
   only after I say yes. Work on a branch, never on the default branch; detect it
   dynamically (`git symbolic-ref refs/remotes/origin/HEAD`), never hardcode it.
2. **Commits.** Do not commit or push until I ask. When I do: author is the
   configured git user only. Never add `Co-Authored-By`, `Signed-off-by`, "Generated
   with Claude Code", or any line naming Claude or Anthropic, in commits, PR titles
   or bodies. Never change `user.name` / `user.email`. Never use `--no-verify`, change
   `core.hooksPath`, or edit the hooks in `D:/src/eTamil-ops/hooks`. If a hook
   refuses, remove the offending line.
3. **Ask rather than guess** on anything regulatory (tax rates, drug schedules,
   licence rules). **Never invent a statutory figure.** Ship the table shape and
   mark every seeded figure `unverified` (this is the `nUlakam` convention: no rate
   is seeded; a missing rate is a `தவறு`, never zero).
4. **No fabricated data presented as real.** Demo seed data is labelled demo.
5. Surgical, minimal code. Every line traces to this brief. No speculative
   configurability.

### 1. Stack (fixed)

| Layer | Choice |
|---|---|
| Backend | **eTamil** (`.qmz`), run on the eTamil VM (`etamil --server` / `--async`). Business rules live in **`nUlakam`** (in `Maruff/eTamil_lang`), never in this repo |
| Database | **PostgreSQL 16**, always parameterised SQL, forward-only numbered migrations in `itam/` |
| Frontend | **React 19 + TypeScript + Vite**, presentation only. No totals, tax or state machines computed in the browser |
| Proxy | Caddy or nginx serves the build and proxies `/api` (the eTamil server has no static serving) |
| Tests | `cOqaZY` for eTamil, Playwright for critical journeys |
| Licence / header | AGPL-3.0-or-later; every source file starts with `// SPDX-License-Identifier: AGPL-3.0-or-later` and `// Copyright (C) 2026 Isha Maruff and Esan Maruff` |

Pin the eTamil release in `ETAMIL_VERSION` (CI and `.env.example`). Do not track
`main` of `eTamil_lang`. For the inner loop `ETAMIL_PATH` points at a local
`eTamil_lang` checkout (never committed).

### 2. Before you write code: study, then plan

1. Read, in this order: `eTamil_lang/nUlakam/README.md`,
   `eTamil_lang/docs/reference/QUICK_REFERENCE.md`, `SCRIPT_RULES.md`, `KEYWORDS.md`,
   `docs/backend/HTTP_SERVER_QUICKREF.md`, `DATABASE_COMMANDS_GUIDE.md`, then
   `examples/aluvalakam/` and `examples/katY/` (the conventions to copy), and the
   `nUlakam` families `kaNakkiyal/`, `paNam/`, `nAtkAtti/`, `oruwkiNYppu/`,
   `vativam/`, `qittam/nilYmARRam.qmz`, `cOqaZY/`.
2. Check which library families from `02-etamil-nulakam-enhancement-prompts.md`
   already exist in the pinned eTamil release. **Anything missing is a blocker for
   that module: stop and tell me; do not re-implement it in this repo.**
3. Write `urY/PLAN.md`: the module build order, the tables each module owns, the
   routes, and the `nUlakam` functions each route calls. Show me the plan and wait
   for approval before scaffolding.

### 3. Scope of v1.0 (MVP)

Five modules on one shared database, one identity, **one ledger**. Accounting is the
spine: every module that moves value posts a balanced journal entry through
`nUlakam/kaNakkiyal`.

| # | Module (dir) | In v1.0 | Explicitly out of v1.0 |
|---|---|---|---|
| 0 | `atiqqaLam` kernel + identity | Sign-in (bcrypt + JWT), roles/permissions, record rules (company scope), audit trail, numbering sequences, settings, validation accumulator, i18n Tamil/English | SSO, API keys, SoD pairs |
| 1 | `kaNakku` Accounting | Chart of accounts (pharmacy template), journal (immutable, reversal-only corrections), customer invoice and vendor bill posting, payments and matching, GST ledgers (CGST/SGST/IGST), trial balance, P&L, balance sheet, day book, party ledger/ageing, period close | e-invoice IRN, bank reconciliation, multi-currency, fixed assets, GST return filing |
| 2 | `carakku` Inventory | Product master, UoM and pack conversion, **batch + expiry on every stock line**, warehouses/locations, stock moves and quants, perpetual valuation (weighted average) posting to the ledger, reorder levels, stock count and adjustment with reason | Serials, landed cost, multi-step routes |
| 3 | `vaNikam` Sales & Purchase | Purchase: PO → goods receipt (batch, expiry, MRP, purchase rate, free quantity) → vendor bill → payment, purchase return (incl. expired stock). Sales: counter/retail invoice and B2B invoice, sales return, customer credit note, price from MRP with discount rules | Quotations, blanket orders, three-way match automation, e-commerce |
| 4 | `marunqakam` Pharmacy | Drug master (generic name, composition, strength, form, schedule), **FEFO picking**, near-expiry and expired reports, expiry write-off posting, **scheduled-drug sale rules** (prescription capture; Schedule H / H1 / X register with the fields the rule requires), substitutes by composition, drug licence numbers on company and suppliers, doctor and patient capture on a prescription sale | Cold chain, e-prescriptions, ABDM integration, online ordering |

A small **POS-style counter screen** inside Sales (barcode/scan or search, cart,
batch auto-picked by FEFO, split tender cash/UPI/card, receipt PDF) is in scope;
offline PoS is not.

### 4. Architecture rules (non-negotiable)

1. **Library-first.** A handler may only: read the request, authorise, load
   records, call `nUlakam`, persist, shape the response. Handler ≤ 40 code lines;
   module file ≤ 500 code lines; app code ≤ 25% of module total. A *rule*
   (arithmetic, validation, state transition, rounding, eligibility, tax) belongs
   in `nUlakam`. **Zero business rules in SQL `CASE` and zero in React.**
2. **Money is `BIGINT` minor units (paise).** Never `NUMERIC`, text or float.
   Convert once in the persistence layer; refuse an amount with more precision than
   paise instead of rounding it. Rates are exact decimal text. Quantities are
   integers in the unit category's reference unit (e.g. tablets, ml).
3. **Ledger is immutable.** Corrections are reversing entries with a reason and a
   link. Never `UPDATE`/`DELETE` a posted journal row; enforce with a DB trigger
   *and* a test.
4. **Nothing user-facing is hard-deleted.** Archive flag + reason.
5. **Every row** carries `tenant_id`, `company_id`, `created_by/at`, `modified_by/at`
   — written by the kernel, never by modules. **Primary keys are UUIDv7.** Every
   query goes through the kernel's list/filter layer so the tenant+company predicate
   is applied in one place; add PostgreSQL RLS as a second lock using `SET LOCAL`
   inside the kernel's transaction wrapper.
6. **Master data is effective-dated** (prices, tax codes, UoM, rates). Every lookup
   takes the date it is asked about; none defaults to today.
7. **Document state is data**: draft → confirmed → done → cancelled as transition
   tables via `qittam/nilYmARRam`.
8. **Quantity always carries its unit.**
9. **Outbox is the only way anything leaves** (mail, webhooks): written in the same
   transaction as the change.
10. **Config via `சூழல்("NAME", "default")` only**; defaults safe on a laptop and
    obviously wrong in production. No secrets in the repo.
11. **Naming**: family-noun prefix on new public functions; `_` prefix for helpers;
    no hard-reserved words (`எண்`, `சொல்`, `அணி`, `வரிசை`, `விதி`, `இடம்`, `உள்`,
    `வெளி`, `குழு`, `சேர்`); run `scripts/check_names.py` in `eTamil_lang` before
    proposing any library function. Field names are stored exactly as typed — pick
    one spelling per program.
12. **Bilingual**: comments in English inside `__…__`, Tamil in plain text; UI in
    Tamil and English from the first screen; each doc `X.md` has `X.ta.md`.

### 5. Repository layout to create

```
nivaqi/
  README.md  README.ta.md  AUTHORS  LICENSE  .env.example  docker-compose.yml
  urY/            PLAN.md  ARCHITECTURE.md  DECISIONS/  API.md  DEPLOY.md  RELEASE-1.0.md
  itam/            0001_*.sql … forward-only numbered migrations
  payiRci/         demo seed: one pharmacy company, drugs, vendors, batches, customers
  karuvi/          eTamil tools: migrate, seed, export, check (tamil-twin, API-drift)
  atiqqaLam/ kaNakku/ carakku/ vaNikam/ marunqakam/
      each: README MODEL API RULES LIBRARY DECISIONS (+ .ta twins)
            <module>_amYppu.qmz  _kaLam.qmz  _kYyALi.qmz  _cEvY.qmz  _cOqaZY.qmz
  mukappu/         React app
  urY/             these prompts (keep)
  (existing: urY/ARCHITECTURE.md, urY/CAPABILITIES.md, urY/DECISIONS/, karuvi/ — keep)
  .github/workflows/ci.yml
```

### 6. Database (PostgreSQL) — design requirements

Produce `urY/…/MODEL.md` and migrations for at least:

- Platform: `tenant`, `company` (GSTIN, PAN, drug licence nos., state code, fiscal
  year start), `user`, `role`, `permission`, `user_role`, `audit_log` (append-only),
  `sequence`, `setting`, `outbox`, `attachment`.
- Accounting: `account`, `journal`, `journal_line` (immutable), `period`,
  `tax_rate` (effective-dated, **no seeded rates**), `payment`, `payment_match`.
- Parties: `partner` (customer/vendor/both, GSTIN, PAN, drug licence, credit limit,
  addresses with state code for place of supply).
- Inventory: `product`, `product_uom`, `uom_conversion`, `warehouse`, `location`,
  `batch` (lot no., expiry, MRP, purchase rate), `stock_move`, `stock_quant`,
  `stock_count`.
- Trade: `purchase_order(+line)`, `goods_receipt(+line)`, `vendor_bill(+line)`,
  `sales_invoice(+line)`, `sales_return`, `purchase_return`, `price_rule`.
- Pharmacy: `drug` (generic, composition, strength, form, schedule), `drug_schedule`
  (code, requires_prescription, register_required — **marked unverified**),
  `prescription`, `schedule_register_entry`, `substitute_group`.

Constraints: foreign keys, `CHECK (debit_total = credit_total)` enforced per
journal, unique `(tenant_id, company_id, doc_no)`, partial indexes for active rows,
index `(company_id, product_id, expiry)` for FEFO. Triggers only for immutability,
never for business rules.

### 7. API contract

`/api/v1/<module>/<resource>`, JSON. `Authorization: Bearer <jwt>` (user, tenant,
company, role; 8 h). First handler call after parsing is the permission check.
One error shape: stable machine code, bilingual message, field. 409 for duplicates,
not 500. Every mutating call takes `Idempotency-Key` (fingerprint via
`oruwkiNYppu/kYrEkY`). Lists: `?vati=…&varicY=…&pakkam=…` with a total count;
CSV export from the same query. Every route is in `API.md`; CI fails on drift.

### 8. Key workflows (each must have a cross-module test)

1. **Purchase**: PO → receive goods with batch/expiry/MRP/free qty → stock in at
   weighted-average cost → vendor bill posts inventory + input GST + payable →
   payment settles the bill.
2. **Retail sale**: scan/search → FEFO batch picked (never an expired batch; refuse
   a near-expiry sale below the configured days-to-expiry unless the user has the
   override permission, audited) → Schedule H/H1/X requires prescription capture
   before confirm → invoice posts revenue + output GST (CGST/SGST or IGST by place
   of supply) + COGS/inventory → payment (split tender) → receipt PDF.
3. **Returns**: sales return restocks to the original batch and reverses the entry;
   purchase return (incl. expired) reduces stock and posts a debit note.
4. **Expiry write-off**: expired quants → adjustment with reason → posts a loss.
5. **Period close**: lock a period; posting into it is refused.

**Release gate after every cross-module test**: the trial balance balances, no
journal row was updated, and inventory valuation equals the stock-control account.

### 9. React app (`mukappu/`)

Home page with one section per module (a module not enabled is absent). Screens
named for tasks: Sell, Receive stock, Pay a vendor, Expiring soon, Day book,
Trial balance, Prescription register. One shared data table (server-side filter,
sort, pagination, column picker, CSV export, refresh) and one form framework;
Tamil/English switch; accessible; responsive; no hard-coded colours (CSS variables
for tokens). Calling any `nUlakam`-computed number means calling the API; do not
recompute.

### 10. Testing and CI

Four phases: (1) library rules as pure functions in `nUlakam` with `uqavi/`
examples (not in this repo); (2) per-module route tests against a real Postgres
with seed data; (3) cross-module flows from §8 as runnable scripts; (4) Playwright
for: sign in → receive stock → sell a Schedule H item with prescription → close the
day. CI runs: `etamil --check` on every `.qmz`, all `cOqaZY` suites, `check_names.py`,
migrations forward from empty, API/`API.md` drift check, Tamil-twin check, `npm audit`
(+ `trivy` on the image) with **no High/Critical**, and the code-ratio report.

### 11. Delivery order (stop and show me at each gate)

| Gate | Deliverable | Verify |
|---|---|---|
| G0 | Plan approved; wipe confirmed; scaffold + CI + empty app deployed locally with `docker compose up` | CI green; sign-in page loads |
| G1 | Kernel + identity + Partners-style CRUD proven end to end on **one** resource | Code ratio ≤ 25%; **review gate: if higher, fix the kernel before continuing** |
| G2 | Accounting | Trial balance balances; immutability test passes |
| G3 | Inventory + batch/expiry | FEFO test; valuation = control account |
| G4 | Sales & Purchase | Flows 1, 2, 3 pass |
| G5 | Pharmacy rules | Scheduled-drug and expiry flows pass; registers produced |
| G6 | React screens, Playwright, docs, `RELEASE-1.0.md`, demo seed | Full demo script runs from empty DB |

After each gate: summarise what changed, what is unverified, and what you could
not test. If a test fails, say so with the output. Do not claim done without
running it.

### 12. Pharmacy specifics to confirm with me before coding (ask, don't assume)

- Which state(s) and which drug schedules/registers apply; the exact fields the
  H1 register must hold.
- Pricing model: MRP-inclusive selling price, trade discount, scheme/free quantity
  handling, and whether purchase is at PTR/PTS.
- GST treatment per product (HSN, rate) — I supply the rates; you seed none.
- Minimum days-to-expiry on sale and on receipt.
- Number series format per document and whether gapless is required.
- Whether credit sales / customer accounts are needed in v1.0.

## PROMPT END
