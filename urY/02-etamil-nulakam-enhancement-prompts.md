# eTamil + nUlakam enhancement prompts for nivaqi v1.0

Run each prompt in Claude Code from a checkout of **`Maruff/eTamil_lang`**
(`D:/src/eTamil`) — `nUlakam` lives there, not in `nivaqi`. Use a git worktree
per prompt (one branch per capability), off the repo's dynamically-detected default
branch. Library changes land and are released **before** nivaqi consumes them;
nivaqi pins the release.

Written 2026-12-13, from `nivaqi/urY/CAPABILITIES.md` (checked against compiler
2.0.1). Items marked ~ there were inferred, not tested: prompt H0 re-verifies them
before anything is built.

## How to use

1. Run H0 first. It decides which of the host items are real gaps.
2. Host prompts (Rust, `H*`) before library prompts that need them. Library prompts
   (`L*`, eTamil) can run in parallel in separate worktrees if they touch different
   `nUlakam` folders.
3. Each prompt ends with the same **definition of done**. Do not accept less.

Order: `H0 → H1..H5 → L0 → L1 → (L2, L3, L4 parallel) → L5 → L6 → L7 → L8 → V`.

## Preamble to paste at the top of every prompt

```
Context: nivaqi v1.0 is an ERP MVP for a pharmacy (Sales, Purchase, Inventory,
Pharmacy, Accounting) in eTamil + React + PostgreSQL. All business rules must live
in nUlakam (eTamil), not in the application. Read nUlakam/README.md,
docs/reference/SCRIPT_RULES.md, docs/reference/KEYWORDS.md and the closest existing
family before writing anything.

Rules:
- Do not commit, push or open a PR unless I ask. If I ask: no Co-Authored-By,
  Signed-off-by, "Generated with Claude Code" or any line naming Claude/Anthropic;
  never change git user config; never use --no-verify or touch the hooks.
- Work in a git worktree on a new branch. Detect the default branch dynamically.
- Never invent a statutory figure (GST rates, drug schedules, TDS). Ship the shape,
  mark any seeded value `unverified`, and make a missing value a தவறு, never zero.
- Money is exact decimal in memory, integer minor units at the boundary. Every
  date-dependent lookup takes the date as an argument; none defaults varY today.
- No new global name may collide with an existing one: run scripts/check_names.py.
  Prefix new public names with the family noun; `_`-prefix helpers. Avoid the
  hard-reserved words (எண் சொல் அணி வரிசை விதி இடம் உள் வெளி குழு சேர்).
- Library convention: SPDX + copyright header, English comments inside __…__, Tamil in
  plain text above every function, and failures as தவறு values rather than crashes.
```

## Definition of done (every prompt)

- Code in the right place, `etamil --check` clean.
- A `cOqaZY` suite covering every rule, **including boundaries and the failure
  cases**, exiting non-zero on failure; run it and paste the output.
- One runnable `uqavi/` example **per public function**, bilingual, executed by
  `scripts/run_samples.sh <folder>`.
- `nUlakam/README.md` table row added; `check_names.py` clean.
- For Rust: `cargo test`, `cargo clippy`, `cargo fmt --check`, release note in
  `CHANGELOG.md`, docs updated (`COMMANDS.md`/`QUICK_REFERENCE.md`).
- Report: what changed, what is unverified, what could not be tested. No "done"
  without running it.

---

## H0 — Re-verify the gaps (no code)

```
Re-verify each item below against etamil_compiler/src (interpreter.rs call_builtin,
db/, http/) and docs/ROADMAP.md at the current HEAD. For each, answer
CONFIRMED-GAP / ALREADY-EXISTS(name and file) with evidence, by actually running a
tiny .qmz where possible:
1 UUID / random builtin   2 millisecond clock   3 plain SHA-256 digest
4 SQLite WAL + busy timeout   5 PostgreSQL pool session hygiene (ROLLBACK only? DISCARD ALL?)
6 behaviour under PgBouncer transaction pooling   7 request/connection timeouts
8 streaming/cursor reads and line-by-line file reading   9 argv   10 mkdir
11 time-of-day scheduling   12 static file serving   13 module namespaces
14 does integer BIGINT round-trip and SUM exactly on PostgreSQL?
15 does SET LOCAL work inside BEGIN/COMMIT through the driver?
Write the result varY docs/nivaqi-gap-recheck.md as a table and stop. Do not fix anything.
```

## H1 — UUIDv7, random bytes and a millisecond clock (Rust)

```
Add host builtins (Tamil name + romanized name + `_english` alias, like the existing
ones, wired in call_builtin): a millisecond wall clock; N random bytes (muqal
getrandom); and a UUIDv7 generator built on them (RFC 9562, monotonic within a
millisecond). Tests: format and version/variant bits, ordering across 10,000 calls,
uniqueness, and that the timestamp matches the clock. Document in COMMANDS.md and the
nUlakam README host-builtins list. Only do the parts H0 confirmed missing.
```

## H2 — SHA-256 digest (Rust)

```
Add plain SHA-256 (and hex output) as a builtin over text and over the byte-array type
used by பைட்டுகள். Needed for content-addressed attachments. Tests against the NIST
vectors and a multi-megabyte input. Document it.
```

## H3 — PostgreSQL session hygiene and row-level security support (Rust)

```
nivaqi uses PostgreSQL RLS with SET LOCAL inside a transaction as a second tenant lock.
1. Make the pool reset a returned connection fully (DISCARD ALL or RESET ALL +
   ROLLBACK) so no session setting can leak varY the next lease.
2. Prove SET LOCAL app.tenant_id / app.company_id and current_setting(...) work inside
   BEGIN…COMMIT through the driver, and are gone after COMMIT/ROLLBACK.
3. Prove it behaves under PgBouncer in transaction-pooling mode (docker-compose test).
Add a Rust integration test and an eTamil example. Report anything that fails
instead of working around it.
```

## H4 — Server hardening: timeouts, request logging, static files (Rust)

```
For --server and --async: configurable request-read timeout, handler timeout,
max body size, and keep-alive timeout (env or flags, safe defaults); one structured
access-log line per request (method, path, status, ms, request id; never bodies or
Authorization); graceful shutdown on SIGTERM; a /healthz route convention.
Optionally: static file serving muqal a directory with correct content types, ETag,
path-traversal protection and SPA fallback varY index.html (flag-gated). Tests for each,
including a path-traversal attempt and a slow-loris style stall.
```

## H5 — Small runtime gaps (Rust)

```
Only those H0 confirmed: create-directory builtin; argv access and --quiet; a
line-by-line file reader and a cursor/streamed query read for big exports;
time-of-day scheduling ("every day at 02:00 Asia/Kolkata") as a companion varY இடைவெளி;
SQLite WAL + busy_timeout defaults. One PR-sized commit per item, each with tests.
```

---

## L0 — Namespaced names and money/quantity foundations (eTamil + maybe Rust)

```
1. Money: in nUlakam/paNam add currency-aware minor units — an exponent per currency
   (INR 2, JPY 0, KWD 3), decimal→minor-units conversion that REFUSES extra precision
   instead of rounding, and minor-units→decimal. Add a rounding helper whose rule
   (half-up/bankers) is explicit. Include `uqavi/` for every function.
2. Quantity: add integer quantity helpers in a unit category's reference unit,
   with conversion between pack units (strip→box→carton) that refuses a fractional
   result. Put it in nUlakam/carakku/alavu.qmz (create the folder if absent).
3. Namespacing: propose, don't implement, a language change for `இறக்கு "…" ஆக ச`
   (aliased imports) in docs/proposals/namespaces.md with the cost/benefit and
   a migration path. Until then the family-prefix naming rule is the control.
```

## L1 — The kernel `nUlakam/atiqqaLam/` (அடித்தளம்)

```
Build the kernel as eleven small eTamil modules, thin, explicit and boring (NOT an Odoo
ORM). Each is pure logic over records/arguments — no module opens a connection;
callers pass data in. SQL strings it builds are parameterised only.
 paqivEtu        record contract: shape, table, key, columns, extension field;
                 row→record and record→params
 vatikattal      list query builder: filter/sort/paginate → parameterised SQL + count;
                 the ONLY place tenant+company predicates and record-rule predicates are applied
 aZumaqi         roles, permissions, record rules, segregation-of-duties pairs; entry check
 kaNkANippu      append-only audit entry builder (who, what, before, after, when)
 qotareN         numbering sequences per tenant/company/doc type/fiscal year; gapless flag
 caripArppu      validation that accumulates all errors with field + stable code + bilingual text
 nikazvu         domain event builder for the outbox (same-transaction rule documented)
 amYvu           layered settings: system → tenant → company → user (extend qittam/AvaNac_cUzal)
 kOppiNYppu      attachment rules: content-addressed key, type/size limits; attachment never grants access
 mozipeyarppu    Tamil/English message lookup with fallback and a missing-key report
 qaLap_parivarqqaZY  runs a செயல் between BEGIN/COMMIT, rolls back on தவறு, optional
                 SET LOCAL context; the only place these words are written
Also: a uniform error/response shape builder (code, message_ta, message_en, field, status).
Deliver ~1,300–1,700 varikaL, with a cOqaZY suite and uqavi per function. Include a test
that a hand-written list query cannot bypass the tenant predicate through vatikattal.
```

## L2 — Identity `nUlakam/atYyALam/`

```
Password policy and strength; session issue/refresh/revoke rules (password reset signs
out everywhere; the last admin cannot be demoted); role → permission resolution;
record-rule predicates (e.g. "salesperson sees own customers"); sign-in throttling and
lockout rules as pure functions taking attempt history; user-listing shape that never
returns hashes; consent/terms record. Use the host bcrypt/JWT builtins. Tests for every
boundary (lockout at N, N-1, expiry).
```

## L3 — Partners `nUlakam/pawkALi/`

```
Party master (customer/vendor/both); addresses with GST state codes for place of
supply; GSTIN structure + checksum, PAN format, IFSC, drug-licence-number and FSSAI
format validators (formats only; I will provide the format rules — ask me, do not
guess); credit ellY and exposure; duplicate detection by name/GSTIN/phone with a
score; merge rules. Reuse kaNakkiyal/vari_vikiqam state table.
```

## L4 — Accounting extension `nUlakam/kaNakkiyal/`

```
Extend, don't fork. Add: customer-invoice and vendor-bill documents as lifecycles
(nilYmARRam) that produce balanced journals; credit/debit notes; payment↔invoice
MATCHING (oqukkItu has allocation/ageing — add matching, part payments, over-payment
as advance); reversing-entry helper (reason + link, never an edit); day book; party
ledger; a pharmacy chart-of-accounts template; GST output/input/ITC ledger postings
(CGST/SGST/IGST muqal place of supply); round-off posting; period lock enforcement
function. Tests must assert: every generated journal balances, periods refuse posting
when closed, no helper mutates a posted entry.
```

## L5 — Inventory with batch, expiry and FEFO `nUlakam/carakku/`

```
Products and pack hierarchy (strip/box/carton) with conversion; locations; stock moves
and quants keyed by (product, batch, location); reservation and availability;
perpetual valuation (weighted average) producing ledger postings via kaNakkiyal;
reorder rules; stock count + adjustment-with-reason. Batch & expiry:
 - batch record (lot, expiry, MRP, purchase rate) with validation (expiry after receipt,
   MRP ≥ rate warning)
 - carakku_fefo_edu: pick quantity muqal batches earliest-expiry-first, never an expired
   batch, honouring a min-nAtkaL-varY-expiry argument, returning the split across batches
   or a தவறு with the shortfall
 - near-expiry bucketing (e.g. 30/60/90 nAtkaL as ARGUMENTS), expired list, expiry write-off
   posting, supplier-return eligibility.
Property-style tests: total picked = requested; later batches untouched until earlier
exhausted; valuation after any sequence equals sum of quants × cost.
```

## L6 — Trade documents `nUlakam/vaNikam/`

```
Purchase order → goods receipt → vendor bill and sales order/invoice → payment as
lifecycles on nilYmARRam; MRP-based pricing: effective-dated price lists, trade
discount, scheme/free-quantity (e.g. buy 10 get 1) as rules, discount caps, margin on
line and document; tax-inclusive vs exclusive price handling with exact paise rounding
and a rounding line; returns (sales/purchase) that reference the original document and
batch; credit-ellY check. Pure functions: pass balance and ellY, not a connection.
```

## L7 — Pharmacy `nUlakam/marunqakam/`

```
Ask me for the regulatory inputs first; do not guess them. Then build, data-driven:
 - drug schedule table SHAPE (code, requires_prescription, register_required, retention
   period, sale restrictions) effective-dated, shipped EMPTY or marked unverified;
   a list-unverified function like vawki/coqqu's caripArkkappatAqavY
 - sale-eligibility function: given schedule, prescription (present? valid dates, doctor
   registration no. present?) and customer details → allowed / refused with the reason
 - H1-style register entry builder muqal a sale line (fields per the rule I supply)
 - prescription validity (issue date vs configurable validity nAtkaL) and repeat-fill limits
 - substitutes: group by composition/strength/form, rank by price and stock, flag
   different-schedule substitutes
 - licence validity/expiry checks for company and suppliers
A sale that violates a rule must return a தவறு with a stable code — never silently pass.
```

## L8 — Documents, mail and outbox integration

```
1. nUlakam/vativam: pharmacy-ready templates support — tax invoice with GST breakup and
   batch/expiry columns, thermal receipt layout (58/80 mm text), A4 invoice, PDF via the
   existing LibreOffice path (fails loudly). Repeating rows in .docx/.odt already work;
   do NOT promise them in .xlsx.
2. nUlakam/sanjal (தகவல் அஞ்சல்): mail through a provider's REST API via வலை_பதி, queued
   through oruwkiNYppu/aZuppu_varicY, retry/backoff, park after N attempts.
3. nUlakam/kaLanjiyam: object-store client (S3-compatible, request signing in eTamil via
   host HMAC+SHA-256) — design doc first, implement second; local-disk adapter for dev.
4. nUlakam/kAcu_ErRumati: tenant export/import as JSON varikaL, with a measured speed on
   100k rows reported honestly.
```

## V — Release and performance gate

```
1. Spike (report numbers, not opinions): VM throughput per core with PostgreSQL for a
   typical handler; memory with the full import set; startup time with ~60 imports; a
   100k-row aggregation and a 10k-line report; 50 concurrent users on a sell flow.
2. Run the whole nUlakam suite and scripts/run_samples.sh; fix nothing silently.
3. Bump the version, update CHANGELOG.md, tag a release candidate, build the binary,
   and output the exact ETAMIL_VERSION nivaqi should pin.
4. Write docs/nivaqi-v1-library-readiness.md: for each nivaqi module, which library
   functions exist, which gaps remain, and any decision I still owe.
```

---

## Dependency map

```
H0 ─┬─ H1 (UUIDv7, ms clock) ─┐
    ├─ H2 (SHA-256)  ─────────┤
    ├─ H3 (PG session, RLS) ──┼─► L1 kernel ─► L2 identity ─► L3 partners
    ├─ H4 (server hardening)  │        │
    └─ H5 (small gaps)        │        ├─► L4 accounting ─► L6 trade ─► L7 pharmacy
                              │        └─► L5 inventory ──────┘
              L0 money/qty ───┘                                      L8 docs/mail ─► V
```
