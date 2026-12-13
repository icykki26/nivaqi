-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0005 — purchase receipts keep their figures; sales and purchase returns become documents with lines.
-- The ADD COLUMN ... NOT NULL below fails loudly if rows already exist: no default is invented for a figure.

-- A receipt line keeps what the vendor charged, so a later return can be priced from stored figures, not recomputed.
ALTER TABLE goods_receipt_line
    ADD COLUMN base BIGINT NOT NULL CHECK (base >= 0),          -- quantity x rate, tax-exclusive, paise
    ADD COLUMN tax BIGINT NOT NULL CHECK (tax >= 0),
    ADD COLUMN tax_rate_text TEXT NOT NULL;
-- One line per batch on a receipt: a return names a batch, so it must find exactly one line.
CREATE UNIQUE INDEX goods_receipt_line_batch ON goods_receipt_line (receipt_id, batch_id);

ALTER TABLE sales_return
    ADD COLUMN refund BIGINT NOT NULL CHECK (refund >= 0),       -- whole rupees, as a sale is
    ADD COLUMN round_off BIGINT NOT NULL,
    ADD COLUMN idempotency_key TEXT,
    ADD CONSTRAINT sales_return_key UNIQUE (tenant_id, company_id, idempotency_key);
CREATE TABLE sales_return_line (
    line_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    return_id BIGINT NOT NULL REFERENCES sales_return(return_id),
    batch_id BIGINT NOT NULL REFERENCES batch(batch_id),
    product_id BIGINT NOT NULL REFERENCES product(product_id),
    quantity BIGINT NOT NULL CHECK (quantity > 0),
    payable BIGINT NOT NULL CHECK (payable >= 0), base BIGINT NOT NULL CHECK (base >= 0),
    tax BIGINT NOT NULL CHECK (tax >= 0), cost BIGINT NOT NULL CHECK (cost >= 0),
    UNIQUE (return_id, batch_id)
);

ALTER TABLE purchase_return
    ADD COLUMN base BIGINT NOT NULL CHECK (base >= 0),
    ADD COLUMN tax_central BIGINT NOT NULL DEFAULT 0, ADD COLUMN tax_state BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN tax_integrated BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN total BIGINT NOT NULL CHECK (total >= 0),
    ADD COLUMN idempotency_key TEXT,
    ADD CONSTRAINT purchase_return_key UNIQUE (tenant_id, company_id, idempotency_key);
CREATE TABLE purchase_return_line (
    line_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    return_id BIGINT NOT NULL REFERENCES purchase_return(return_id),
    batch_id BIGINT NOT NULL REFERENCES batch(batch_id),
    product_id BIGINT NOT NULL REFERENCES product(product_id),
    quantity BIGINT NOT NULL CHECK (quantity > 0),
    base BIGINT NOT NULL CHECK (base >= 0), tax BIGINT NOT NULL CHECK (tax >= 0),
    UNIQUE (return_id, batch_id)
);
