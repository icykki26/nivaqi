# mukappu — the React front end

[தமிழ்](README.ta.md)

Next.js 15 static export (decision 0016), React 19, plain CSS with design tokens as variables, Tamil and English with a
one-click switch. It computes nothing: every figure is what the server returned; money is whole paise that is only
formatted (`lib/paNam.ts`). The only place that talks to the server is `lib/aNukkam.ts`, which converts between English
names and the API's ezuqqu names (decision 0021).

| Screen | Path | What it does |
|---|---|---|
| Sign in | `/uLnuzaivu/` | login; the four demo users are one click away |
| Dashboard | `/` | today and month sales, stock value, payables, expiring and expired stock, low stock, top sellers, trend |
| Counter sale | `/viRpaZY/` | search, tap to add, payment method, customer, prescription capture for scheduled drugs, bill |
| Invoices | `/viRpaZY/pattiyal/`, `/viRpaZY/vilYppattiyal/?kuRi=` | list, printable invoice, sales return |
| Purchases | `/koLmuqal/`, `/koLmuqal/puqiyaqu/`, `/koLmuqal/pattiyal/?kuRi=` | bills, new bill, vendor payment, purchase return |
| Stock | `/carakku/` | on hand with batches, expiry, valuation checked against the ledger, write-off |
| Pharmacy | `/marunqakam/` | schedule register, prescriptions, substitutes, schedules |
| Accounting | `/kaNakkiyal/`, `/aRikkYkaL/` | chart of accounts, journal, statements, manual entry, P&L, balance sheet, trial balance |
| Masters | `/paNtam/`, `/pawkALikaL/` | products and customers/vendors |
| Settings | `/amaippu/` | change your password; users and roles; tax rates and drug schedules with their sources and a verified flag |

The menu shows only what the signed-in user's permissions allow; the server decides anyway.

## Run

The whole demo (database, demo company, API, this front end) starts with one command from the repository root:

```powershell
powershell -File tODakku.ps1
```

Alone: `npm install`, `npm run build`, then `node parimARRam.mjs 3000 8100`, which serves `out/` and passes `/api` on to
the eTamil API on port 8100. `npm test` runs the end-to-end checks through the web server against a running demo (it writes to the demo database; reload with `tODakku.ps1 -Reset`). A real installation is set up as `urY/DEPLOY.md` describes. The sale total shown before billing is an estimate from MRP; the server's figure is on the
invoice.
