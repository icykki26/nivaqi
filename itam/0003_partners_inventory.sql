-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0003 — partners and inventory. Quantities are BIGINT counts of the REFERENCE unit (decision 0020).
-- NOT YET EXECUTED against PostgreSQL.

CREATE TABLE partner (
    partner_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL REFERENCES company(company_id),
    name         TEXT NOT NULL,
    kind         TEXT NOT NULL CHECK (kind IN ('customer','vendor','both')),
    gstin        TEXT,
    pan          TEXT,
    phone        TEXT,
    state_code   TEXT,
    address      TEXT,
    drug_licence_no TEXT,
    drug_licence_to DATE,
    credit_limit BIGINT NOT NULL DEFAULT 0 CHECK (credit_limit >= 0),   -- 0 means no credit (not unlimited)
    archived     BOOLEAN NOT NULL DEFAULT FALSE,
    archive_reason TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    modified_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (NOT archived OR archive_reason IS NOT NULL)
);
CREATE INDEX partner_gstin ON partner (tenant_id, company_id, gstin) WHERE gstin IS NOT NULL;

CREATE TABLE unit_category (
    category_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id    BIGINT NOT NULL,
    name         TEXT NOT NULL,                 -- 'tablet', 'volume', 'weight'
    reference_unit TEXT NOT NULL,               -- 'tablet', 'ml', 'g'
    UNIQUE (tenant_id, name)
);

CREATE TABLE uom_conversion (
    conversion_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id    BIGINT NOT NULL,
    category_id  BIGINT NOT NULL REFERENCES unit_category(category_id),
    unit_name    TEXT NOT NULL,                 -- 'strip', 'box'
    factor       BIGINT NOT NULL CHECK (factor >= 1),
    effective_from DATE NOT NULL,
    UNIQUE (tenant_id, category_id, unit_name, effective_from)
);

CREATE TABLE product (
    product_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL REFERENCES company(company_id),
    sku          TEXT NOT NULL,
    barcode      TEXT,
    name         TEXT NOT NULL,
    category_id  BIGINT NOT NULL REFERENCES unit_category(category_id),
    hsn          TEXT,                          -- rate comes from tax_rate by HSN and date, never stored here
    allow_loose  BOOLEAN NOT NULL DEFAULT TRUE, -- Q11
    reorder_level BIGINT NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    archived     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, company_id, sku)
);
CREATE UNIQUE INDEX product_barcode ON product (tenant_id, company_id, barcode) WHERE barcode IS NOT NULL;

CREATE TABLE warehouse (
    warehouse_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL REFERENCES company(company_id),
    name         TEXT NOT NULL,
    UNIQUE (tenant_id, company_id, name)
);

CREATE TABLE batch (
    batch_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL REFERENCES company(company_id),
    product_id   BIGINT NOT NULL REFERENCES product(product_id),
    lot_no       TEXT NOT NULL,
    expiry_on    DATE NOT NULL,
    mrp          BIGINT NOT NULL CHECK (mrp >= 0),            -- paise per reference unit
    purchase_rate BIGINT NOT NULL CHECK (purchase_rate >= 0), -- paise per reference unit
    received_on  DATE NOT NULL,
    CHECK (expiry_on > received_on),
    UNIQUE (tenant_id, company_id, product_id, lot_no, expiry_on)
);
-- The FEFO index: the first batch to expire with stock is found by this order.
CREATE INDEX batch_fefo ON batch (company_id, product_id, expiry_on, lot_no);

CREATE TABLE stock_move (
    move_id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL REFERENCES company(company_id),
    warehouse_id BIGINT NOT NULL REFERENCES warehouse(warehouse_id),
    batch_id     BIGINT NOT NULL REFERENCES batch(batch_id),
    product_id   BIGINT NOT NULL REFERENCES product(product_id),
    kind         TEXT NOT NULL CHECK (kind IN ('receipt','sale','sale_return','purchase_return','write_off','adjustment')),
    quantity     BIGINT NOT NULL CHECK (quantity <> 0),       -- signed, reference units
    value        BIGINT NOT NULL,                             -- signed paise at weighted-average cost
    reason       TEXT,
    source_type  TEXT,
    source_id    BIGINT,
    moved_on     DATE NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (kind NOT IN ('write_off','adjustment') OR reason IS NOT NULL)
);
CREATE INDEX stock_move_batch ON stock_move (tenant_id, company_id, batch_id);
CREATE TRIGGER stock_move_immutable BEFORE UPDATE OR DELETE ON stock_move FOR EACH ROW EXECUTE FUNCTION forbid_change();

-- On hand = SUM(stock_move.quantity). The quant view is derived so it can never disagree with the moves.
CREATE VIEW stock_quant AS
SELECT tenant_id, company_id, warehouse_id, batch_id, product_id,
       SUM(quantity)::bigint AS on_hand, SUM(value)::bigint AS value   -- cast: SUM(bigint) is numeric, which eTamil's driver cannot read
FROM stock_move
GROUP BY tenant_id, company_id, warehouse_id, batch_id, product_id;

CREATE TABLE stock_count (
    count_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL REFERENCES company(company_id),
    batch_id     BIGINT NOT NULL REFERENCES batch(batch_id),
    counted      BIGINT NOT NULL CHECK (counted >= 0),
    counted_on   DATE NOT NULL,
    adjustment_move_id BIGINT REFERENCES stock_move(move_id)
);
