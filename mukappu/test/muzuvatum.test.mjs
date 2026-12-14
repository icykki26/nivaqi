// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// End-to-end checks through the web server, exactly as the screens call it (same name translation, same routes), against the DEMO company.
//   1. start the demo:   powershell -File tODakku.ps1
//   2. run:              npm test            (NIVAQI_URL=http://127.0.0.1:3000 by default)
// It WRITES to the demo database (a product, a vendor, a bill, a sale, users...), with names that cannot collide; reload with  tODakku.ps1 -Reset  afterwards.
// Sign-in is rate limited to NIVAQI_RATE_AUTH per minute per address (the demo launcher sets 60); a default server allows 10, and this file uses about 9.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { E2W, W2E } from "../lib/peyarkaL.ts";

const BASE = process.env.NIVAQI_URL ?? "http://127.0.0.1:3000";
const toWire = (v) => (Array.isArray(v) ? v.map(toWire) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [E2W[k] ?? k, toWire(x)])) : v);
const fromWire = (v) => (Array.isArray(v) ? v.map(fromWire) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [W2E[k] ?? k, fromWire(x)])) : v);
async function call(method, path, { body, query, token } = {}) {
  const q = query ? "?" + new URLSearchParams(Object.entries(query).map(([k, v]) => [E2W[k] ?? k, String(v)])) : "";
  const res = await fetch(`${BASE}/api/v1${path}${q}`, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(toWire(body)) });
  return { status: res.status, body: fromWire(await res.json().catch(() => ({}))) };
}
const login = async (u, p) => call("POST", "/auth/login", { body: { login: u, password: p } });
const run = randomUUID().slice(0, 6);

let admin, today, vendorId, productId, billId, batchId, invoiceId;

test("the front end and its security headers", async () => {
  for (const p of ["/uLnuzaivu/", "/", "/viRpaZY/", "/koLmuqal/", "/carakku/", "/marunqakam/", "/kaNakkiyal/", "/aRikkYkaL/", "/paNtam/", "/pawkALikaL/", "/amaippu/"]) {
    const r = await fetch(BASE + p); assert.equal(r.status, 200, p);
    assert.match(r.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/, p);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff"); assert.equal(r.headers.get("x-frame-options"), "DENY");
  }
  assert.equal((await fetch(BASE + "/healthz")).status, 200);
  assert.equal((await fetch(BASE + "/..%2f..%2fpackage.json")).status === 200, false, "no path traversal");
  assert.equal((await fetch(BASE + "/", { method: "PUT" })).status, 405);
});

test("sign-in", async () => {
  const r = await login("admin", "admin123"); assert.equal(r.status, 200); admin = r.body.token; assert.ok(admin);
  assert.equal((await login("admin", "wrong")).status, 401);
  assert.equal((await call("GET", "/dashboard")).status, 401, "no token");
  assert.equal((await call("GET", "/dashboard", { token: admin + "x" })).status, 401, "a damaged token");
  const me = await call("GET", "/me", { token: admin }); today = me.body.today; assert.equal(me.body.user.login, "admin"); assert.ok(Array.isArray(me.body.perms) && me.body.perms.includes("*"), "the screens read me.perms");
  assert.ok(Array.isArray(r.body.perms), "and the sign-in reply carries it too");
});

test("masters: a vendor with a licence and a drug", async () => {
  let r = await call("POST", "/partners", { token: admin, body: { name: `E2E vendor ${run}`, kind: "vendor", state_code: "33", gstin: "33ABCDE1234F1Z5", drug_licence_no: "TN-DL-E2E", drug_licence_to: "2035-12-31", credit_limit: 0 } });
  assert.equal(r.status, 201, JSON.stringify(r.body)); vendorId = r.body.partner_id;
  r = await call("POST", "/products", { token: admin, body: { sku: `E2E-${run}`, name: `E2E syrup ${run}`, hsn: "DEMO-12", reorder_level: 5, allow_loose: true, drug: { composition: "Testamol", strength: "100 mg", dosage_form: "syrup", generic_name: "Testamol" } } });
  assert.equal(r.status, 201, JSON.stringify(r.body)); productId = r.body.product_id;
  assert.equal((await call("POST", "/products", { token: admin, body: { sku: `E2E-${run}`, name: "again", hsn: "DEMO-12" } })).status, 409, "the same SKU twice");
  assert.equal((await call("POST", "/products", { token: admin, body: { sku: `X-${run}`, name: "no tax", hsn: "NO-SUCH-CODE" } })).status, 422, "a code with no tax rate");
});

test("purchase: bill, part and full payment, a replayed payment, a return", async () => {
  let r = await call("POST", "/purchases/bills", { token: admin, body: { vendor_id: vendorId, vendor_ref: `E2E-${run}`, billed_on: today, lines: [{ product_id: productId, lot_no: `L-${run}`, expiry_on: "2029-12-31", quantity: 100, free_quantity: 10, rate: 5000, mrp: 8000 }] } });
  assert.equal(r.status, 200, JSON.stringify(r.body)); billId = r.body.bill_id;
  let d = await call("GET", `/purchases/bills/${billId}`, { token: admin });
  assert.equal(d.body.lines[0].on_hand, 110); assert.equal(d.body.outstanding, d.body.bill.total); batchId = d.body.lines[0].batch_id;
  const total = d.body.bill.total;
  const p1 = await call("POST", "/purchases/payments", { token: admin, body: { bill_id: billId, amount: 100000, method: "bank", reference: "UTR1", idempotency_key: `pay1-${run}` } }); assert.equal(p1.status, 201);
  const p1b = await call("POST", "/purchases/payments", { token: admin, body: { bill_id: billId, amount: 100000, method: "bank", reference: "UTR1", idempotency_key: `pay1-${run}` } });
  d = await call("GET", `/purchases/bills/${billId}`, { token: admin }); assert.equal(d.body.outstanding, total - 100000, "a replay is not paid twice");
  assert.equal((await call("POST", "/purchases/payments", { token: admin, body: { bill_id: billId, amount: total, method: "bank" } })).status, 409, "more than is owed");
  assert.equal((await call("POST", "/purchases/payments", { token: admin, body: { bill_id: billId, amount: d.body.outstanding, method: "cash", idempotency_key: `pay2-${run}` } })).status, 201);
  d = await call("GET", `/purchases/bills/${billId}`, { token: admin }); assert.equal(d.body.outstanding, 0);
  assert.equal((await call("POST", "/purchases/returns", { token: admin, body: { bill_id: billId, lines: [{ batch_id: batchId, quantity: 5 }], reason: "damaged", idempotency_key: `pr-${run}` } })).status, 200);
});

test("sale: bill, replay, oversell, bad method, return, over-return", async () => {
  const k = `sale-${run}`;
  let r = await call("POST", "/sales/invoices", { token: admin, body: { lines: [{ product_id: productId, quantity: 4 }], payment: "upi", idempotency_key: k } }); assert.equal(r.status, 200, JSON.stringify(r.body)); invoiceId = r.body.invoice_id;
  assert.equal((await call("POST", "/sales/invoices", { token: admin, body: { lines: [{ product_id: productId, quantity: 4 }], payment: "upi", idempotency_key: k } })).body.invoice_id, invoiceId, "a replay is the same invoice");
  assert.ok([409, 422].includes((await call("POST", "/sales/invoices", { token: admin, body: { lines: [{ product_id: productId, quantity: 100000 }], payment: "cash" } })).status), "oversell refused");
  assert.equal((await call("POST", "/sales/invoices", { token: admin, body: { lines: [{ product_id: productId, quantity: 1 }], payment: "bitcoin" } })).status, 400);
  const inv = await call("GET", `/sales/invoices/${invoiceId}`, { token: admin }); assert.equal(inv.body.lines[0].quantity, 4);
  assert.equal((await call("POST", "/sales/returns", { token: admin, body: { invoice_id: invoiceId, lines: [{ batch_id: inv.body.lines[0].batch_id, quantity: 1 }], reason: "e2e", payment: "upi", idempotency_key: `ret-${run}` } })).status, 200);
  assert.ok([409, 422].includes((await call("POST", "/sales/returns", { token: admin, body: { invoice_id: invoiceId, lines: [{ batch_id: inv.body.lines[0].batch_id, quantity: 9 }], reason: "too many", payment: "upi" } })).status), "over-return refused");
});

test("stock write-off and a manual journal", async () => {
  assert.equal((await call("POST", "/stock/write-off", { token: admin, body: { batch_id: batchId, quantity: 2, reason: "broken", idempotency_key: `wo-${run}` } })).status, 201);
  assert.equal((await call("POST", "/accounting/journal", { token: admin, body: { date: today, narration: `E2E ${run}`, lines: [{ account_code: "5100", debit: 100000, credit: 0 }, { account_code: "1000", debit: 0, credit: 100000 }], idempotency_key: `j-${run}` } })).status, 201);
  assert.ok([400, 422].includes((await call("POST", "/accounting/journal", { token: admin, body: { date: today, narration: "unbalanced", lines: [{ account_code: "5100", debit: 100, credit: 0 }, { account_code: "1000", debit: 0, credit: 99 }] } })).status));
});

test("permissions follow the role", async () => {
  const ph = (await login("pharmacist", "pharma123")).body.token, ac = (await login("accountant", "books123")).body.token;
  assert.equal((await call("POST", "/accounting/journal", { token: ph, body: { date: today, narration: "x", lines: [] } })).status, 403);
  assert.equal((await call("GET", "/users", { token: ph })).status, 403, "a pharmacist cannot list users");
  assert.equal((await call("POST", "/tax-rates", { token: ph, body: {} })).status, 403, "or change tax rates");
  assert.equal((await call("GET", "/sales/invoices", { token: ph, query: { limit: 1 } })).status, 200);
  assert.equal((await call("POST", "/sales/invoices", { token: ac, body: { lines: [{ product_id: productId, quantity: 1 }], payment: "cash" } })).status, 403, "an accountant cannot sell");
  assert.equal((await call("GET", "/reports/trial-balance", { token: ac })).body.balanced, true);
});

test("users: add, change role, switch off (the token stops at once), reset, change own password", async () => {
  const login_ = `e2e${run}`;
  assert.equal((await call("POST", "/users", { token: admin, body: { login: login_, display_name: "E2E User", password: "short", role: "marunqALar" } })).status, 422, "a short password");
  let r = await call("POST", "/users", { token: admin, body: { login: login_, display_name: "E2E User", password: "first-long-password", role: "marunqALar" } }); assert.equal(r.status, 201); const uid = r.body.user_id;
  assert.equal((await call("POST", "/users", { token: admin, body: { login: login_, display_name: "Again", password: "first-long-password", role: "marunqALar" } })).status, 409);
  const tok = (await login(login_, "first-long-password")).body.token; assert.ok(tok);
  assert.equal((await call("GET", "/accounting/accounts", { token: tok })).status, 403);
  assert.equal((await call("POST", "/users/update", { body: { user_id: uid, role: "kaNakkALar" }, token: admin })).status, 200);
  assert.equal((await call("GET", "/accounting/accounts", { token: tok })).status, 200, "the same token has the new role at once");
  assert.equal((await call("POST", "/users/update", { body: { user_id: uid, active: false }, token: admin })).status, 200);
  assert.equal((await call("GET", "/dashboard", { token: tok })).status, 401, "a switched-off user's token stops at once");
  assert.equal((await login(login_, "first-long-password")).status, 401);
  assert.equal((await call("POST", "/users/update", { body: { user_id: uid, active: true, password: "second-long-password" }, token: admin })).status, 200);
  const tok2 = (await login(login_, "second-long-password")).body.token; assert.ok(tok2);
  assert.equal((await call("POST", "/auth/password", { token: tok2, body: { current_password: "nope", new_password: "third-long-password" } })).status, 403);
  assert.equal((await call("POST", "/auth/password", { token: tok2, body: { current_password: "second-long-password", new_password: "short" } })).status, 422);
  assert.equal((await call("POST", "/auth/password", { token: tok2, body: { current_password: "second-long-password", new_password: "third-long-password" } })).status, 200);
  assert.equal((await login(login_, "third-long-password")).status, 200);
  const adminUser = (await call("GET", "/users", { token: admin })).body.rows.find((u) => u.login === "admin");
  assert.equal((await call("POST", "/users/update", { body: { user_id: adminUser.user_id, active: false }, token: admin })).status, 409, "nobody switches themselves off");
});

test("tax rates and drug schedules entered by the owner", async () => {
  const code = `T-${run}`;
  assert.equal((await call("POST", "/tax-rates", { token: admin, body: { hsn: code, rate_text: "abc", effective_from: today, source: "n1", verified: false } })).status, 422);
  const r = await call("POST", "/tax-rates", { token: admin, body: { hsn: code, rate_text: "12", effective_from: today, source: "notification 1", verified: false } }); assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal((await call("POST", "/tax-rates", { token: admin, body: { hsn: code, rate_text: "18", effective_from: today, source: "notification 2", verified: false } })).status, 409, "same start date");
  assert.equal((await call("POST", "/tax-rates/verify", { token: admin, body: { tax_rate_id: r.body.tax_rate_id, verified: true, source: "short" } })).status, 422, "verified needs a source");
  assert.equal((await call("POST", "/tax-rates/verify", { token: admin, body: { tax_rate_id: r.body.tax_rate_id, verified: true, source: "checked against notification 1 of the council" } })).status, 200);
  assert.ok((await call("GET", "/tax-rates", { token: admin })).body.rows.some((x) => x.hsn === code && x.verified));
  const s = await call("POST", "/schedules", { token: admin, body: { code: `S-${run}`, requires_prescription: true, register_required: true, effective_from: today, source: "rule 1", verified: false } }); assert.equal(s.status, 201);
  assert.equal((await call("POST", "/schedules", { token: admin, body: { code: `S-${run}`, requires_prescription: true, register_required: true, effective_from: today, source: "rule 1", verified: false } })).status, 409);
});

test("the books agree after all of it", async () => {
  const tb = (await call("GET", "/reports/trial-balance", { token: admin })).body; assert.equal(tb.balanced, true); assert.equal(tb.total_debit, tb.total_credit);
  assert.equal((await call("GET", "/reports/stock-valuation", { token: admin })).body.reconciles, true, "stock agrees with the ledger");
  assert.equal((await call("GET", "/reports/balance-sheet", { token: admin })).body.balanced, true);
  const range = { from: "2026-01-01", to: today };
  for (const [p, q] of [["/sales/invoices"], ["/purchases/bills"], ["/accounting/journal"], ["/products"], ["/partners"], ["/batches", { product_id: productId }], ["/units"], ["/stock/expiring"], ["/pharmacy/schedules"], ["/pharmacy/prescriptions"], ["/pharmacy/substitutes", { product_id: productId }], ["/reports/schedule-register", range], ["/reports/income-statement", range], ["/accounting/accounts"], ["/accounting/accounts/1000/statement", range], ["/users"], ["/roles"], ["/tax-rates"], ["/dashboard"]]) {
    const r = await call("GET", p, { token: admin, query: q }); assert.equal(r.status, 200, `${p}: ${JSON.stringify(r.body).slice(0, 200)}`);
  }
});
