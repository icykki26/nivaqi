# 0019 — v1.0 is a pharmacy MVP, built on a Next.js front end, online only

**Status:** accepted, 2026-12-13, on the owner's approval of `urY/PLAN.md`
conflicts C1-C5. Re-orders [0007](0007-pilots.md); defers, does not reverse,
[0005](0005-pos-offline-first.md) and the edge placement of [0013](0013-edge-placement.md).

## Context

The v1.0 build prompt (`urY/01-nivaqi-v1-build-prompt.md`) asks for a pharmacy
MVP: Sales, Purchase, Inventory, Pharmacy and Accounting. The founding decisions
put the pharmacy third, after the IT consulting MNC and the dry fruit store, and
chose Next.js over Vite, a SQLite edge, and an offline-first PoS.

## Decision

1. **v1.0 is the pharmacy pilot first (C1).** It carries inventory with batch,
   expiry and FEFO, sales and purchase documents, pharmacy rules and accounting in
   one release. The MNC's pieces (employee, timesheets, project billing, Ind AS 115
   revenue) leave v1.0 and follow it. 0007's order is superseded; its two warnings
   (requirements are inferred, not gathered; one developer cannot support four
   live pilots) still stand.
2. **The front end follows [0016](0016-front-end.md) (C2):** React with Next.js and
   TypeScript, a static export, plain CSS with design tokens as variables, no
   Tailwind, the form and list framework in `eTamil-ciRal`, pinned per
   [0018](0018-consuming-ciral.md). The build prompt's mention of Vite is dropped.
3. **A reverse proxy serves the build (C3).** Static serving inside the eTamil
   server (CAPABILITIES item 24) stays optional and is not on v1.0's path.
4. **PostgreSQL only in v1.0 (C4).** Migrations are kept portable so the SQLite
   edge placement of 0013 and 0014 can follow. No edge work in v1.0.
5. **The counter screen is online only (C5).** The offline PoS of 0005 is
   deferred. Receipt numbering is per company in v1.0, not per terminal.

## Consequences

- The MNC pilot's go-live moves after v1.0. If a second person is not available,
  the schedule in ARCHITECTURE section 12 is re-estimated; nothing here changes it.
- Every module is built to the nine deliverables of ARCHITECTURE section 9.
- Library work lands in `eTamil_lang` first (prompts in
  `urY/02-etamil-nulakam-enhancement-prompts.md`); this repository blocks on it.
