# Host-gap re-check (prompt H0), 2026-12-13

Checked against **eTamil v2.0.1** (tag `v2.0.1`, local checkout `D:/src/eTamil-v201`,
compiler 2.0.1, released 2026-12-12), by **searching the source only**. Nothing was
executed: the eTamil binaries on this machine (0.3.0, 0.4.0) are older than 2.0.1.
"Gap" means "no builtin found by search"; a builtin under a name not searched for
would be missed. Items 14 and 15 need a running PostgreSQL and are untested.

**Correction to an earlier version of this file.** The first pass searched
`D:/src/eTamil`, which is checked out on the branch `docs/wikipedia-1.4.2`, not on
a release. That branch carries commits that are **not in v2.0.1 or `origin/main`**
(including a SHA-256 builtin and the e-Sign primitives), so it wrongly reported
SHA-256 as present. v2.x is the target (owner's instruction), so everything below
is against v2.0.1.

| # | Item | Result | Evidence in v2.0.1 |
|---|---|---|---|
| 1 | UUID / random-bytes builtin | **Gap** | `getrandom` appears only in internal modules; no builtin exposes it |
| 2 | Wall-clock millisecond | **Gap** | `வன்_மில்லி` is milliseconds *since the program began*; `இப்போதைய_நொடி` is whole seconds. UUIDv7 needs Unix milliseconds |
| 3 | Plain SHA-256 | **Gap** | No `sha256` builtin in `src/` (the one seen earlier is on an unmerged branch) |
| 4 | SQLite WAL and busy timeout | **Gap** | Not in `db/sqlite.rs`. Deferred: v1.0 is PostgreSQL only (0019) |
| 5 | PostgreSQL pool session hygiene | **Gap** | `db/pool.rs:112` resets with `ROLLBACK` only |
| 6 | PgBouncer transaction pooling | **Untested** | needs a real test |
| 7 | Request and connection timeouts | **Unverified** | not searched in depth |
| 8 | Streaming reads, line-by-line file reading | **Gap** | only stdin and serial line reads found |
| 9 | argv for programs | **Gap** | no program-level builtin found |
| 10 | Create directory | **Gap** | no `create_dir` in the interpreter |
| 11 | Time-of-day scheduling | **Not searched again** | was a gap at 1.4.2 |
| 12 | Static file serving | **Gap (probable)** | no static-serving code found in `http/`. Optional for v1.0 (0019) |
| 13 | Module namespaces | **Gap** | no aliased-import syntax found |
| 14 | BIGINT round-trip and exact `SUM` on PostgreSQL | **Not run** | needs PostgreSQL and a 2.0.1 binary |
| 15 | `SET LOCAL` inside `BEGIN…COMMIT` through the driver | **Not run** | same |

## What this changes

- **Keep H1** (wall-clock ms, random bytes, UUIDv7), **H2** (SHA-256, restored),
  **H3** (pool reset, RLS, PgBouncer), and the parts of **H5** v1.0 needs
  (line-by-line reading, create-directory, argv).
- **Defer** SQLite WAL and static serving.
- The nUlakam in v2.0.1 has no `atiqqaLam`, `atYyALam`, `pawkALi`, `carakku`,
  `vaNikam` or `marunqakam`; the blocker in `PLAN.md` stands.
- **Work for the library prompts must start from a clean branch off `origin/main`
  or the `v2.0.1` tag**, in a worktree, not from `docs/wikipedia-1.4.2`.
- **Pinned release for nivaqi: `ETAMIL_VERSION=2.0.1`.** Release asset
  `etamil-windows-x64.zip` exists (about 7.5 MB); not downloaded yet.

## Binary installed

`etamil 2.0.1` (`etamil-windows-x64.zip`, SHA-256 `051eee37…2558`, verified against the
published checksum) is at `D:/src/_tools/etamil-2.0.1/etamil-windows-x64/etamil.exe`.
With `ETAMIL_PATH=D:/src/eTamil-v201`, the Tamil-twin suite passes **26 of 26** after
the `docs/` → `urY/` rename. Items 14 and 15 are still not run (they need PostgreSQL).
