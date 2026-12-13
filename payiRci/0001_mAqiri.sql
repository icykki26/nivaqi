-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- DEMO DATA ONLY. Not real people, not a real pharmacy, not statutory figures. NOT YET EXECUTED.
-- Deliberately absent: tax_rate and drug_schedule rows. Supply them (open questions Q2, Q6) and mark them verified.
INSERT INTO "kuqqakY" ("peyar") VALUES ('Demo pharmacy group');
INSERT INTO "niRuvaZam" ("kuqqakY_kuRi", "peyar", "mAnilam_kuRiccol") VALUES (1, 'Demo Pharmacy', '33');
INSERT INTO "pAqqiram" ("kuqqakY_kuRi", "peyar") VALUES (1, 'nirvAki'), (1, 'marunqALar'), (1, 'kaNakkALar'), (1, 'carakkALar');
-- Permissions: "<family>.<action>", or '*' for everything. pati = read, uruvAkku = create, mARRu = change, qiruppam = return, paqivu = post.
INSERT INTO "pAqqiram_urimY" ("pAqqiram_kuRi", "urimY") VALUES
 (1, '*'),
 (2, 'viRpaZY.uruvAkku'), (2, 'viRpaZY.pati'), (2, 'viRpaZY.qiruppam'), (2, 'carakku.pati'), (2, 'paNtam.pati'), (2, 'pawkALi.pati'), (2, 'marunqakam.pati'), (2, 'aRikkY.pati'),
 (3, 'koLmuqal.pati'), (3, 'kaNakku.pati'), (3, 'kaNakku.paqivu'), (3, 'celuqqal.uruvAkku'), (3, 'aRikkY.pati'), (3, 'viRpaZY.pati'), (3, 'carakku.pati'), (3, 'paNtam.pati'), (3, 'pawkALi.pati'),
 (4, 'carakku.pati'), (4, 'carakku.mARRu'), (4, 'koLmuqal.uruvAkku'), (4, 'koLmuqal.pati'), (4, 'koLmuqal.qiruppam'), (4, 'paNtam.pati'), (4, 'paNtam.mARRu'), (4, 'pawkALi.pati'), (4, 'pawkALi.mARRu'), (4, 'aRikkY.pati');
INSERT INTO "alaku_vakYppAtu" ("kuqqakY_kuRi", "peyar", "kuRippIttu_alaku") VALUES (1, 'tablet', 'tablet'), (1, 'volume', 'ml');
INSERT INTO "alakumARRu_mARRuvikiqam" ("kuqqakY_kuRi", "vakYppAtu_kuRi", "alaku_peyar", "kAraNi", "natYmuRY_muqal") VALUES
 (1, 1, 'strip', 10, '2026-01-01'), (1, 1, 'box', 100, '2026-01-01');
INSERT INTO "kitawku" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "peyar") VALUES (1, 1, 'Main counter');
INSERT INTO "kaNakku" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "kuRiccol", "peyar", "iZam") VALUES
 (1,1,'1000','Cash','asset'),(1,1,'1100','Bank / UPI','asset'),(1,1,'1200','Stock','asset'),
 (1,1,'1300','Input CGST','asset'),(1,1,'1301','Input SGST','asset'),
 (1,1,'2000','Payable','liability'),(1,1,'2201','Output CGST','liability'),(1,1,'2202','Output SGST','liability'),
 (1,1,'2203','Output IGST','liability'),(1,1,'3000','Capital','equity'),
 (1,1,'4000','Sales','revenue'),(1,1,'4900','Round off','revenue'),
 (1,1,'5000','Cost of sales','expense'),(1,1,'5100','Expiry loss','expense');
-- No password hash is seeded here: the demo loader (payiRci/mAqiri_ERRu.qmz) creates the users, hashing at run time.
-- Which accounts a retail sale posts to. The sale refuses to run if any key is missing: it never guesses an account.
INSERT INTO "amYvu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "qiRavu", "peRumaqi") VALUES
 (1, 1, 'kaNakku.rokkam', '1000'), (1, 1, 'kaNakku.vawki', '1100'), (1, 1, 'kaNakku.viRpaZY', '4000'),
 (1, 1, 'kaNakku.veLiyIttu_cijiesti', '2201'), (1, 1, 'kaNakku.veLiyIttu_esjiesti', '2202'), (1, 1, 'kaNakku.veLiyIttu_Yjiesti', '2203'),
 (1, 1, 'kaNakku.muzumYyAkkam', '4900'), (1, 1, 'kaNakku.viRpaZYccelavu', '5000'), (1, 1, 'kaNakku.carakku', '1200');
-- Invoice numbers for the current fiscal year. A new year needs a new row (the sale refuses without one).
INSERT INTO "AvaNaq_qotar" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNam_vakYmY", "niqi_ANtu", "muZZottu") VALUES (1, 1, 'viRpaZY_vilYppattiyal', '2026-27', 'SI');
-- Purchases and returns: one more account, the settings that point at it, and the number series each document uses.
INSERT INTO "kaNakku" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "kuRiccol", "peyar", "iZam") VALUES (1, 1, '1302', 'Input IGST', 'asset');
INSERT INTO "amYvu" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "qiRavu", "peRumaqi") VALUES
 (1, 1, 'kaNakku.uLLIttu_cijiesti', '1300'), (1, 1, 'kaNakku.uLLIttu_esjiesti', '1301'), (1, 1, 'kaNakku.uLLIttu_Yjiesti', '1302'),
 (1, 1, 'kaNakku.celuqqavENtiyaqu', '2000'), (1, 1, 'kaNakku.kAlAvaqi_izappu', '5100');
INSERT INTO "AvaNaq_qotar" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNam_vakYmY", "niqi_ANtu", "muZZottu") VALUES
 (1, 1, 'paNtawkaL_peRukY', '2026-27', 'GR'), (1, 1, 'viRpaZYyALar_pattiyal', '2026-27', 'VB'),
 (1, 1, 'viRpaZY_qiruppam', '2026-27', 'SR'), (1, 1, 'koLmuqal_qiruppam', '2026-27', 'PR');

-- Manual journal entries, stock write-offs and payments to vendors: one number series each.
INSERT INTO "AvaNaq_qotar" ("kuqqakY_kuRi", "niRuvaZam_kuRi", "AvaNam_vakYmY", "niqi_ANtu", "muZZottu") VALUES
 (1, 1, 'nAtkuRippu', '2026-27', 'JV'), (1, 1, 'carakku_nIkkam', '2026-27', 'WO'), (1, 1, 'celuqqal', '2026-27', 'PY');
