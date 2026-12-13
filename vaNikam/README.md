# vaNikam — sales and purchase routes

[தமிழ்](README.ta.md)

Routes for the counter sale: `POST /api/v1/sales/invoices` and `/healthz`. `vaNikam_cEvY.qmz` holds only the route blocks. The work is in `vaNikam_viRpanY.qmz` (a test cannot import route blocks under `--vm`): it validates the request, applies every rule through `nUlakam` (FEFO with a row lock, the scheduled-drug decision, pricing and tax, weighted-average cost), and only then writes, in one transaction, the invoice, its lines, the stock moves, the register entries, the prescription, the journal, the tender and the audit row. A refusal writes nothing and gives its document number back. A repeated `idempotency_key` returns the first answer instead of selling twice. Prices, tax rates and account codes come from the database (`tax_rate`, `setting` keys `account.*`), never from the request. Response fields are ASCII (decision 0016). Tested by `karuvi/viRpanY_pg_cOqaZY.qmz` against PostgreSQL and by real HTTP requests.
