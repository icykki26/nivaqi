-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0002 — accounting: chart of accounts, periods, immutable journal, tax rates (EMPTY), payments.
-- NOT YET EXECUTED against PostgreSQL.

CREATE TABLE "kaNakku" (
    "kaNakku_kuRi"  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"   BIGINT NOT NULL,
    "niRuvaZam_kuRi"  BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "kuRiccol"        TEXT NOT NULL,
    "peyar"        TEXT NOT NULL,
    "iZam"        TEXT NOT NULL CHECK ("iZam" IN ('asset','liability','equity','revenue','expense')),
    "qAy_kuRi"   BIGINT REFERENCES "kaNakku"("kaNakku_kuRi"),
    "iyakkam"      BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "kuRiccol")
);

CREATE TABLE "kAlam" (
    "kAlam_kuRi"   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"   BIGINT NOT NULL,
    "niRuvaZam_kuRi"  BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "qotawkum_nAL"   DATE NOT NULL,
    "mutivu_nAL"     DATE NOT NULL,
    "mUtiya"      BOOLEAN NOT NULL DEFAULT FALSE,
    CHECK ("mutivu_nAL" >= "qotawkum_nAL"),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "qotawkum_nAL")
);

CREATE TABLE "nAtkuRippu" (
    "nAtkuRippu_kuRi"   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi"          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN"       TEXT NOT NULL,
    "paqivAZa_nAL"    DATE NOT NULL,
    "vivaram"    TEXT NOT NULL,
    "mUlam_vakYmY"  TEXT,                          -- 'sales_invoice', 'vendor_bill', ...
    "mUlam_kuRi"    BIGINT,
    "eqirppaqivAkum_kuRi"  BIGINT REFERENCES "nAtkuRippu"("nAtkuRippu_kuRi"),
    "eqirppaqivu_kAraNam" TEXT,
    "uruvAkkiyavar"   BIGINT,
    "uruvAkkiya_nEram"   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN"),
    CHECK ("eqirppaqivAkum_kuRi" IS NULL OR "eqirppaqivu_kAraNam" IS NOT NULL)
);

CREATE TABLE "nAtkuRippu_varicY" (
    "varicY_kuRi"     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "nAtkuRippu_kuRi"  BIGINT NOT NULL REFERENCES "nAtkuRippu"("nAtkuRippu_kuRi"),
    "kuqqakY_kuRi"   BIGINT NOT NULL,
    "niRuvaZam_kuRi"  BIGINT NOT NULL,
    "kaNakku_kuRi"  BIGINT NOT NULL REFERENCES "kaNakku"("kaNakku_kuRi"),
    "paRRu"       BIGINT NOT NULL DEFAULT 0 CHECK ("paRRu" >= 0),
    "varavu"      BIGINT NOT NULL DEFAULT 0 CHECK ("varavu" >= 0),
    CHECK (("paRRu" = 0) <> ("varavu" = 0))         -- a line is a debit or a credit, never both, never neither
);
CREATE INDEX "nAtkuRippu_varicY_kaNakku" ON "nAtkuRippu_varicY" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "kaNakku_kuRi");

-- The ledger is immutable. A correction is a reversing journal. Enforced here AND by a test.
CREATE FUNCTION "qatY_mARRam"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'table % is append-only: % is not allowed', TG_TABLE_NAME, TG_OP;
END $$;

CREATE TRIGGER "nAtkuRippu_mARAqaqu"      BEFORE UPDATE OR DELETE ON "nAtkuRippu"      FOR EACH ROW EXECUTE FUNCTION "qatY_mARRam"();
CREATE TRIGGER "nAtkuRippu_varicY_mARAqaqu" BEFORE UPDATE OR DELETE ON "nAtkuRippu_varicY" FOR EACH ROW EXECUTE FUNCTION "qatY_mARRam"();
CREATE TRIGGER "qaNikkY_varalARu_mARAqaqu"    BEFORE UPDATE OR DELETE ON "qaNikkY_varalARu"    FOR EACH ROW EXECUTE FUNCTION "qatY_mARRam"();

-- A journal must balance at COMMIT. Deferred so lines can be inserted one by one inside a transaction.
CREATE FUNCTION "nAtkuRippu_vENtum_iruppu"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE d BIGINT; c BIGINT;
BEGIN
    SELECT COALESCE(SUM("paRRu"),0), COALESCE(SUM("varavu"),0) INTO d, c FROM "nAtkuRippu_varicY" WHERE "nAtkuRippu_kuRi" = NEW."nAtkuRippu_kuRi";
    IF d <> c THEN
        RAISE EXCEPTION 'journal % does not balance: debit % credit %', NEW."nAtkuRippu_kuRi", d, c;
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER "nAtkuRippu_camanilY" AFTER INSERT ON "nAtkuRippu_varicY"
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "nAtkuRippu_vENtum_iruppu"();

-- Posting into a closed period is refused.
CREATE FUNCTION "nAtkuRippu_kAlam_qiRanqa"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM "kAlam" p WHERE p."kuqqakY_kuRi" = NEW."kuqqakY_kuRi" AND p."niRuvaZam_kuRi" = NEW."niRuvaZam_kuRi"
               AND NEW."paqivAZa_nAL" BETWEEN p."qotawkum_nAL" AND p."mutivu_nAL" AND p."mUtiya") THEN
        RAISE EXCEPTION 'the period containing % is closed', NEW."paqivAZa_nAL";
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER "nAtkuRippu_kAlam" BEFORE INSERT ON "nAtkuRippu" FOR EACH ROW EXECUTE FUNCTION "nAtkuRippu_kAlam_qiRanqa"();

-- Effective-dated tax rates. SHIPPED EMPTY: no rate is a fact written by the developer (Q6).
-- A lookup that finds no row is an error, not zero.
CREATE TABLE "varivIqam" (
    "variqqokY_vIqam_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"   BIGINT NOT NULL,
    "eceseZ"         TEXT NOT NULL,
    "vIqam_urY"   TEXT NOT NULL,                  -- exact decimal as text, e.g. '5' (never summed in SQL)
    "natYmuRY_muqal" DATE NOT NULL,
    "natYmuRY_varY"   DATE,
    "caripArkkappattaqu"    BOOLEAN NOT NULL DEFAULT FALSE,
    "mUlam"      TEXT,
    UNIQUE ("kuqqakY_kuRi", "eceseZ", "natYmuRY_muqal")
);

CREATE TABLE "celuqqal" (
    "celuqqal_kuRi"  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"   BIGINT NOT NULL,
    "niRuvaZam_kuRi"  BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN"      TEXT NOT NULL,
    "celuqqiya_nAL"     DATE NOT NULL,
    "qicY"   TEXT NOT NULL CHECK ("qicY" IN ('in','out')),
    "vazimuRY"      TEXT NOT NULL CHECK ("vazimuRY" IN ('cash','upi','card','bank')),
    "qokY"      BIGINT NOT NULL CHECK ("qokY" > 0),
    "pawkALi_kuRi"  BIGINT,
    "nAtkuRippu_kuRi"  BIGINT REFERENCES "nAtkuRippu"("nAtkuRippu_kuRi"),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN")
);

