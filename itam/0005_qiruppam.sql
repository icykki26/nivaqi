-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0005 — purchase receipts keep their figures; sales and purchase returns become documents with lines.
-- The ADD COLUMN ... NOT NULL below fails loudly if rows already exist: no default is invented for a figure.

-- A receipt line keeps what the vendor charged, so a later return can be priced from stored figures, not recomputed.
ALTER TABLE "paNtawkaL_peRukY_varicY"
    ADD COLUMN "atippatY" BIGINT NOT NULL CHECK ("atippatY" >= 0),          -- quantity x rate, tax-exclusive, paise
    ADD COLUMN "variqqokY" BIGINT NOT NULL CHECK ("variqqokY" >= 0),
    ADD COLUMN "variqqokY_vIqam_urY" TEXT NOT NULL;
-- One line per batch on a receipt: a return names a batch, so it must find exactly one line.
CREATE UNIQUE INDEX "paNtawkaL_peRukY_varicY_qokuqi" ON "paNtawkaL_peRukY_varicY" ("peRukY_kuRi", "qokuqi_kuRi");

ALTER TABLE "viRpaZY_qiruppam"
    ADD COLUMN "qiruppappaNam" BIGINT NOT NULL CHECK ("qiruppappaNam" >= 0),       -- whole rupees, as a sale is
    ADD COLUMN "muzumYyAkkam" BIGINT NOT NULL,
    ADD COLUMN "maRumuyaRciq_qiRavu" TEXT,
    ADD CONSTRAINT "viRpaZY_qiruppam_qiRavu" UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "maRumuyaRciq_qiRavu");
CREATE TABLE "viRpaZY_qiruppam_varicY" (
    "varicY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "qiruppam_kuRi" BIGINT NOT NULL REFERENCES "viRpaZY_qiruppam"("qiruppam_kuRi"),
    "qokuqi_kuRi" BIGINT NOT NULL REFERENCES "qokuqi"("qokuqi_kuRi"),
    "paNtam_kuRi" BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    "aLavu" BIGINT NOT NULL CHECK ("aLavu" > 0),
    "celuqqavENtiyaqu" BIGINT NOT NULL CHECK ("celuqqavENtiyaqu" >= 0), "atippatY" BIGINT NOT NULL CHECK ("atippatY" >= 0),
    "variqqokY" BIGINT NOT NULL CHECK ("variqqokY" >= 0), "celavu" BIGINT NOT NULL CHECK ("celavu" >= 0),
    UNIQUE ("qiruppam_kuRi", "qokuqi_kuRi")
);

ALTER TABLE "koLmuqal_qiruppam"
    ADD COLUMN "atippatY" BIGINT NOT NULL CHECK ("atippatY" >= 0),
    ADD COLUMN "variqqokY_maqqiya" BIGINT NOT NULL DEFAULT 0, ADD COLUMN "variqqokY_mAnilam" BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN "variqqokY_oruwkiNYnqa" BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN "moqqam" BIGINT NOT NULL CHECK ("moqqam" >= 0),
    ADD COLUMN "maRumuyaRciq_qiRavu" TEXT,
    ADD CONSTRAINT "koLmuqal_qiruppam_qiRavu" UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "maRumuyaRciq_qiRavu");
CREATE TABLE "koLmuqal_qiruppam_varicY" (
    "varicY_kuRi" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "qiruppam_kuRi" BIGINT NOT NULL REFERENCES "koLmuqal_qiruppam"("qiruppam_kuRi"),
    "qokuqi_kuRi" BIGINT NOT NULL REFERENCES "qokuqi"("qokuqi_kuRi"),
    "paNtam_kuRi" BIGINT NOT NULL REFERENCES "paNtam"("paNtam_kuRi"),
    "aLavu" BIGINT NOT NULL CHECK ("aLavu" > 0),
    "atippatY" BIGINT NOT NULL CHECK ("atippatY" >= 0), "variqqokY" BIGINT NOT NULL CHECK ("variqqokY" >= 0),
    UNIQUE ("qiruppam_kuRi", "qokuqi_kuRi")
);

