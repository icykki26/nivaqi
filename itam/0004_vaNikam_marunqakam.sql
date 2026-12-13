-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0004 — purchase, sales and pharmacy documents. Totals are computed by nUlakam (vaNikam) and STORED;
-- no SQL expression recomputes a tax or a total. NOT YET EXECUTED against PostgreSQL.

CREATE TABLE "koLmuqal_ANY" (
    "koLmuqalANY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN" TEXT NOT NULL, "ANYyitta_nAL" DATE NOT NULL,
    "viRpaZYyALar_kuRi" BIGINT NOT NULL REFERENCES "pawkALi"("pawkALi_kuRi"),
    "nilYmY" TEXT NOT NULL DEFAULT 'draft' CHECK ("nilYmY" IN ('draft','confirmed','received','cancelled')),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN")
);
CREATE TABLE "koLmuqal_ANY_varicY" (
    "varicY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "koLmuqalANY_kuRi" BIGINT NOT NULL REFERENCES "koLmuqal_ANY"("koLmuqalANY_kuRi"),
    "paNtam_kuRi" BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    "aLavu" BIGINT NOT NULL CHECK ("aLavu" > 0), "vIqam" BIGINT NOT NULL CHECK ("vIqam" >= 0)
);

CREATE TABLE "paNtawkaL_peRukY" (
    "peRukY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN" TEXT NOT NULL, "peRRa_nAL" DATE NOT NULL,
    "viRpaZYyALar_kuRi" BIGINT NOT NULL REFERENCES "pawkALi"("pawkALi_kuRi"),
    "koLmuqalANY_kuRi" BIGINT REFERENCES "koLmuqal_ANY"("koLmuqalANY_kuRi"),
    "nilYmY" TEXT NOT NULL DEFAULT 'draft' CHECK ("nilYmY" IN ('draft','confirmed','cancelled')),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN")
);
CREATE TABLE "paNtawkaL_peRukY_varicY" (
    "varicY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "peRukY_kuRi" BIGINT NOT NULL REFERENCES "paNtawkaL_peRukY"("peRukY_kuRi"),
    "qokuqi_kuRi" BIGINT NOT NULL REFERENCES "qokuqi"("qokuqi_kuRi"),
    "aLavu" BIGINT NOT NULL CHECK ("aLavu" > 0),
    "ilavacam_aLavu" BIGINT NOT NULL DEFAULT 0 CHECK ("ilavacam_aLavu" >= 0),
    "vIqam" BIGINT NOT NULL CHECK ("vIqam" >= 0)
);

CREATE TABLE "viRpaZYyALar_pattiyal" (
    "pattiyal_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN" TEXT NOT NULL, "viRpaZYyALar_kuRippu" TEXT NOT NULL, "pattiyalitta_nAL" DATE NOT NULL,
    "viRpaZYyALar_kuRi" BIGINT NOT NULL REFERENCES "pawkALi"("pawkALi_kuRi"),
    "peRukY_kuRi" BIGINT REFERENCES "paNtawkaL_peRukY"("peRukY_kuRi"),
    "atippatY" BIGINT NOT NULL, "variqqokY_maqqiya" BIGINT NOT NULL DEFAULT 0, "variqqokY_mAnilam" BIGINT NOT NULL DEFAULT 0,
    "variqqokY_oruwkiNYnqa" BIGINT NOT NULL DEFAULT 0, "moqqam" BIGINT NOT NULL,
    "nAtkuRippu_kuRi" BIGINT REFERENCES "nAtkuRippu"("nAtkuRippu_kuRi"),
    "nilYmY" TEXT NOT NULL DEFAULT 'draft' CHECK ("nilYmY" IN ('draft','posted','paid','cancelled')),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN"),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "viRpaZYyALar_kuRi", "viRpaZYyALar_kuRippu")   -- a vendor's invoice number cannot be entered twice
);

CREATE TABLE "marunquccIttu" (
    "marunquccIttu_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "maruqquvar_peyar" TEXT NOT NULL, "maruqquvar_paqiveN" TEXT NOT NULL,
    "nOyALi_peyar" TEXT NOT NULL, "nOyALi_mukavari" TEXT,
    "vazawkiya_nAL" DATE NOT NULL, "uruvAkkiya_nEram" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE "marunquccIttu_porutkURu" (
    "marunquccIttu_kuRi" BIGINT NOT NULL REFERENCES "marunquccIttu"("marunquccIttu_kuRi"),
    "paNtam_kuRi" BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    PRIMARY KEY ("marunquccIttu_kuRi", "paNtam_kuRi")
);

CREATE TABLE "viRpaZY_vilYppattiyal" (
    "vilYppattiyal_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "ulakakkuRi" UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN" TEXT NOT NULL, "vilYppattiyalitta_nAL" DATE NOT NULL,
    "vAtikkYyALar_kuRi" BIGINT REFERENCES "pawkALi"("pawkALi_kuRi"),   -- NULL = walk-in counter sale
    "marunquccIttu_kuRi" BIGINT REFERENCES "marunquccIttu"("marunquccIttu_kuRi"),
    "uL_mAnilam" BOOLEAN NOT NULL,
    "varikaL_moqqam" BIGINT NOT NULL, "atippatY" BIGINT NOT NULL,
    "variqqokY_maqqiya" BIGINT NOT NULL DEFAULT 0, "variqqokY_mAnilam" BIGINT NOT NULL DEFAULT 0, "variqqokY_oruwkiNYnqa" BIGINT NOT NULL DEFAULT 0,
    "muzumYyAkkam" BIGINT NOT NULL DEFAULT 0, "celuqqavENtiyaqu" BIGINT NOT NULL, "celavu" BIGINT NOT NULL DEFAULT 0,
    "nAtkuRippu_kuRi" BIGINT REFERENCES "nAtkuRippu"("nAtkuRippu_kuRi"),
    "maRumuyaRciq_qiRavu" TEXT,
    "nilYmY" TEXT NOT NULL DEFAULT 'draft' CHECK ("nilYmY" IN ('draft','confirmed','cancelled')),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN"),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "maRumuyaRciq_qiRavu")      -- a retried request cannot sell twice
);
CREATE TABLE "viRpaZY_vilYppattiyal_varicY" (
    "varicY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "vilYppattiyal_kuRi" BIGINT NOT NULL REFERENCES "viRpaZY_vilYppattiyal"("vilYppattiyal_kuRi"),
    "qokuqi_kuRi" BIGINT NOT NULL REFERENCES "qokuqi"("qokuqi_kuRi"),
    "paNtam_kuRi" BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    "aLavu" BIGINT NOT NULL CHECK ("aLavu" > 0),
    "emArpi" BIGINT NOT NULL, "qaLLupati_caqavIqam_urY" TEXT NOT NULL DEFAULT '0', "variqqokY_vIqam_urY" TEXT NOT NULL,
    "celuqqavENtiyaqu" BIGINT NOT NULL, "atippatY" BIGINT NOT NULL, "variqqokY" BIGINT NOT NULL, "celavu" BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE "viRpaZY_celuqqukY" (
    "celuqqukY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "vilYppattiyal_kuRi" BIGINT NOT NULL REFERENCES "viRpaZY_vilYppattiyal"("vilYppattiyal_kuRi"),
    "vazimuRY" TEXT NOT NULL CHECK ("vazimuRY" IN ('cash','upi','card')),
    "qokY" BIGINT NOT NULL CHECK ("qokY" > 0)
);

CREATE TABLE "viRpaZY_qiruppam" (
    "qiruppam_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN" TEXT NOT NULL, "qiruppiya_nAL" DATE NOT NULL,
    "vilYppattiyal_kuRi" BIGINT NOT NULL REFERENCES "viRpaZY_vilYppattiyal"("vilYppattiyal_kuRi"),
    "kAraNam" TEXT NOT NULL, "nAtkuRippu_kuRi" BIGINT REFERENCES "nAtkuRippu"("nAtkuRippu_kuRi"),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN")
);

CREATE TABLE "koLmuqal_qiruppam" (
    "qiruppam_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "AvaNa_eN" TEXT NOT NULL, "qiruppiya_nAL" DATE NOT NULL,
    "pattiyal_kuRi" BIGINT NOT NULL REFERENCES "viRpaZYyALar_pattiyal"("pattiyal_kuRi"),
    "kAraNam" TEXT NOT NULL, "nAtkuRippu_kuRi" BIGINT REFERENCES "nAtkuRippu"("nAtkuRippu_kuRi"),
    UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN")
);

-- Drug schedules: SHIPPED EMPTY. Rows are the owner's to supply (Q2) and carry a 'verified' flag.
CREATE TABLE "marunqu_attavaNY" (
    "kuRiccol" TEXT NOT NULL, "kuqqakY_kuRi" BIGINT NOT NULL,
    "qEvYppatum_marunquccIttu" BOOLEAN NOT NULL, "paqivEtu_qEvY" BOOLEAN NOT NULL,
    "caripArkkappattaqu" BOOLEAN NOT NULL DEFAULT FALSE, "mUlam" TEXT,
    "natYmuRY_muqal" DATE NOT NULL,
    PRIMARY KEY ("kuqqakY_kuRi", "kuRiccol", "natYmuRY_muqal")
);
CREATE TABLE "marunqu" (
    "paNtam_kuRi" BIGINT PRIMARY KEY REFERENCES "paNtam"("paNtam_kuRi"),
    "poquppeyar_peyar" TEXT, "kalavY" TEXT NOT NULL, "vIriyam" TEXT NOT NULL, "marunqaLavu_pativam" TEXT NOT NULL,
    "attavaNY_kuRiccol" TEXT            -- NULL = unscheduled; any other code MUST exist in drug_schedule
);
CREATE INDEX "marunqu_kalavY" ON "marunqu" ("kalavY", "vIriyam", "marunqaLavu_pativam");   -- substitutes

CREATE TABLE "attavaNY_paqivEtu_paqivu" (
    "paqivu_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "kuqqakY_kuRi" BIGINT NOT NULL, "niRuvaZam_kuRi" BIGINT NOT NULL REFERENCES "niRuvaZam"("niRuvaZam_kuRi"),
    "vilYppattiyal_kuRi" BIGINT NOT NULL REFERENCES "viRpaZY_vilYppattiyal"("vilYppattiyal_kuRi"),
    "marunquccIttu_kuRi" BIGINT NOT NULL REFERENCES "marunquccIttu"("marunquccIttu_kuRi"),
    "paNtam_kuRi" BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    "qokuqi_kuRi" BIGINT NOT NULL REFERENCES "qokuqi"("qokuqi_kuRi"),
    "aLavu" BIGINT NOT NULL CHECK ("aLavu" > 0), "uLLitta_nAL" DATE NOT NULL
);
CREATE TRIGGER "paqivEtu_mARAqaqu" BEFORE UPDATE OR DELETE ON "attavaNY_paqivEtu_paqivu" FOR EACH ROW EXECUTE FUNCTION "qatY_mARRam"();

