-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- DEMO DATA ONLY. Not real people, not a real pharmacy, not statutory figures. NOT YET EXECUTED.
-- Deliberately absent: tax_rate and drug_schedule rows. Supply them (open questions Q2, Q6) and mark them verified.
INSERT INTO tenant (name) VALUES ('Demo pharmacy group');
INSERT INTO company (tenant_id, name, state_code) VALUES (1, 'Demo Pharmacy', '33');
INSERT INTO role (tenant_id, name) VALUES (1, 'admin'), (1, 'pharmacist'), (1, 'accountant');
INSERT INTO role_permission (role_id, permission) VALUES
 (1, '*'),
 (2, 'sales.create'), (2, 'sales.read'), (2, 'stock.read'), (2, 'prescription.create'), (2, 'sales.override_expiry'),
 (3, 'ledger.read'), (3, 'ledger.post'), (3, 'purchase.read'), (3, 'report.read');
INSERT INTO unit_category (tenant_id, name, reference_unit) VALUES (1, 'tablet', 'tablet'), (1, 'volume', 'ml');
INSERT INTO uom_conversion (tenant_id, category_id, unit_name, factor, effective_from) VALUES
 (1, 1, 'strip', 10, '2026-01-01'), (1, 1, 'box', 100, '2026-01-01');
INSERT INTO warehouse (tenant_id, company_id, name) VALUES (1, 1, 'Main counter');
INSERT INTO account (tenant_id, company_id, code, name, kind) VALUES
 (1,1,'1000','Cash','asset'),(1,1,'1100','Bank / UPI','asset'),(1,1,'1200','Stock','asset'),
 (1,1,'1300','Input CGST','asset'),(1,1,'1301','Input SGST','asset'),
 (1,1,'2000','Payable','liability'),(1,1,'2201','Output CGST','liability'),(1,1,'2202','Output SGST','liability'),
 (1,1,'2203','Output IGST','liability'),(1,1,'3000','Capital','equity'),
 (1,1,'4000','Sales','revenue'),(1,1,'4900','Round off','revenue'),
 (1,1,'5000','Cost of sales','expense'),(1,1,'5100','Expiry loss','expense');
-- No password hash is seeded: create the first user with karuvi/ (a bcrypt hash is made at run time).
-- Which accounts a retail sale posts to. The sale refuses to run if any key is missing: it never guesses an account.
INSERT INTO setting (tenant_id, company_id, key, value) VALUES
 (1, 1, 'account.cash', '1000'), (1, 1, 'account.bank', '1100'), (1, 1, 'account.sales', '4000'),
 (1, 1, 'account.output_cgst', '2201'), (1, 1, 'account.output_sgst', '2202'), (1, 1, 'account.output_igst', '2203'),
 (1, 1, 'account.round_off', '4900'), (1, 1, 'account.cost_of_sales', '5000'), (1, 1, 'account.stock', '1200');
-- Invoice numbers for the current fiscal year. A new year needs a new row (the sale refuses without one).
INSERT INTO doc_sequence (tenant_id, company_id, doc_type, fiscal_year, prefix) VALUES (1, 1, 'sales_invoice', '2026-27', 'SI');
-- Purchases and returns: one more account, the settings that point at it, and the number series each document uses.
INSERT INTO account (tenant_id, company_id, code, name, kind) VALUES (1, 1, '1302', 'Input IGST', 'asset');
INSERT INTO setting (tenant_id, company_id, key, value) VALUES
 (1, 1, 'account.input_cgst', '1300'), (1, 1, 'account.input_sgst', '1301'), (1, 1, 'account.input_igst', '1302'),
 (1, 1, 'account.payable', '2000');
INSERT INTO doc_sequence (tenant_id, company_id, doc_type, fiscal_year, prefix) VALUES
 (1, 1, 'goods_receipt', '2026-27', 'GR'), (1, 1, 'vendor_bill', '2026-27', 'VB'),
 (1, 1, 'sales_return', '2026-27', 'SR'), (1, 1, 'purchase_return', '2026-27', 'PR');
