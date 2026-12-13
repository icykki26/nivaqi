# 0021 — Every name is ezuqqu; the front end translates at the edge

**Status:** accepted, 2026-12-13, on the owner's instruction: "all names (files, functions, variables, etc.) should use
eTamil transliteration, neither Tamil nor English", for scripts, the database and the nUlakam libraries.

## Decision

- Every name in an eTamil script is written in the **ezuqqu** scheme (one Latin letter per Tamil letter, for example
  `viRpaZY` for விற்பனை, `kuRi` for குறி). This covers files, functions, variables, SQL tables, columns, settings keys,
  permission codes, API paths that name a module, and JSON field names.
- PostgreSQL folds unquoted names to lower case, which would merge `kuRi` and `kuri`. **Every SQL identifier is therefore
  written in double quotes** (`"kuRi"`), inside the scripts as `\"kuRi\"`.
- The libraries in `nUlakam` and their consumers (examples, Rust tests, editor data) were renamed the same way, and the
  upstream functions this repository calls kept their (now ezuqqu) names.
- The **front end** (`mukappu`) speaks the wire names only inside `lib/aNukkam.ts`. It keeps one table
  (`lib/peyarkaL.ts`) from English names to wire names and converts every request and response once, at the edge, so the
  screens read plain English names. Money stays whole paise; it is only formatted.
- Directory and file names under `mukappu/app` are ezuqqu too, because they are URLs the API-facing layer shares
  (`/viRpaZY/`, `/koLmuqal/`, `/carakku/`, `/kaNakkiyal/`). Names inside TypeScript are English: the rule is the eTamil
  script policy, and TypeScript is not an eTamil script.

## Why

The policy says one scheme for names; Tamil letters and English words both break it. Keeping the translation table in
one file means a rename is one edit, and the screens stay readable to a TypeScript reader.

## Costs

- `lib/peyarkaL.ts` must list every key the screens use; a key it does not know is sent and read as it is.
- Error messages from the server mention wire names (`muqal வேண்டும்`).
- Every new SQL string needs its identifiers quoted; the script-rule checker does not check SQL.

## Rejected

- Tamil script identifiers: breaks the policy and the shell and URL tooling.
- English names: breaks the policy.
- Lower-case-only ezuqqu names: loses the case that keeps ள, ழ, ற, ன distinct from ல, ள, ர, ந.
