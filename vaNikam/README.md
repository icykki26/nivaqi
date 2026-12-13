# vaNikam — sales and purchase routes

[தமிழ்](README.ta.md)

Routes for the counter sale: `POST /api/v1/sales/invoices` and `/healthz`. The handler reads the request, authorises, loads records, calls `nUlakam` (FEFO, the scheduled-drug decision, pricing and tax) and shapes the reply. It stops before the row writers (invoice, lines, stock moves, journal): those are the next increment. Prices and tax rates come from the database, never from the request. Response fields are ASCII (decision 0016).
