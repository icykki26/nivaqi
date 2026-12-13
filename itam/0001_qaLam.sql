-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0001 — platform: tenants, companies, users, roles, audit, sequences, settings, outbox.
-- Forward-only. NOT YET EXECUTED against PostgreSQL (none on the machine this was written on).
-- Money is BIGINT paise (decision 0015). Keys: BIGINT identity + a uid UUID (open question Q17).
-- Every business table carries tenant_id, company_id and the four audit columns; the application
-- writes them through the kernel (atiqqaLam), never a module.

CREATE TABLE "kuqqakY" (
    "kuqqakY_kuRi"   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi"         UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "peyar"        TEXT NOT NULL,
    "iyakkam"      BOOLEAN NOT NULL DEFAULT TRUE,
    "uruvAkkiya_nEram"  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "niRuvaZam" (
    "niRuvaZam_kuRi"        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi"               UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "kuqqakY_kuRi"         BIGINT NOT NULL REFERENCES "kuqqakY"("kuqqakY_kuRi"),
    "peyar"              TEXT NOT NULL,
    "jiestiYeZ"             TEXT,
    "pAZ"               TEXT,
    "mAnilam_kuRiccol"        TEXT NOT NULL,            -- GST place of supply
    "marunqu_urima_eN"   TEXT,
    "marunqu_urima_varY"   DATE,
    "niqi_qotakkam_mAqam" SMALLINT NOT NULL DEFAULT 4 CHECK ("niqi_qotakkam_mAqam" BETWEEN 1 AND 12),
    "peRukYk_kuRYnqapatca_nAtkaL"  INTEGER NOT NULL DEFAULT 90 CHECK ("peRukYk_kuRYnqapatca_nAtkaL" >= 0),  -- Q5, a default not a rule
    "viRpaZYk_kuRYnqapatca_nAtkaL"     INTEGER NOT NULL DEFAULT 30 CHECK ("viRpaZYk_kuRYnqapatca_nAtkaL" >= 0),     -- Q5
    "marunquccIttu_cellupati_nAtkaL" INTEGER NOT NULL DEFAULT 180 CHECK ("marunquccIttu_cellupati_nAtkaL" >= 0), -- Q4
    "iyakkam"            BOOLEAN NOT NULL DEFAULT TRUE,
    "uruvAkkiya_nEram"        TIMESTAMPTZ NOT NULL DEFAULT now(),
    "mARRiya_nEram"       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "payaZpAttup_payaZar" (
    "payaZar_kuRi"        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi"            UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "kuqqakY_kuRi"      BIGINT NOT NULL REFERENCES "kuqqakY"("kuqqakY_kuRi"),
    "niRuvaZam_kuRi"     BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "uLnuzYvu"          TEXT NOT NULL,
    "kAtci_peyar"   TEXT NOT NULL,
    "katavuccol_curukkam"  TEXT NOT NULL,               -- bcrypt, never returned by any route
    "iyakkam"         BOOLEAN NOT NULL DEFAULT TRUE,
    "qOlvi_muyaRcikaL" INTEGER NOT NULL DEFAULT 0,
    "pUttiya_until"   TIMESTAMPTZ,
    "uruvAkkiya_nEram"     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE ("kuqqakY_kuRi", "uLnuzYvu")
);

CREATE TABLE "pAqqiram" (
    "pAqqiram_kuRi"     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"   BIGINT NOT NULL REFERENCES "kuqqakY"("kuqqakY_kuRi"),
    "peyar"        TEXT NOT NULL,
    UNIQUE ("kuqqakY_kuRi", "peyar")
);

CREATE TABLE "pAqqiram_urimY" (
    "pAqqiram_kuRi"     BIGINT NOT NULL REFERENCES "pAqqiram"("pAqqiram_kuRi") ON DELETE CASCADE,
    "urimY"  TEXT NOT NULL,                  -- "sales.create", or "*"
    PRIMARY KEY ("pAqqiram_kuRi", "urimY")
);

CREATE TABLE "payaZar_pAqqiram" (
    "payaZar_kuRi" BIGINT NOT NULL REFERENCES "payaZpAttup_payaZar"("payaZar_kuRi") ON DELETE CASCADE,
    "pAqqiram_kuRi" BIGINT NOT NULL REFERENCES "pAqqiram"("pAqqiram_kuRi") ON DELETE CASCADE,
    PRIMARY KEY ("payaZar_kuRi", "pAqqiram_kuRi")
);

-- Append-only audit trail: no UPDATE or DELETE is ever issued; a trigger in 0002 enforces it.
CREATE TABLE "qaNikkY_varalARu" (
    "qaNikkY_kuRi"    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"   BIGINT NOT NULL,
    "niRuvaZam_kuRi"  BIGINT,
    "payaZar_kuRi"     BIGINT,
    "ceyaRpAtu"      TEXT NOT NULL,
    "poruNmY"      TEXT NOT NULL,
    "poruNmY_kuRi"   BIGINT,
    "muZ_jEcAZ" JSONB,
    "piZ_jEcAZ"  JSONB,
    "nEram"          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX "qaNikkY_varalARu_poruNmY" ON "qaNikkY_varalARu" ("kuqqakY_kuRi", "poruNmY", "poruNmY_kuRi");

-- Document numbering. next_value is incremented under row lock (SELECT ... FOR UPDATE) so it is gapless.
CREATE TABLE "AvaNaq_qotar" (
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL,
    "AvaNam_vakYmY"     TEXT NOT NULL,
    "niqi_ANtu"  TEXT NOT NULL,                 -- "2026-27"
    "muZZottu"       TEXT NOT NULL,
    "atuqqa_peRumaqi"   BIGINT NOT NULL DEFAULT 1 CHECK ("atuqqa_peRumaqi" >= 1),
    PRIMARY KEY ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNam_vakYmY", "niqi_ANtu")
);

CREATE TABLE "amYvu" (
    "kuqqakY_kuRi"  BIGINT NOT NULL,
    "niRuvaZam_kuRi" BIGINT,
    "qiRavu"        TEXT NOT NULL,
    "peRumaqi"      TEXT NOT NULL
);
-- company_id is nullable (a tenant-wide setting), so uniqueness is an expression index, not a primary key.
CREATE UNIQUE INDEX "amYvu_qaZiqquva" ON "amYvu" ("kuqqakY_kuRi", "qiRavu", COALESCE("niRuvaZam_kuRi", 0));

-- The only way anything leaves nivaqi: written in the same transaction as the change.
CREATE TABLE "veLiccel" (
    "veLiccel_kuRi"   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"   BIGINT NOT NULL,
    "qalYppu"       TEXT NOT NULL,
    "cumY"     JSONB NOT NULL,
    "kYrEkY" TEXT NOT NULL,
    "muyaRcikaL"    INTEGER NOT NULL DEFAULT 0,
    "niRuqqiya"      BOOLEAN NOT NULL DEFAULT FALSE,
    "aZuppiya_nEram"     TIMESTAMPTZ,
    "uruvAkkiya_nEram"  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE ("kuqqakY_kuRi", "kYrEkY")             -- an idempotency key cannot queue twice
);

CREATE TABLE "iNYppu" (
    "iNYppu_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"     BIGINT NOT NULL,
    "niRuvaZam_kuRi"    BIGINT NOT NULL,
    "poruNmY"        TEXT NOT NULL,
    "poruNmY_kuRi"     BIGINT NOT NULL,
    "uLLatakkam_curukkam"  TEXT NOT NULL,
    "kOppu_peyar"     TEXT NOT NULL,
    "parumaZ_pYttukaL"    BIGINT NOT NULL CHECK ("parumaZ_pYttukaL" >= 0),
    "uruvAkkiya_nEram"    TIMESTAMPTZ NOT NULL DEFAULT now()
);

