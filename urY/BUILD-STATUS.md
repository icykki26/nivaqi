# nivaqi v1.0 — build status

Written 2026-12-13. **Honest scope: the RULES are built and tested; the PERSISTENCE and SCREENS are written but not run.**
Nothing is committed or pushed in either repository.

## Built and verified (run with eTamil 2.0.1)

Library code in `eTamil_lang`, worktree `D:/src/eTamil-nivaqi-libs`, branch `feat/nivaqi-libs` (off tag `v2.0.1`):

| Family | File | Suite |
|---|---|---|
| `carakku` (quantity, batch, expiry, FEFO, weighted-average value) | `nUlakam/carakku/alavu.qmz`, `qokuqi.qmz` | `carakku_cOqaZY.qmz`: 43 of 43 |
| `marunqakam` (schedule table, prescription, sale decision, register line, substitutes, licence) | `nUlakam/marunqakam/viqikaL.qmz` | `marunqakam_cOqaZY.qmz`: 23 of 23 |
| `vaNikam` (tax carved from MRP, state split, discount, schemes, document totals with round-off, margin, credit check) | `nUlakam/vaNikam/vilY.qmz` | `vaNikam_cOqaZY.qmz`: 32 of 32 |
| `kaNakkiyal` additions (sale, purchase, expiry write-off, reversal entries) | `nUlakam/kaNakkiyal/viRpaZY_paqivu.qmz`, `carakku_paqivu.qmz` | covered by the vaNikam suite and the flow test |
| `atiqqaLam` slice (accumulating validation, fiscal year and document number, permissions and record rule, last-manager guard, list-query builder that always carries tenant and company) | `nUlakam/atiqqaLam/atiqqaLam.qmz` | `atiqqaLam_cOqaZY.qmz`: 31 of 31 |

Cross-module flow in this repo: `karuvi/ottam_cOqaZY.qmz`, 15 of 15: purchase, FEFO sale, scheduled-drug refusal, expiry
write-off, reversal; the trial balance balances after every step and the stock account equals the batch values.
The Tamil-twin check passes.

Run any of them:

```powershell
$env:ETAMIL_PATH = "D:/src/eTamil-nivaqi-libs"
D:/src/_tools/etamil-2.0.1/etamil-windows-x64/etamil.exe --vm nUlakam/carakku/carakku_cOqaZY.qmz
D:/src/_tools/etamil-2.0.1/etamil-windows-x64/etamil.exe --vm karuvi/ottam_cOqaZY.qmz
```

## Verified against a real PostgreSQL 16.16 (added 2026-12-13)

Portable PostgreSQL at `D:/src/_tools/postgres-16.16`, started on port 54329.

- `itam/0001..0004_*.sql` and `payiRci/0001_demo.sql` apply clean from an empty database.
- `itam/tests/0001_constraints.sql`: **33 database checks pass** (balance, immutability, closed period, reversal reason, batch and move rules, idempotency, empty tax and schedule tables).
- `karuvi/pg_cOqaZY.qmz`: **14 of 14** eTamil-on-PostgreSQL checks: SET LOCAL context, gapless numbers, audit row, tenant-scoped generated list query, a sale entry written by `kaNakku/kaNakku_kaLam.qmz` and re-checked by the database, rollback leaves nothing.
- Driver limits found by running it are in `OPEN-QUESTIONS.md` Q29.

## Written, syntax-checked only, NOT run

- `vaNikam/vaNikam_cEvY.qmz`: `etamil --check` passes. Its route blocks cannot be imported by a test under `--vm`, so its SQL was converted to `$n` but never executed.
- `mukappu/`: Next.js sources; dependencies not installed, not type-checked, not built.

## Not built

Purchase, returns, accounting and report routes; sign-in; the row writers of the sale handler; the `/stock/expiring`
route; `uqavi/` examples; CI; Playwright; the nUlakam README table rows. See `OPEN-QUESTIONS.md` Q21-Q28.

## Findings worth knowing

- eTamil reserves more words than the keyword table lists: `அட்டை குறியீடு சுற்று வரம்பு உடல் தலைப்பு நிலை_குறி வரி எண்`
  cannot be variable or parameter names. Each cost a failed run.
- The host sorts records only by a NUMBER field, so a text sort (expiry dates) is written in eTamil (`carakku_காலாவதி_வரிசை`).
- The earlier gap re-check searched a stale branch checkout; see `gap-recheck-2026-12-13.md`.
