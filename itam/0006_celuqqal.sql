-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- 0006 — a payment to a vendor names the bill it settles; a retried request cannot pay twice.
ALTER TABLE "celuqqal"
    ADD COLUMN "pattiyal_kuRi" BIGINT REFERENCES "viRpaZYyALar_pattiyal"("pattiyal_kuRi"),
    ADD COLUMN "kuRippIttu" TEXT,
    ADD COLUMN "maRumuyaRciq_qiRavu" TEXT,
    ADD CONSTRAINT "celuqqal_qiRavu" UNIQUE ("kuqqakY_kuRi", "niRuvaZam_kuRi", "maRumuyaRciq_qiRavu");
CREATE INDEX "celuqqal_pattiyal" ON "celuqqal" ("pattiyal_kuRi");

