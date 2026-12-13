-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- Database-level tests for the invariants the application relies on. Run after the migrations and the demo seed:
--   psql -v ON_ERROR_STOP=1 -f itam/tests/0001_kattuppAtukaL.sql
-- Everything runs in one transaction that is rolled back. Any failed expectation raises and the script exits non-zero.

BEGIN;

CREATE FUNCTION pg_temp."eqirpArppu_qOlvi"("muqqirY" text, "kattaLY" text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE "kattaLY";
        SET CONSTRAINTS ALL IMMEDIATE;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'ok   : % (refused: %)', "muqqirY", SQLERRM;
        RETURN;
    END;
    RAISE EXCEPTION 'FAILED: % was accepted but must be refused', "muqqirY";
END $$;

CREATE FUNCTION pg_temp."eqirpArppu_cari"("muqqirY" text, "kattaLY" text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    EXECUTE "kattaLY";
    SET CONSTRAINTS ALL IMMEDIATE;
    RAISE NOTICE 'ok   : %', "muqqirY";
END $$;

-- Fixtures ----------------------------------------------------------------------------------------------------
INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram") VALUES (1, 1, 'T-OK', '2026-12-13', 'balanced');
SELECT pg_temp."eqirpArppu_cari"('a balanced journal is accepted',
  $$INSERT INTO "nAtkuRippu_varicY" ("nAtkuRippu_kuRi", "kuqqakY_kuRi", "niRuvaZam_kuRi", "kaNakku_kuRi", "paRRu", "varavu")
    SELECT j."nAtkuRippu_kuRi", 1, 1, a."kaNakku_kuRi", CASE a."kuRiccol" WHEN '1000' THEN 500 ELSE 0 END, CASE a."kuRiccol" WHEN '4000' THEN 500 ELSE 0 END
    FROM "nAtkuRippu" j, "kaNakku" a WHERE j."AvaNa_eN" = 'T-OK' AND a."kuRiccol" IN ('1000','4000')$$);

INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram") VALUES (1, 1, 'T-BAD', '2026-12-13', 'unbalanced');
SELECT pg_temp."eqirpArppu_qOlvi"('an unbalanced journal is refused',
  $$INSERT INTO "nAtkuRippu_varicY" ("nAtkuRippu_kuRi", "kuqqakY_kuRi", "niRuvaZam_kuRi", "kaNakku_kuRi", "paRRu", "varavu")
    SELECT j."nAtkuRippu_kuRi", 1, 1, a."kaNakku_kuRi", 100, 0 FROM "nAtkuRippu" j, "kaNakku" a WHERE j."AvaNa_eN" = 'T-BAD' AND a."kuRiccol" = '1000'$$);

-- Immutability ----------------------------------------------------------------------------------------------------
SELECT pg_temp."eqirpArppu_qOlvi"('UPDATE of a journal line is refused', $$UPDATE "nAtkuRippu_varicY" SET "paRRu" = "paRRu" + 1$$);
SELECT pg_temp."eqirpArppu_qOlvi"('DELETE of a journal line is refused', $$DELETE FROM "nAtkuRippu_varicY"$$);
SELECT pg_temp."eqirpArppu_qOlvi"('UPDATE of a journal is refused', $$UPDATE "nAtkuRippu" SET "vivaram" = 'edited'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('DELETE of a journal is refused', $$DELETE FROM "nAtkuRippu"$$);
INSERT INTO "qaNikkY_varalARu" ("kuqqakY_kuRi", "ceyaRpAtu", "poruNmY") VALUES (1, 'test', 'x');
SELECT pg_temp."eqirpArppu_qOlvi"('UPDATE of the audit trail is refused', $$UPDATE "qaNikkY_varalARu" SET "ceyaRpAtu" = 'forged'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('DELETE from the audit trail is refused', $$DELETE FROM "qaNikkY_varalARu"$$);

-- Line shape ------------------------------------------------------------------------------------------------------
INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram") VALUES (1, 1, 'T-SHAPE', '2026-12-13', 'shape');
SELECT pg_temp."eqirpArppu_qOlvi"('a line with both debit and credit is refused',
  $$INSERT INTO "nAtkuRippu_varicY" ("nAtkuRippu_kuRi", "kuqqakY_kuRi", "niRuvaZam_kuRi", "kaNakku_kuRi", "paRRu", "varavu") SELECT "nAtkuRippu_kuRi", 1, 1, 1, 5, 5 FROM "nAtkuRippu" WHERE "AvaNa_eN" = 'T-SHAPE'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a line with neither is refused',
  $$INSERT INTO "nAtkuRippu_varicY" ("nAtkuRippu_kuRi", "kuqqakY_kuRi", "niRuvaZam_kuRi", "kaNakku_kuRi", "paRRu", "varavu") SELECT "nAtkuRippu_kuRi", 1, 1, 1, 0, 0 FROM "nAtkuRippu" WHERE "AvaNa_eN" = 'T-SHAPE'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a negative amount is refused',
  $$INSERT INTO "nAtkuRippu_varicY" ("nAtkuRippu_kuRi", "kuqqakY_kuRi", "niRuvaZam_kuRi", "kaNakku_kuRi", "paRRu", "varavu") SELECT "nAtkuRippu_kuRi", 1, 1, 1, -5, 0 FROM "nAtkuRippu" WHERE "AvaNa_eN" = 'T-SHAPE'$$);

-- Reversal needs a reason ---------------------------------------------------------------------------------------
SELECT pg_temp."eqirpArppu_qOlvi"('a reversal without a reason is refused',
  $$INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram", "eqirppaqivAkum_kuRi") SELECT 1, 1, 'T-REV', '2026-12-13', 'rev', "nAtkuRippu_kuRi" FROM "nAtkuRippu" WHERE "AvaNa_eN" = 'T-OK'$$);
SELECT pg_temp."eqirpArppu_cari"('a reversal with a reason is accepted',
  $$INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram", "eqirppaqivAkum_kuRi", "eqirppaqivu_kAraNam") SELECT 1, 1, 'T-REV2', '2026-12-13', 'rev', "nAtkuRippu_kuRi", 'returned' FROM "nAtkuRippu" WHERE "AvaNa_eN" = 'T-OK'$$);

-- Closed period -------------------------------------------------------------------------------------------------
INSERT INTO "kAlam" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "qotawkum_nAL", "mutivu_nAL", "mUtiya") VALUES (1, 1, '2026-04-01', '2026-04-30', TRUE);
SELECT pg_temp."eqirpArppu_qOlvi"('posting into a closed period is refused',
  $$INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram") VALUES (1, 1, 'T-CLOSED', '2026-04-15', 'late')$$);
SELECT pg_temp."eqirpArppu_cari"('posting outside it is accepted',
  $$INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram") VALUES (1, 1, 'T-OPEN', '2026-05-15', 'fine')$$);

-- Numbering and idempotency ---------------------------------------------------------------------------------
SELECT pg_temp."eqirpArppu_qOlvi"('a duplicate document number is refused',
  $$INSERT INTO "nAtkuRippu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "paqivAZa_nAL", "vivaram") VALUES (1, 1, 'T-OK', '2026-12-13', 'dup')$$);

-- Inventory ---------------------------------------------------------------------------------------------------------
INSERT INTO "paNtam" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "eskEyu", "peyar", "vakYppAtu_kuRi") VALUES (1, 1, 'P1', 'Test tablet', 1);
SELECT pg_temp."eqirpArppu_qOlvi"('a batch expiring on its receipt day is refused',
  $$INSERT INTO "qokuqi" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "paNtam_kuRi", "lAt_eN", "kAlAvaqi_nAL", "emArpi", "koLmuqal_vIqam", "peRRa_nAL") SELECT 1,1,"paNtam_kuRi",'L0','2026-12-13',100,50,'2026-12-13' FROM "paNtam" WHERE "eskEyu"='P1'$$);
SELECT pg_temp."eqirpArppu_cari"('a valid batch is accepted',
  $$INSERT INTO "qokuqi" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "paNtam_kuRi", "lAt_eN", "kAlAvaqi_nAL", "emArpi", "koLmuqal_vIqam", "peRRa_nAL") SELECT 1,1,"paNtam_kuRi",'L1','2027-06-30',100,50,'2026-12-13' FROM "paNtam" WHERE "eskEyu"='P1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a duplicate lot for the same product and expiry is refused',
  $$INSERT INTO "qokuqi" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "paNtam_kuRi", "lAt_eN", "kAlAvaqi_nAL", "emArpi", "koLmuqal_vIqam", "peRRa_nAL") SELECT 1,1,"paNtam_kuRi",'L1','2027-06-30',100,50,'2026-12-13' FROM "paNtam" WHERE "eskEyu"='P1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a write-off without a reason is refused',
  $$INSERT INTO "carakku_nakarvu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "kitawku_kuRi", "qokuqi_kuRi", "paNtam_kuRi", "iZam", "aLavu", "peRumaqi", "nakarnqa_nAL") SELECT 1,1,1,"qokuqi_kuRi","paNtam_kuRi",'write_off',-5,-250,'2026-12-13' FROM "qokuqi" WHERE "lAt_eN"='L1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a zero-quantity move is refused',
  $$INSERT INTO "carakku_nakarvu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "kitawku_kuRi", "qokuqi_kuRi", "paNtam_kuRi", "iZam", "aLavu", "peRumaqi", "nakarnqa_nAL") SELECT 1,1,1,"qokuqi_kuRi","paNtam_kuRi",'receipt',0,0,'2026-12-13' FROM "qokuqi" WHERE "lAt_eN"='L1'$$);
SELECT pg_temp."eqirpArppu_cari"('a receipt and a sale',
  $$INSERT INTO "carakku_nakarvu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "kitawku_kuRi", "qokuqi_kuRi", "paNtam_kuRi", "iZam", "aLavu", "peRumaqi", "nakarnqa_nAL")
    SELECT 1,1,1,"qokuqi_kuRi","paNtam_kuRi",k."iZam",k.q,k.v,'2026-12-13' FROM "qokuqi", (VALUES ('receipt',100,5000),('sale',-4,-200)) AS k("iZam",q,v) WHERE "lAt_eN"='L1'$$);
DO $$ DECLARE h BIGINT; v BIGINT; BEGIN
    SELECT "kYyiruppu", "peRumaqi" INTO h, v FROM "carakkiruppu_nilY" WHERE "qokuqi_kuRi" = (SELECT "qokuqi_kuRi" FROM "qokuqi" WHERE "lAt_eN" = 'L1');
    IF h <> 96 OR v <> 4800 THEN RAISE EXCEPTION 'FAILED: stock_quant says % / % not 96 / 4800', h, v; END IF;
    RAISE NOTICE 'ok   : the quant is derived from the moves (96 units, 4800 paise)';
END $$;
SELECT pg_temp."eqirpArppu_qOlvi"('UPDATE of a stock move is refused', $$UPDATE "carakku_nakarvu" SET "aLavu" = "aLavu" + 1$$);

-- Sales ---------------------------------------------------------------------------------------------------------------
SELECT pg_temp."eqirpArppu_cari"('a sales invoice',
  $$INSERT INTO "viRpaZY_vilYppattiyal" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "vilYppattiyalitta_nAL", "uL_mAnilam", "varikaL_moqqam", "atippatY", "celuqqavENtiyaqu", "maRumuyaRciq_qiRavu") VALUES (1,1,'SI-T1','2026-12-13',TRUE,100,95,100,'key-1')$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a retried request (same idempotency key) cannot sell twice',
  $$INSERT INTO "viRpaZY_vilYppattiyal" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "vilYppattiyalitta_nAL", "uL_mAnilam", "varikaL_moqqam", "atippatY", "celuqqavENtiyaqu", "maRumuyaRciq_qiRavu") VALUES (1,1,'SI-T2','2026-12-13',TRUE,100,95,100,'key-1')$$);
SELECT pg_temp."eqirpArppu_qOlvi"('an unknown invoice status is refused',
  $$UPDATE "viRpaZY_vilYppattiyal" SET "nilYmY" = 'maybe'$$);

-- Returns and purchase figures (migration 0005) -----------------------------------------------------------------------
SELECT pg_temp."eqirpArppu_cari"('a sales return with its key is accepted',
  $$INSERT INTO "viRpaZY_qiruppam" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "qiruppiya_nAL", "vilYppattiyal_kuRi", "kAraNam", "qiruppappaNam", "muzumYyAkkam", "maRumuyaRciq_qiRavu") SELECT 1,1,'SR-T1','2026-12-13',"vilYppattiyal_kuRi",'test',100,0,'rk-1' FROM "viRpaZY_vilYppattiyal" WHERE "AvaNa_eN"='SI-T1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a retried sales return (same idempotency key) cannot return twice',
  $$INSERT INTO "viRpaZY_qiruppam" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "qiruppiya_nAL", "vilYppattiyal_kuRi", "kAraNam", "qiruppappaNam", "muzumYyAkkam", "maRumuyaRciq_qiRavu") SELECT 1,1,'SR-T2','2026-12-13',"vilYppattiyal_kuRi",'test',100,0,'rk-1' FROM "viRpaZY_vilYppattiyal" WHERE "AvaNa_eN"='SI-T1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a sales return without a refund figure is refused',
  $$INSERT INTO "viRpaZY_qiruppam" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNa_eN", "qiruppiya_nAL", "vilYppattiyal_kuRi", "kAraNam", "muzumYyAkkam") SELECT 1,1,'SR-T3','2026-12-13',"vilYppattiyal_kuRi",'test',0 FROM "viRpaZY_vilYppattiyal" WHERE "AvaNa_eN"='SI-T1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a return line of zero units is refused',
  $$INSERT INTO "viRpaZY_qiruppam_varicY" ("qiruppam_kuRi", "qokuqi_kuRi", "paNtam_kuRi", "aLavu", "celuqqavENtiyaqu", "atippatY", "variqqokY", "celavu") SELECT r."qiruppam_kuRi", b."qokuqi_kuRi", b."paNtam_kuRi", 0, 0, 0, 0, 0 FROM "viRpaZY_qiruppam" r, "qokuqi" b WHERE r."AvaNa_eN"='SR-T1' AND b."lAt_eN"='L1'$$);
SELECT pg_temp."eqirpArppu_cari"('a return line is accepted',
  $$INSERT INTO "viRpaZY_qiruppam_varicY" ("qiruppam_kuRi", "qokuqi_kuRi", "paNtam_kuRi", "aLavu", "celuqqavENtiyaqu", "atippatY", "variqqokY", "celavu") SELECT r."qiruppam_kuRi", b."qokuqi_kuRi", b."paNtam_kuRi", 1, 100, 90, 10, 50 FROM "viRpaZY_qiruppam" r, "qokuqi" b WHERE r."AvaNa_eN"='SR-T1' AND b."lAt_eN"='L1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('one batch cannot appear twice in one return',
  $$INSERT INTO "viRpaZY_qiruppam_varicY" ("qiruppam_kuRi", "qokuqi_kuRi", "paNtam_kuRi", "aLavu", "celuqqavENtiyaqu", "atippatY", "variqqokY", "celavu") SELECT r."qiruppam_kuRi", b."qokuqi_kuRi", b."paNtam_kuRi", 1, 100, 90, 10, 50 FROM "viRpaZY_qiruppam" r, "qokuqi" b WHERE r."AvaNa_eN"='SR-T1' AND b."lAt_eN"='L1'$$);
SELECT pg_temp."eqirpArppu_qOlvi"('a goods receipt line without its stored figures is refused',
  $$INSERT INTO "paNtawkaL_peRukY_varicY" ("peRukY_kuRi", "qokuqi_kuRi", "aLavu", "vIqam") SELECT 1, 1, 1, 1$$);

-- Partners -----------------------------------------------------------------------------------------------------------
SELECT pg_temp."eqirpArppu_qOlvi"('archiving a partner without a reason is refused',
  $$INSERT INTO "pawkALi" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "peyar", "iZam", "kAppakamAZaqu") VALUES (1,1,'X','customer',TRUE)$$);
SELECT pg_temp."eqirpArppu_qOlvi"('an unknown partner kind is refused',
  $$INSERT INTO "pawkALi" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "peyar", "iZam") VALUES (1,1,'X','alien')$$);

-- Platform ---------------------------------------------------------------------------------------------------------
SELECT pg_temp."eqirpArppu_qOlvi"('a duplicate login in one tenant is refused',
  $$INSERT INTO "payaZpAttup_payaZar" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "uLnuzYvu", "kAtci_peyar", "katavuccol_curukkam") VALUES (1,1,'a','A','h'),(1,1,'a','B','h')$$);
SELECT pg_temp."eqirpArppu_qOlvi"('an idempotency fingerprint cannot queue twice',
  $$INSERT INTO "veLiccel" ("kuqqakY_kuRi", "qalYppu", "cumY", "kYrEkY") VALUES (1,'t','{}','f'),(1,'t','{}','f')$$);

-- Seeds that must stay empty ------------------------------------------------------------------------------------
DO $$ BEGIN
    IF (SELECT count(*) FROM "varivIqam") <> 0 THEN RAISE EXCEPTION 'FAILED: tax_rate must ship empty (open question Q6)'; END IF;
    IF (SELECT count(*) FROM "marunqu_attavaNY") <> 0 THEN RAISE EXCEPTION 'FAILED: drug_schedule must ship empty (open question Q2)'; END IF;
    RAISE NOTICE 'ok   : tax_rate and drug_schedule ship empty';
END $$;

ROLLBACK;
\echo ALL DATABASE CHECKS PASSED

