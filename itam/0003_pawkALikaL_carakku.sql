-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0003 — partners and inventory. Quantities are BIGINT counts of the REFERENCE unit (decision 0020).
-- NOT YET EXECUTED against PostgreSQL.

CREATE TABLE "pawkALi" (
    "pawkALi_kuRi"   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi"          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "peyar"         TEXT NOT NULL,
    "iZam"         TEXT NOT NULL CHECK ("iZam" IN ('customer','vendor','both')),
    "jiestiYeZ"        TEXT,
    "pAZ"          TEXT,
    "qolYpEci"        TEXT,
    "mAnilam_kuRiccol"   TEXT,
    "mukavari"      TEXT,
    "marunqu_urima_eN" TEXT,
    "marunqu_urima_varY" DATE,
    "varavu_ellY" BIGINT NOT NULL DEFAULT 0 CHECK ("varavu_ellY" >= 0),   -- 0 means no credit (not unlimited)
    "kAppakamAZaqu"     BOOLEAN NOT NULL DEFAULT FALSE,
    "kAppakam_kAraNam" TEXT,
    "uruvAkkiya_nEram"   TIMESTAMPTZ NOT NULL DEFAULT now(),
    "mARRiya_nEram"  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (NOT "kAppakamAZaqu" OR "kAppakam_kAraNam" IS NOT NULL)
);
CREATE INDEX "pawkALi_jiestiYeZ" ON "pawkALi" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "jiestiYeZ") WHERE "jiestiYeZ" IS NOT NULL;

CREATE TABLE "alaku_vakYppAtu" (
    "vakYppAtu_kuRi"  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "peyar"         TEXT NOT NULL,                 -- 'tablet', 'volume', 'weight'
    "kuRippIttu_alaku" TEXT NOT NULL,               -- 'tablet', 'ml', 'g'
    UNIQUE ("kuqqakY_kuRi", "peyar")
);

CREATE TABLE "alakumARRu_mARRuvikiqam" (
    "mARRuvikiqam_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "vakYppAtu_kuRi"  BIGINT NOT NULL REFERENCES "alaku_vakYppAtu"("vakYppAtu_kuRi"),
    "alaku_peyar"    TEXT NOT NULL,                 -- 'strip', 'box'
    "kAraNi"       BIGINT NOT NULL CHECK ("kAraNi" >= 1),
    "natYmuRY_muqal" DATE NOT NULL,
    UNIQUE ("kuqqakY_kuRi", "vakYppAtu_kuRi", "alaku_peyar", "natYmuRY_muqal")
);

CREATE TABLE "paNtam" (
    "paNtam_kuRi"   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi"          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "eskEyu"          TEXT NOT NULL,
    "pattYkkuRi"      TEXT,
    "peyar"         TEXT NOT NULL,
    "vakYppAtu_kuRi"  BIGINT NOT NULL REFERENCES "alaku_vakYppAtu"("vakYppAtu_kuRi"),
    "eceseZ"          TEXT,                          -- rate comes from tax_rate by HSN and date, never stored here
    "aZumaqi_oRRY"  BOOLEAN NOT NULL DEFAULT TRUE, -- Q11
    "maRuANY_nilY" BIGINT NOT NULL DEFAULT 0 CHECK ("maRuANY_nilY" >= 0),
    "kAppakamAZaqu"     BOOLEAN NOT NULL DEFAULT FALSE,
    "uruvAkkiya_nEram"   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "eskEyu")
);
CREATE UNIQUE INDEX "paNtam_pattYkkuRi" ON "paNtam" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "pattYkkuRi") WHERE "pattYkkuRi" IS NOT NULL;

CREATE TABLE "kitawku" (
    "kitawku_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "peyar"         TEXT NOT NULL,
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "peyar")
);

CREATE TABLE "qokuqi" (
    "qokuqi_kuRi"     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi"          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "paNtam_kuRi"   BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    "lAt_eN"       TEXT NOT NULL,
    "kAlAvaqi_nAL"    DATE NOT NULL,
    "emArpi"          BIGINT NOT NULL CHECK ("emArpi" >= 0),            -- paise per reference unit
    "koLmuqal_vIqam" BIGINT NOT NULL CHECK ("koLmuqal_vIqam" >= 0), -- paise per reference unit
    "peRRa_nAL"  DATE NOT NULL,
    CHECK ("kAlAvaqi_nAL" > "peRRa_nAL"),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "paNtam_kuRi", "lAt_eN", "kAlAvaqi_nAL")
);
-- The FEFO index: the first batch to expire with stock is found by this order.
CREATE INDEX "qokuqi_muqalilkAlAvaqi" ON "qokuqi" ("niRuvaZam_kuRi", "paNtam_kuRi", "kAlAvaqi_nAL", "lAt_eN");

CREATE TABLE "carakku_nakarvu" (
    "nakarvu_kuRi"      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "kitawku_kuRi" BIGINT NOT NULL REFERENCES "kitawku"("kitawku_kuRi"),
    "qokuqi_kuRi"     BIGINT NOT NULL REFERENCES "qokuqi"("qokuqi_kuRi"),
    "paNtam_kuRi"   BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    "iZam"         TEXT NOT NULL CHECK ("iZam" IN ('receipt','sale','sale_return','koLmuqal_qiruppam','write_off','adjustment')),
    "aLavu"     BIGINT NOT NULL CHECK ("aLavu" <> 0),       -- signed, reference units
    "peRumaqi"        BIGINT NOT NULL,                             -- signed paise at weighted-average cost
    "kAraNam"       TEXT,
    "mUlam_vakYmY"  TEXT,
    "mUlam_kuRi"    BIGINT,
    "nakarnqa_nAL"     DATE NOT NULL,
    "uruvAkkiya_nEram"   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ("iZam" NOT IN ('write_off','adjustment') OR "kAraNam" IS NOT NULL)
);
CREATE INDEX "carakku_nakarvu_qokuqi" ON "carakku_nakarvu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "qokuqi_kuRi");
CREATE TRIGGER "carakku_nakarvu_mARAqaqu" BEFORE UPDATE OR DELETE ON "carakku_nakarvu" FOR EACH ROW EXECUTE FUNCTION "qatY_mARRam"();

-- On hand = SUM(stock_move.quantity). The quant view is derived so it can never disagree with the moves.
CREATE VIEW "carakkiruppu_nilY" AS
SELECT "kuqqakY_kuRi", "niRuvaZam_kuRi", "kitawku_kuRi", "qokuqi_kuRi", "paNtam_kuRi",
       SUM("aLavu")::bigint AS "kYyiruppu", SUM("peRumaqi")::bigint AS "peRumaqi"   -- cast: SUM(bigint) is numeric, which eTamil's driver cannot read
FROM "carakku_nakarvu"
GROUP BY "kuqqakY_kuRi", "niRuvaZam_kuRi", "kitawku_kuRi", "qokuqi_kuRi", "paNtam_kuRi";

CREATE TABLE "carakku_eNNikkY" (
    "eNNikkY_kuRi"     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi"    BIGINT NOT NULL,
    "niRuvaZam_kuRi"   BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "qokuqi_kuRi"     BIGINT NOT NULL REFERENCES "qokuqi"("qokuqi_kuRi"),
    "eNNiyaqu"      BIGINT NOT NULL CHECK ("eNNiyaqu" >= 0),
    "eNNiyaqu_nAL"   DATE NOT NULL,
    "cIramYppu_nakarvu_kuRi" BIGINT REFERENCES "carakku_nakarvu"("nakarvu_kuRi")
);

