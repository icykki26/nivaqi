-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0004 — purchase, sales and pharmacy documents. Totals are computed by nUlakam (vaNikam) and STORED;
-- no SQL expression recomputes a tax or a total. NOT YET EXECUTED against PostgreSQL.

CREATE TABLE purchase_order (
    po_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    doc_no TEXT NOT NULL, ordered_on DATE NOT NULL,
    vendor_id BIGINT NOT NULL REFERENCES partner(partner_id),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','confirmed','received','cancelled')),
    UNIQUE (tenant_id, company_id, doc_no)
);
CREATE TABLE purchase_order_line (
    line_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    po_id BIGINT NOT NULL REFERENCES purchase_order(po_id),
    product_id BIGINT NOT NULL REFERENCES product(product_id),
    quantity BIGINT NOT NULL CHECK (quantity > 0), rate BIGINT NOT NULL CHECK (rate >= 0)
);

CREATE TABLE goods_receipt (
    receipt_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    doc_no TEXT NOT NULL, received_on DATE NOT NULL,
    vendor_id BIGINT NOT NULL REFERENCES partner(partner_id),
    po_id BIGINT REFERENCES purchase_order(po_id),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','confirmed','cancelled')),
    UNIQUE (tenant_id, company_id, doc_no)
);
CREATE TABLE goods_receipt_line (
    line_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    receipt_id BIGINT NOT NULL REFERENCES goods_receipt(receipt_id),
    batch_id BIGINT NOT NULL REFERENCES batch(batch_id),
    quantity BIGINT NOT NULL CHECK (quantity > 0),
    free_quantity BIGINT NOT NULL DEFAULT 0 CHECK (free_quantity >= 0),
    rate BIGINT NOT NULL CHECK (rate >= 0)
);

CREATE TABLE vendor_bill (
    bill_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    doc_no TEXT NOT NULL, vendor_ref TEXT NOT NULL, billed_on DATE NOT NULL,
    vendor_id BIGINT NOT NULL REFERENCES partner(partner_id),
    receipt_id BIGINT REFERENCES goods_receipt(receipt_id),
    base BIGINT NOT NULL, tax_central BIGINT NOT NULL DEFAULT 0, tax_state BIGINT NOT NULL DEFAULT 0,
    tax_integrated BIGINT NOT NULL DEFAULT 0, total BIGINT NOT NULL,
    journal_id BIGINT REFERENCES journal(journal_id),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','posted','paid','cancelled')),
    UNIQUE (tenant_id, company_id, doc_no),
    UNIQUE (tenant_id, company_id, vendor_id, vendor_ref)   -- a vendor's invoice number cannot be entered twice
);

CREATE TABLE prescription (
    prescription_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    doctor_name TEXT NOT NULL, doctor_reg_no TEXT NOT NULL,
    patient_name TEXT NOT NULL, patient_address TEXT,
    issued_on DATE NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE prescription_item (
    prescription_id BIGINT NOT NULL REFERENCES prescription(prescription_id),
    product_id BIGINT NOT NULL REFERENCES product(product_id),
    PRIMARY KEY (prescription_id, product_id)
);

CREATE TABLE sales_invoice (
    invoice_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    doc_no TEXT NOT NULL, invoiced_on DATE NOT NULL,
    customer_id BIGINT REFERENCES partner(partner_id),   -- NULL = walk-in counter sale
    prescription_id BIGINT REFERENCES prescription(prescription_id),
    inside_state BOOLEAN NOT NULL,
    lines_total BIGINT NOT NULL, base BIGINT NOT NULL,
    tax_central BIGINT NOT NULL DEFAULT 0, tax_state BIGINT NOT NULL DEFAULT 0, tax_integrated BIGINT NOT NULL DEFAULT 0,
    round_off BIGINT NOT NULL DEFAULT 0, payable BIGINT NOT NULL, cost BIGINT NOT NULL DEFAULT 0,
    journal_id BIGINT REFERENCES journal(journal_id),
    idempotency_key TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','confirmed','cancelled')),
    UNIQUE (tenant_id, company_id, doc_no),
    UNIQUE (tenant_id, company_id, idempotency_key)      -- a retried request cannot sell twice
);
CREATE TABLE sales_invoice_line (
    line_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_id BIGINT NOT NULL REFERENCES sales_invoice(invoice_id),
    batch_id BIGINT NOT NULL REFERENCES batch(batch_id),
    product_id BIGINT NOT NULL REFERENCES product(product_id),
    quantity BIGINT NOT NULL CHECK (quantity > 0),
    mrp BIGINT NOT NULL, discount_pct_text TEXT NOT NULL DEFAULT '0', tax_rate_text TEXT NOT NULL,
    payable BIGINT NOT NULL, base BIGINT NOT NULL, tax BIGINT NOT NULL, cost BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE sales_tender (
    tender_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_id BIGINT NOT NULL REFERENCES sales_invoice(invoice_id),
    method TEXT NOT NULL CHECK (method IN ('cash','upi','card')),
    amount BIGINT NOT NULL CHECK (amount > 0)
);

CREATE TABLE sales_return (
    return_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    doc_no TEXT NOT NULL, returned_on DATE NOT NULL,
    invoice_id BIGINT NOT NULL REFERENCES sales_invoice(invoice_id),
    reason TEXT NOT NULL, journal_id BIGINT REFERENCES journal(journal_id),
    UNIQUE (tenant_id, company_id, doc_no)
);

CREATE TABLE purchase_return (
    return_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    doc_no TEXT NOT NULL, returned_on DATE NOT NULL,
    bill_id BIGINT NOT NULL REFERENCES vendor_bill(bill_id),
    reason TEXT NOT NULL, journal_id BIGINT REFERENCES journal(journal_id),
    UNIQUE (tenant_id, company_id, doc_no)
);

-- Drug schedules: SHIPPED EMPTY. Rows are the owner's to supply (Q2) and carry a 'verified' flag.
CREATE TABLE drug_schedule (
    code TEXT NOT NULL, tenant_id BIGINT NOT NULL,
    requires_prescription BOOLEAN NOT NULL, register_required BOOLEAN NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE, source TEXT,
    effective_from DATE NOT NULL,
    PRIMARY KEY (tenant_id, code, effective_from)
);
CREATE TABLE drug (
    product_id BIGINT PRIMARY KEY REFERENCES product(product_id),
    generic_name TEXT, composition TEXT NOT NULL, strength TEXT NOT NULL, dosage_form TEXT NOT NULL,
    schedule_code TEXT            -- NULL = unscheduled; any other code MUST exist in drug_schedule
);
CREATE INDEX drug_composition ON drug (composition, strength, dosage_form);   -- substitutes

CREATE TABLE schedule_register_entry (
    entry_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL, company_id BIGINT NOT NULL REFERENCES company(company_id),
    invoice_id BIGINT NOT NULL REFERENCES sales_invoice(invoice_id),
    prescription_id BIGINT NOT NULL REFERENCES prescription(prescription_id),
    product_id BIGINT NOT NULL REFERENCES product(product_id),
    batch_id BIGINT NOT NULL REFERENCES batch(batch_id),
    quantity BIGINT NOT NULL CHECK (quantity > 0), entered_on DATE NOT NULL
);
CREATE TRIGGER register_immutable BEFORE UPDATE OR DELETE ON schedule_register_entry FOR EACH ROW EXECUTE FUNCTION forbid_change();
