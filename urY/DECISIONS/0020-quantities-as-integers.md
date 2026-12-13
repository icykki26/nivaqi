# 0020 — Quantities are integers in the unit category's reference unit

**Status:** accepted, 2026-12-13, on the owner's approval of `urY/PLAN.md`
conflict C6. Closes the quantities item left open in
[0015](0015-money-as-integer-minor-units.md).

## Decision

Every stored quantity is an **integer count of the unit category's reference
unit**: tablets for a strip, box or carton of tablets; millilitres for liquids;
grams for weight. `BIGINT` on PostgreSQL.

- A pack unit (strip, box, carton) is a **conversion factor to the reference
  unit**, held in `uom_conversion` and effective-dated. Conversion that would
  leave a fraction of the reference unit is refused, not rounded.
- A quantity is never stored or passed without its unit (ARCHITECTURE section 6.4,
  rule 8). The pair is (integer, unit), and display converts at the edge only.
- Free quantity, returns, counts, reservations and valuation all use the same
  integer representation, so `SUM`, ordering and indexes are exact.
- The conversion lives in `nUlakam/carakku` (prompt L0), never in a handler or in
  React.

## Not taken

`NUMERIC` quantities (fractional stock invites silent drift) and floats.

## Open

- Loose sale of a partial strip is allowed only if the product's reference unit is
  the tablet; whether the pharmacy permits it is a regulatory question for the
  owner (PLAN section 5).
