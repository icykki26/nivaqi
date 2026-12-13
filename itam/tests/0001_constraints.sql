-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Isha Maruff and Esan Maruff
-- Database-level tests for the invariants the application relies on. Run after the migrations and the demo seed:
--   psql -v ON_ERROR_STOP=1 -f itam/tests/0001_constraints.sql
-- Everything runs in one transaction that is rolled back. Any failed expectation raises and the script exits non-zero.

BEGIN;

CREATE FUNCTION pg_temp.expect_fail(label text, stmt text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE stmt;
        SET CONSTRAINTS ALL IMMEDIATE;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'ok   : % (refused: %)', label, SQLERRM;
        RETURN;
    END;
    RAISE EXCEPTION 'FAILED: % was accepted but must be refused', label;
END $$;

CREATE FUNCTION pg_temp.expect_ok(label text, stmt text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    EXECUTE stmt;
    SET CONSTRAINTS ALL IMMEDIATE;
    RAISE NOTICE 'ok   : %', label;
END $$;

-- Fixtures ----------------------------------------------------------------------------------------------------
INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration) VALUES (1, 1, 'T-OK', '2026-12-13', 'balanced');
SELECT pg_temp.expect_ok('a balanced journal is accepted',
  $$INSERT INTO journal_line (journal_id, tenant_id, company_id, account_id, debit, credit)
    SELECT j.journal_id, 1, 1, a.account_id, CASE a.code WHEN '1000' THEN 500 ELSE 0 END, CASE a.code WHEN '4000' THEN 500 ELSE 0 END
    FROM journal j, account a WHERE j.doc_no = 'T-OK' AND a.code IN ('1000','4000')$$);

INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration) VALUES (1, 1, 'T-BAD', '2026-12-13', 'unbalanced');
SELECT pg_temp.expect_fail('an unbalanced journal is refused',
  $$INSERT INTO journal_line (journal_id, tenant_id, company_id, account_id, debit, credit)
    SELECT j.journal_id, 1, 1, a.account_id, 100, 0 FROM journal j, account a WHERE j.doc_no = 'T-BAD' AND a.code = '1000'$$);

-- Immutability ----------------------------------------------------------------------------------------------------
SELECT pg_temp.expect_fail('UPDATE of a journal line is refused', $$UPDATE journal_line SET debit = debit + 1$$);
SELECT pg_temp.expect_fail('DELETE of a journal line is refused', $$DELETE FROM journal_line$$);
SELECT pg_temp.expect_fail('UPDATE of a journal is refused', $$UPDATE journal SET narration = 'edited'$$);
SELECT pg_temp.expect_fail('DELETE of a journal is refused', $$DELETE FROM journal$$);
INSERT INTO audit_log (tenant_id, action, entity) VALUES (1, 'test', 'x');
SELECT pg_temp.expect_fail('UPDATE of the audit trail is refused', $$UPDATE audit_log SET action = 'forged'$$);
SELECT pg_temp.expect_fail('DELETE from the audit trail is refused', $$DELETE FROM audit_log$$);

-- Line shape ------------------------------------------------------------------------------------------------------
INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration) VALUES (1, 1, 'T-SHAPE', '2026-12-13', 'shape');
SELECT pg_temp.expect_fail('a line with both debit and credit is refused',
  $$INSERT INTO journal_line (journal_id, tenant_id, company_id, account_id, debit, credit) SELECT journal_id, 1, 1, 1, 5, 5 FROM journal WHERE doc_no = 'T-SHAPE'$$);
SELECT pg_temp.expect_fail('a line with neither is refused',
  $$INSERT INTO journal_line (journal_id, tenant_id, company_id, account_id, debit, credit) SELECT journal_id, 1, 1, 1, 0, 0 FROM journal WHERE doc_no = 'T-SHAPE'$$);
SELECT pg_temp.expect_fail('a negative amount is refused',
  $$INSERT INTO journal_line (journal_id, tenant_id, company_id, account_id, debit, credit) SELECT journal_id, 1, 1, 1, -5, 0 FROM journal WHERE doc_no = 'T-SHAPE'$$);

-- Reversal needs a reason ---------------------------------------------------------------------------------------
SELECT pg_temp.expect_fail('a reversal without a reason is refused',
  $$INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration, reverses_id) SELECT 1, 1, 'T-REV', '2026-12-13', 'rev', journal_id FROM journal WHERE doc_no = 'T-OK'$$);
SELECT pg_temp.expect_ok('a reversal with a reason is accepted',
  $$INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration, reverses_id, reversal_reason) SELECT 1, 1, 'T-REV2', '2026-12-13', 'rev', journal_id, 'returned' FROM journal WHERE doc_no = 'T-OK'$$);

-- Closed period -------------------------------------------------------------------------------------------------
INSERT INTO period (tenant_id, company_id, starts_on, ends_on, closed) VALUES (1, 1, '2026-04-01', '2026-04-30', TRUE);
SELECT pg_temp.expect_fail('posting into a closed period is refused',
  $$INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration) VALUES (1, 1, 'T-CLOSED', '2026-04-15', 'late')$$);
SELECT pg_temp.expect_ok('posting outside it is accepted',
  $$INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration) VALUES (1, 1, 'T-OPEN', '2026-05-15', 'fine')$$);

-- Numbering and idempotency ---------------------------------------------------------------------------------
SELECT pg_temp.expect_fail('a duplicate document number is refused',
  $$INSERT INTO journal (tenant_id, company_id, doc_no, posted_on, narration) VALUES (1, 1, 'T-OK', '2026-12-13', 'dup')$$);

-- Inventory ---------------------------------------------------------------------------------------------------------
INSERT INTO product (tenant_id, company_id, sku, name, category_id) VALUES (1, 1, 'P1', 'Test tablet', 1);
SELECT pg_temp.expect_fail('a batch expiring on its receipt day is refused',
  $$INSERT INTO batch (tenant_id, company_id, product_id, lot_no, expiry_on, mrp, purchase_rate, received_on) SELECT 1,1,product_id,'L0','2026-12-13',100,50,'2026-12-13' FROM product WHERE sku='P1'$$);
SELECT pg_temp.expect_ok('a valid batch is accepted',
  $$INSERT INTO batch (tenant_id, company_id, product_id, lot_no, expiry_on, mrp, purchase_rate, received_on) SELECT 1,1,product_id,'L1','2027-06-30',100,50,'2026-12-13' FROM product WHERE sku='P1'$$);
SELECT pg_temp.expect_fail('a duplicate lot for the same product and expiry is refused',
  $$INSERT INTO batch (tenant_id, company_id, product_id, lot_no, expiry_on, mrp, purchase_rate, received_on) SELECT 1,1,product_id,'L1','2027-06-30',100,50,'2026-12-13' FROM product WHERE sku='P1'$$);
SELECT pg_temp.expect_fail('a write-off without a reason is refused',
  $$INSERT INTO stock_move (tenant_id, company_id, warehouse_id, batch_id, product_id, kind, quantity, value, moved_on) SELECT 1,1,1,batch_id,product_id,'write_off',-5,-250,'2026-12-13' FROM batch WHERE lot_no='L1'$$);
SELECT pg_temp.expect_fail('a zero-quantity move is refused',
  $$INSERT INTO stock_move (tenant_id, company_id, warehouse_id, batch_id, product_id, kind, quantity, value, moved_on) SELECT 1,1,1,batch_id,product_id,'receipt',0,0,'2026-12-13' FROM batch WHERE lot_no='L1'$$);
SELECT pg_temp.expect_ok('a receipt and a sale',
  $$INSERT INTO stock_move (tenant_id, company_id, warehouse_id, batch_id, product_id, kind, quantity, value, moved_on)
    SELECT 1,1,1,batch_id,product_id,k.kind,k.q,k.v,'2026-12-13' FROM batch, (VALUES ('receipt',100,5000),('sale',-4,-200)) AS k(kind,q,v) WHERE lot_no='L1'$$);
DO $$ DECLARE h BIGINT; v BIGINT; BEGIN
    SELECT on_hand, value INTO h, v FROM stock_quant WHERE batch_id = (SELECT batch_id FROM batch WHERE lot_no = 'L1');
    IF h <> 96 OR v <> 4800 THEN RAISE EXCEPTION 'FAILED: stock_quant says % / % not 96 / 4800', h, v; END IF;
    RAISE NOTICE 'ok   : the quant is derived from the moves (96 units, 4800 paise)';
END $$;
SELECT pg_temp.expect_fail('UPDATE of a stock move is refused', $$UPDATE stock_move SET quantity = quantity + 1$$);

-- Sales ---------------------------------------------------------------------------------------------------------------
SELECT pg_temp.expect_ok('a sales invoice',
  $$INSERT INTO sales_invoice (tenant_id, company_id, doc_no, invoiced_on, inside_state, lines_total, base, payable, idempotency_key) VALUES (1,1,'SI-T1','2026-12-13',TRUE,100,95,100,'key-1')$$);
SELECT pg_temp.expect_fail('a retried request (same idempotency key) cannot sell twice',
  $$INSERT INTO sales_invoice (tenant_id, company_id, doc_no, invoiced_on, inside_state, lines_total, base, payable, idempotency_key) VALUES (1,1,'SI-T2','2026-12-13',TRUE,100,95,100,'key-1')$$);
SELECT pg_temp.expect_fail('an unknown invoice status is refused',
  $$UPDATE sales_invoice SET status = 'maybe'$$);

-- Returns and purchase figures (migration 0005) -----------------------------------------------------------------------
SELECT pg_temp.expect_ok('a sales return with its key is accepted',
  $$INSERT INTO sales_return (tenant_id, company_id, doc_no, returned_on, invoice_id, reason, refund, round_off, idempotency_key) SELECT 1,1,'SR-T1','2026-12-13',invoice_id,'test',100,0,'rk-1' FROM sales_invoice WHERE doc_no='SI-T1'$$);
SELECT pg_temp.expect_fail('a retried sales return (same idempotency key) cannot return twice',
  $$INSERT INTO sales_return (tenant_id, company_id, doc_no, returned_on, invoice_id, reason, refund, round_off, idempotency_key) SELECT 1,1,'SR-T2','2026-12-13',invoice_id,'test',100,0,'rk-1' FROM sales_invoice WHERE doc_no='SI-T1'$$);
SELECT pg_temp.expect_fail('a sales return without a refund figure is refused',
  $$INSERT INTO sales_return (tenant_id, company_id, doc_no, returned_on, invoice_id, reason, round_off) SELECT 1,1,'SR-T3','2026-12-13',invoice_id,'test',0 FROM sales_invoice WHERE doc_no='SI-T1'$$);
SELECT pg_temp.expect_fail('a return line of zero units is refused',
  $$INSERT INTO sales_return_line (return_id, batch_id, product_id, quantity, payable, base, tax, cost) SELECT r.return_id, b.batch_id, b.product_id, 0, 0, 0, 0, 0 FROM sales_return r, batch b WHERE r.doc_no='SR-T1' AND b.lot_no='L1'$$);
SELECT pg_temp.expect_ok('a return line is accepted',
  $$INSERT INTO sales_return_line (return_id, batch_id, product_id, quantity, payable, base, tax, cost) SELECT r.return_id, b.batch_id, b.product_id, 1, 100, 90, 10, 50 FROM sales_return r, batch b WHERE r.doc_no='SR-T1' AND b.lot_no='L1'$$);
SELECT pg_temp.expect_fail('one batch cannot appear twice in one return',
  $$INSERT INTO sales_return_line (return_id, batch_id, product_id, quantity, payable, base, tax, cost) SELECT r.return_id, b.batch_id, b.product_id, 1, 100, 90, 10, 50 FROM sales_return r, batch b WHERE r.doc_no='SR-T1' AND b.lot_no='L1'$$);
SELECT pg_temp.expect_fail('a goods receipt line without its stored figures is refused',
  $$INSERT INTO goods_receipt_line (receipt_id, batch_id, quantity, rate) SELECT 1, 1, 1, 1$$);

-- Partners -----------------------------------------------------------------------------------------------------------
SELECT pg_temp.expect_fail('archiving a partner without a reason is refused',
  $$INSERT INTO partner (tenant_id, company_id, name, kind, archived) VALUES (1,1,'X','customer',TRUE)$$);
SELECT pg_temp.expect_fail('an unknown partner kind is refused',
  $$INSERT INTO partner (tenant_id, company_id, name, kind) VALUES (1,1,'X','alien')$$);

-- Platform ---------------------------------------------------------------------------------------------------------
SELECT pg_temp.expect_fail('a duplicate login in one tenant is refused',
  $$INSERT INTO app_user (tenant_id, company_id, login, display_name, password_hash) VALUES (1,1,'a','A','h'),(1,1,'a','B','h')$$);
SELECT pg_temp.expect_fail('an idempotency fingerprint cannot queue twice',
  $$INSERT INTO outbox (tenant_id, topic, payload, fingerprint) VALUES (1,'t','{}','f'),(1,'t','{}','f')$$);

-- Seeds that must stay empty ------------------------------------------------------------------------------------
DO $$ BEGIN
    IF (SELECT count(*) FROM tax_rate) <> 0 THEN RAISE EXCEPTION 'FAILED: tax_rate must ship empty (open question Q6)'; END IF;
    IF (SELECT count(*) FROM drug_schedule) <> 0 THEN RAISE EXCEPTION 'FAILED: drug_schedule must ship empty (open question Q2)'; END IF;
    RAISE NOTICE 'ok   : tax_rate and drug_schedule ship empty';
END $$;

ROLLBACK;
\echo ALL DATABASE CHECKS PASSED
