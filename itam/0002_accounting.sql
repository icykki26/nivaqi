-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0002 — accounting: chart of accounts, periods, immutable journal, tax rates (EMPTY), payments.
-- NOT YET EXECUTED against PostgreSQL.

CREATE TABLE account (
    account_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   BIGINT NOT NULL,
    company_id  BIGINT NOT NULL REFERENCES company(company_id),
    code        TEXT NOT NULL,
    name        TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('asset','liability','equity','revenue','expense')),
    parent_id   BIGINT REFERENCES account(account_id),
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (tenant_id, company_id, code)
);

CREATE TABLE period (
    period_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   BIGINT NOT NULL,
    company_id  BIGINT NOT NULL REFERENCES company(company_id),
    starts_on   DATE NOT NULL,
    ends_on     DATE NOT NULL,
    closed      BOOLEAN NOT NULL DEFAULT FALSE,
    CHECK (ends_on >= starts_on),
    UNIQUE (tenant_id, company_id, starts_on)
);

CREATE TABLE journal (
    journal_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL REFERENCES company(company_id),
    doc_no       TEXT NOT NULL,
    posted_on    DATE NOT NULL,
    narration    TEXT NOT NULL,
    source_type  TEXT,                          -- 'sales_invoice', 'vendor_bill', ...
    source_id    BIGINT,
    reverses_id  BIGINT REFERENCES journal(journal_id),
    reversal_reason TEXT,
    created_by   BIGINT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, company_id, doc_no),
    CHECK (reverses_id IS NULL OR reversal_reason IS NOT NULL)
);

CREATE TABLE journal_line (
    line_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    journal_id  BIGINT NOT NULL REFERENCES journal(journal_id),
    tenant_id   BIGINT NOT NULL,
    company_id  BIGINT NOT NULL,
    account_id  BIGINT NOT NULL REFERENCES account(account_id),
    debit       BIGINT NOT NULL DEFAULT 0 CHECK (debit >= 0),
    credit      BIGINT NOT NULL DEFAULT 0 CHECK (credit >= 0),
    CHECK ((debit = 0) <> (credit = 0))         -- a line is a debit or a credit, never both, never neither
);
CREATE INDEX journal_line_account ON journal_line (tenant_id, company_id, account_id);

-- The ledger is immutable. A correction is a reversing journal. Enforced here AND by a test.
CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'table % is append-only: % is not allowed', TG_TABLE_NAME, TG_OP;
END $$;

CREATE TRIGGER journal_immutable      BEFORE UPDATE OR DELETE ON journal      FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER journal_line_immutable BEFORE UPDATE OR DELETE ON journal_line FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER audit_log_immutable    BEFORE UPDATE OR DELETE ON audit_log    FOR EACH ROW EXECUTE FUNCTION forbid_change();

-- A journal must balance at COMMIT. Deferred so lines can be inserted one by one inside a transaction.
CREATE FUNCTION journal_must_balance() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE d BIGINT; c BIGINT;
BEGIN
    SELECT COALESCE(SUM(debit),0), COALESCE(SUM(credit),0) INTO d, c FROM journal_line WHERE journal_id = NEW.journal_id;
    IF d <> c THEN
        RAISE EXCEPTION 'journal % does not balance: debit % credit %', NEW.journal_id, d, c;
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER journal_balanced AFTER INSERT ON journal_line
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION journal_must_balance();

-- Posting into a closed period is refused.
CREATE FUNCTION journal_period_open() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM period p WHERE p.tenant_id = NEW.tenant_id AND p.company_id = NEW.company_id
               AND NEW.posted_on BETWEEN p.starts_on AND p.ends_on AND p.closed) THEN
        RAISE EXCEPTION 'the period containing % is closed', NEW.posted_on;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER journal_period BEFORE INSERT ON journal FOR EACH ROW EXECUTE FUNCTION journal_period_open();

-- Effective-dated tax rates. SHIPPED EMPTY: no rate is a fact written by the developer (Q6).
-- A lookup that finds no row is an error, not zero.
CREATE TABLE tax_rate (
    tax_rate_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   BIGINT NOT NULL,
    hsn         TEXT NOT NULL,
    rate_text   TEXT NOT NULL,                  -- exact decimal as text, e.g. '5' (never summed in SQL)
    effective_from DATE NOT NULL,
    effective_to   DATE,
    verified    BOOLEAN NOT NULL DEFAULT FALSE,
    source      TEXT,
    UNIQUE (tenant_id, hsn, effective_from)
);

CREATE TABLE payment (
    payment_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   BIGINT NOT NULL,
    company_id  BIGINT NOT NULL REFERENCES company(company_id),
    doc_no      TEXT NOT NULL,
    paid_on     DATE NOT NULL,
    direction   TEXT NOT NULL CHECK (direction IN ('in','out')),
    method      TEXT NOT NULL CHECK (method IN ('cash','upi','card','bank')),
    amount      BIGINT NOT NULL CHECK (amount > 0),
    partner_id  BIGINT,
    journal_id  BIGINT REFERENCES journal(journal_id),
    UNIQUE (tenant_id, company_id, doc_no)
);
