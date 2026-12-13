# itam — migrations

[தமிழ்](README.ta.md)

Forward-only numbered PostgreSQL migrations: platform, accounting (immutable journal, balance and closed-period triggers), partners and inventory (batch, expiry, FEFO index, stock moves, derived quants), trade and pharmacy documents, and 0005 (a receipt line keeps its figures; sales and purchase returns become documents with lines and idempotency keys). Money is BIGINT paise (0015), quantities BIGINT reference units (0020). `tax_rate` and `drug_schedule` ship empty. Executed on PostgreSQL 16.16; `itam/tests/0001_kattuppAtukaL.sql` holds 39 checks.
