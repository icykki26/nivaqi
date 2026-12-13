-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0001 — platform: tenants, companies, users, roles, audit, sequences, settings, outbox.
-- Forward-only. NOT YET EXECUTED against PostgreSQL (none on the machine this was written on).
-- Money is BIGINT paise (decision 0015). Keys: BIGINT identity + a uid UUID (open question Q17).
-- Every business table carries tenant_id, company_id and the four audit columns; the application
-- writes them through the kernel (atiqqaLam), never a module.

CREATE TABLE tenant (
    tenant_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid         UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    name        TEXT NOT NULL,
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE company (
    company_id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid               UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    tenant_id         BIGINT NOT NULL REFERENCES tenant(tenant_id),
    name              TEXT NOT NULL,
    gstin             TEXT,
    pan               TEXT,
    state_code        TEXT NOT NULL,            -- GST place of supply
    drug_licence_no   TEXT,
    drug_licence_to   DATE,
    fiscal_start_month SMALLINT NOT NULL DEFAULT 4 CHECK (fiscal_start_month BETWEEN 1 AND 12),
    min_days_receipt  INTEGER NOT NULL DEFAULT 90 CHECK (min_days_receipt >= 0),  -- Q5, a default not a rule
    min_days_sale     INTEGER NOT NULL DEFAULT 30 CHECK (min_days_sale >= 0),     -- Q5
    prescription_valid_days INTEGER NOT NULL DEFAULT 180 CHECK (prescription_valid_days >= 0), -- Q4
    active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    modified_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app_user (
    user_id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uid            UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    tenant_id      BIGINT NOT NULL REFERENCES tenant(tenant_id),
    company_id     BIGINT NOT NULL REFERENCES company(company_id),
    login          TEXT NOT NULL,
    display_name   TEXT NOT NULL,
    password_hash  TEXT NOT NULL,               -- bcrypt, never returned by any route
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until   TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, login)
);

CREATE TABLE role (
    role_id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   BIGINT NOT NULL REFERENCES tenant(tenant_id),
    name        TEXT NOT NULL,
    UNIQUE (tenant_id, name)
);

CREATE TABLE role_permission (
    role_id     BIGINT NOT NULL REFERENCES role(role_id) ON DELETE CASCADE,
    permission  TEXT NOT NULL,                  -- "sales.create", or "*"
    PRIMARY KEY (role_id, permission)
);

CREATE TABLE user_role (
    user_id BIGINT NOT NULL REFERENCES app_user(user_id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES role(role_id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- Append-only audit trail: no UPDATE or DELETE is ever issued; a trigger in 0002 enforces it.
CREATE TABLE audit_log (
    audit_id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   BIGINT NOT NULL,
    company_id  BIGINT,
    user_id     BIGINT,
    action      TEXT NOT NULL,
    entity      TEXT NOT NULL,
    entity_id   BIGINT,
    before_json JSONB,
    after_json  JSONB,
    at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_entity ON audit_log (tenant_id, entity, entity_id);

-- Document numbering. next_value is incremented under row lock (SELECT ... FOR UPDATE) so it is gapless.
CREATE TABLE doc_sequence (
    tenant_id    BIGINT NOT NULL,
    company_id   BIGINT NOT NULL,
    doc_type     TEXT NOT NULL,
    fiscal_year  TEXT NOT NULL,                 -- "2026-27"
    prefix       TEXT NOT NULL,
    next_value   BIGINT NOT NULL DEFAULT 1 CHECK (next_value >= 1),
    PRIMARY KEY (tenant_id, company_id, doc_type, fiscal_year)
);

CREATE TABLE setting (
    tenant_id  BIGINT NOT NULL,
    company_id BIGINT,
    key        TEXT NOT NULL,
    value      TEXT NOT NULL
);
-- company_id is nullable (a tenant-wide setting), so uniqueness is an expression index, not a primary key.
CREATE UNIQUE INDEX setting_unique ON setting (tenant_id, key, COALESCE(company_id, 0));

-- The only way anything leaves nivaqi: written in the same transaction as the change.
CREATE TABLE outbox (
    outbox_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   BIGINT NOT NULL,
    topic       TEXT NOT NULL,
    payload     JSONB NOT NULL,
    fingerprint TEXT NOT NULL,
    attempts    INTEGER NOT NULL DEFAULT 0,
    parked      BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, fingerprint)             -- an idempotency key cannot queue twice
);

CREATE TABLE attachment (
    attachment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id     BIGINT NOT NULL,
    company_id    BIGINT NOT NULL,
    entity        TEXT NOT NULL,
    entity_id     BIGINT NOT NULL,
    content_hash  TEXT NOT NULL,
    file_name     TEXT NOT NULL,
    size_bytes    BIGINT NOT NULL CHECK (size_bytes >= 0),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
