# nivaqi v1.0 (pharmacy MVP) — plan

**Status: DRAFT for the owner's approval. No code has been written.** Produced
2026-12-13 by step 2 of `01-nivaqi-v1-build-prompt.md`, from `ARCHITECTURE.md`,
`CAPABILITIES.md`, decisions 0001-0018 and `eTamil_lang` v2.0.1 (compiler 2.0.1; pinned `ETAMIL_VERSION=2.0.1`).

## 1. Blockers found

**None of the library families v1.0 needs exist in `nUlakam` yet.** Checked in
`D:/src/eTamil/nUlakam` (and the `nivaqi-erp-development` worktree there):

| Needed | Exists? |
|---|---|
| `atiqqaLam` kernel (11 modules) | no |
| `atYyALam` identity | no |
| `pawkALi` partners | no |
| `carakku` inventory, batch, expiry, FEFO | no |
| `vaNikam` sales and purchase | no |
| `marunqakam` pharmacy | no |
| `kaNakkiyal` extensions (invoice/bill documents, matching, reversal, day book) | partly: chart, journal, GST, periods, allocation, statements exist; matching and documents do not |
| Host: UUIDv7/random, ms clock, SHA-256, PG session reset | unverified; `CAPABILITIES.md` items 1-3 and 6 are inferred (~), not tested |

Per the build prompt, a missing family blocks its module, and it is not to be
re-implemented here. So **the first work is in `eTamil_lang`, not this repo**: run
`02-etamil-nulakam-enhancement-prompts.md` in order H0, then H1-H3, L0, L1.

## 2. Conflicts between the build prompt and the founding decisions

Each needs your ruling; the answer becomes a numbered file in `DECISIONS/`.

| # | Prompt says | Founding decision says | Recommendation |
|---|---|---|---|
| C1 | v1.0 is the pharmacy MVP | 0007: pharmacy is wave 3, after MNC and dry fruit (it needs inventory and FEFO built on a proven inventory) | Accept pharmacy-first as a re-order. v1.0 then carries inventory, batch and expiry, trade documents and pharmacy rules in one release; the MNC pieces (timesheets, projects, Ind AS 115) leave v1.0. Record as 0019, superseding 0007's order |
| C2 | React 19 + Vite | 0016: Next.js, static export, plain CSS tokens, framework in `eTamil-ciRal/ui`, **no Tailwind** | Follow 0016 (Next.js static export via eTamil-ciRal, pinned per 0018). The prompt's "tokens as CSS variables" already agrees |
| C3 | Caddy/nginx serves the build | 0016/CAPABILITIES 24: a static-serving feature in the eTamil server is wanted | Use the reverse proxy for v1.0; H4 (static serving) is optional |
| C4 | One database, PostgreSQL only | 0014: SQLite on the edge, PostgreSQL in cloud | v1.0 targets PostgreSQL only; write migrations so they are portable, and defer the SQLite/edge placement |
| C5 | PoS-style counter screen online-only | 0005: PoS offline-first on Android | Online counter screen in v1.0. Offline is out of scope; record that 0005 is deferred, not reversed |
| C6 | Quantities as integers in a reference unit | 0015 leaves quantities **open** | Settle it now (recommended): integer in the category's reference unit (tablets, ml, g). Needed before the inventory schema. Record as 0020 |
| C7 | Module dir `kaNakku` | ARCHITECTURE uses `kaNakku` (M3) | Agree, no conflict. Noted because the library family is `kaNakkiyal` |

## 3. Module order and what each owns

Library work lands and is released in `eTamil_lang` first; this repo then adds
only schema, mapping, handlers, routes, tests, screens, seed and docs.

| Gate | Module | Tables owned (typed columns; money `BIGINT` paise; UUIDv7 keys) | Routes (prefix `/api/v1`) | `nUlakam` it calls |
|---|---|---|---|---|
| G0 | scaffold | none | `/healthz` | — |
| G1 | `atiqqaLam` + identity | tenant, company, user, role, permission, user_role, audit_log, sequence, setting, outbox, attachment | `auth/sign-in`, `auth/refresh`, `users`, `roles`, `companies`, `settings` | `atiqqaLam/*`, `atYyALam/*` |
| G1 | partners (the proof module) | partner (+address, bank) | `partners` | `pawkALi/*` |
| G2 | `kaNakku` | account, journal, journal_line, period, tax_rate, payment, payment_match | `accounts`, `journals`, `periods`, `payments`, `reports/trial-balance`, `reports/pnl`, `reports/balance-sheet`, `reports/day-book`, `reports/ageing` | `kaNakkiyal/*` (extended) |
| G3 | `carakku` | product, product_uom, uom_conversion, warehouse, location, batch, stock_move, stock_quant, stock_count | `products`, `batches`, `stock/moves`, `stock/availability`, `stock/counts`, `reports/near-expiry` | `carakku/*` |
| G4 | `vaNikam` | purchase_order, goods_receipt, vendor_bill, sales_invoice, sales_return, purchase_return, price_rule (+lines) | `purchase-orders`, `receipts`, `vendor-bills`, `sales-invoices`, `returns/*`, `price-rules` | `vaNikam/*` |
| G5 | `marunqakam` | drug, drug_schedule, prescription, schedule_register_entry, substitute_group | `drugs`, `prescriptions`, `registers/schedule`, `substitutes` | `marunqakam/*` |
| G6 | `mukappu` + docs | none | — | API only |

Each module ships the nine deliverables in ARCHITECTURE section 9 (bilingual
docs, `uqavi/` examples in the library, `cOqaZY` suites, migrations, seed, an
end-to-end script).

## 4. Cross-module gates (from the build prompt, section 8)

Purchase flow; retail sale with FEFO and scheduled-drug rule; returns; expiry
write-off; period close. After every one: trial balance balances, no journal row
updated, inventory valuation equals the stock-control account.

## 5. Open questions (the owner's, not the developer's)

1. Rulings on C1-C6 above.
2. **Pharmacy regulatory inputs** (build prompt section 12): states and schedules
   that apply, the exact fields of the H1 register, minimum days to expiry on
   sale and receipt. No statutory figure will be written without them.
3. Pricing model: MRP-inclusive selling price, trade discount, scheme and free
   quantity, PTR/PTS.
4. GST per product (HSN and rate): you supply, nothing is seeded.
5. Numbering format and whether gapless is required; whether credit sales are in
   v1.0.
6. Which tenant/company is the pilot pharmacy, so demo seed data can be shaped like it.

## 6. Proposed next steps, after approval

1. Record C1-C6 as `DECISIONS/0019-…`, `0020-…`, and update the index.
2. In `eTamil_lang`: run prompt H0 (re-verify host gaps), then H1-H3 and L0, L1.
3. Return here for G0 (scaffold, CI, empty app) once the kernel release exists.

## 7. Not measured

Throughput per core on PostgreSQL, memory with the full import set, startup with
~60 imports, RLS through the driver, integer money round-trip. All are in the
performance spike (prompt V and ARCHITECTURE section 15) and nothing here claims
a number.
