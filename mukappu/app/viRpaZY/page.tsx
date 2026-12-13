// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The counter: find a product, put it in the bill, take the money. The server picks the batches (earliest expiry first), splits the tax,
// rounds the bill and posts the books in one transaction. The total shown here before billing is only an estimate from MRP.
"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, Empty, Field, Icon, Page, SearchBox, Seg, useData, useDebounced, useToast } from "../../components/kURukaL";
import { get, post, P } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { localDate, niceDate, num, rupees, uuid } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type Product = { product_id: number; sku: string; name: string; generic_name: string | null; strength: string | null; dosage_form: string | null; mrp: number; on_hand: number; schedule_code: string | null; next_expiry: string | null; is_drug: boolean };
type Partner = { partner_id: number; name: string; kind: string };
type CartLine = { product: Product; quantity: number };

function Counter() {
  const { t } = useLang();
  const { can, me } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const q = useDebounced(search, 220);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [method, setMethod] = useState<"cash" | "upi" | "card">("cash");
  const [customer, setCustomer] = useState("");
  const [rx, setRx] = useState({ doctor_name: "", doctor_reg_no: "", patient_name: "", patient_address: "", issued_on: localDate() });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [key, setKey] = useState(uuid());
  const products = useData(() => get<{ rows: Product[] }>("/products", { q, limit: 40 }), [q]);
  const customers = useData(() => get<{ rows: Partner[] }>("/partners", { kind: "customer", limit: 100 }), []);
  useEffect(() => { document.title = "nivaqi · POS"; }, []);

  const add = (p: Product) => setCart((c) => {
    const i = c.findIndex((l) => l.product.product_id === p.product_id);
    if (i >= 0) return c.map((l, j) => (j === i ? { ...l, quantity: Math.min(p.on_hand, l.quantity + 1) } : l));
    return [...c, { product: p, quantity: 1 }];
  });
  const setQty = (id: number, qty: number) => setCart((c) => c.map((l) => (l.product.product_id === id ? { ...l, quantity: Math.max(1, Math.min(l.product.on_hand, Math.trunc(qty) || 1)) } : l)));
  const remove = (id: number) => setCart((c) => c.filter((l) => l.product.product_id !== id));
  const estimate = useMemo(() => cart.reduce((s, l) => s + l.quantity * l.product.mrp, 0), [cart]);
  const scheduled = cart.filter((l) => l.product.schedule_code);
  const rxOk = !scheduled.length || (rx.doctor_name.trim() && rx.doctor_reg_no.trim() && rx.patient_name.trim());

  const bill = async () => {
    setBusy(true); setError("");
    try {
      const body: Record<string, unknown> = { lines: cart.map((l) => ({ product_id: l.product.product_id, quantity: l.quantity })), payment: method, idempotency_key: key };
      if (customer) body.customer_id = Number(customer);
      if (scheduled.length) body.prescription = { ...rx, patient_address: rx.patient_address || "—", product_ids: scheduled.map((l) => l.product.product_id) };
      const r = await post<{ invoice_id: number; document_no: string; payable: number }>("/sales/invoices", body);
      toast(t(`விலைப்பட்டியல் ${r.document_no} — ${rupees(r.payable)}`, `Invoice ${r.document_no} — ${rupees(r.payable)}`), "ok");
      setKey(uuid()); setCart([]);
      router.push(`/viRpaZY/vilYppattiyal/?kuRi=${r.invoice_id}`);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };

  if (!can(P.saleCreate)) return <Alert tone="warn">{t("இந்த பணிக்கு உங்களுக்கு அனுமதி இல்லை", "You do not have permission to make sales")}</Alert>;
  return (
    <Page title={t("கவுண்டர் விற்பனை", "Counter sale")} subtitle={t("பொருளைத் தேடி சேர்க்கவும் — காலாவதி நெருங்கும் தொகுதி முதலில் விற்கப்படும்", "Search, tap to add — the earliest-expiry batch is billed first")}>
      <div className="pos">
        <div className="col">
          <SearchBox value={search} onChange={setSearch} placeholder={t("பெயர், SKU, பார்கோடு அல்லது மூலக்கூறு…", "Name, SKU, barcode or generic name…")} />
          {products.error && <Alert>{products.error}</Alert>}
          <div className="productgrid">
            {(products.data?.rows ?? []).map((p) => (
              <button key={p.product_id} className="product" disabled={p.on_hand <= 0} onClick={() => add(p)}>
                <b>{p.name}</b>
                <span className="small muted">{[p.generic_name, p.strength, p.dosage_form].filter(Boolean).join(" · ") || p.sku}</span>
                <span className="row" style={{ gap: ".4rem" }}><span className="price">{rupees(p.mrp)}</span>
                  {p.on_hand <= 0 ? <Badge tone="bad">{t("இருப்பில்லை", "Out")}</Badge> : <Badge tone={p.on_hand < 20 ? "warn" : "ok"}>{num(p.on_hand)}</Badge>}
                  {p.schedule_code && <Badge tone="info">Rx</Badge>}</span>
                {p.next_expiry && <span className="small muted">{t("காலாவதி", "Exp")} {niceDate(p.next_expiry)}</span>}
              </button>))}
          </div>
          {!products.loading && !(products.data?.rows ?? []).length && <Empty>{t("பொருள் இல்லை", "No product matches")}</Empty>}
        </div>

        <Card className="cart" title={t("பில்", "Bill")} actions={cart.length > 0 && <button className="btn ghost sm" onClick={() => setCart([])}>{t("அழி", "Clear")}</button>}>
          {!cart.length ? <Empty icon="cart">{t("பொருள்களை தொட்டு சேர்க்கவும்", "Tap a product to add it")}</Empty> :
            cart.map((l) => (
              <div className="cartline" key={l.product.product_id}>
                <div><b>{l.product.name}</b> {l.product.schedule_code && <Badge tone="info">Rx</Badge>}<div className="small muted">{rupees(l.product.mrp)} × {l.quantity}</div></div>
                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <div className="stepper"><button onClick={() => setQty(l.product.product_id, l.quantity - 1)} aria-label="−">−</button>
                    <input value={l.quantity} inputMode="numeric" onChange={(e) => setQty(l.product.product_id, Number(e.target.value))} aria-label={t("எண்ணிக்கை", "Quantity")} />
                    <button onClick={() => setQty(l.product.product_id, l.quantity + 1)} aria-label="+">+</button></div>
                  <button className="btn ghost sm" onClick={() => remove(l.product.product_id)} aria-label="remove"><Icon name="trash" size={16} /></button>
                </div>
              </div>))}
          {cart.length > 0 && <>
            <div className="totalbar"><span className="muted">{t("மதிப்பீடு (MRP)", "Estimate (MRP)")}</span><b>{rupees(estimate)}</b></div>
            <div className="small muted" style={{ marginBottom: ".8rem" }}>{t("இறுதித் தொகை, வரி, தள்ளுபடி — சர்வர் கணக்கிடும்", "Final amount, tax and rounding are worked out by the server")}</div>
            <div className="col">
              <Field label={t("பணம் செலுத்தும் முறை", "Payment")}><div className="paygrid">{(["cash", "upi", "card"] as const).map((m) => <button key={m} className={method === m ? "on" : ""} onClick={() => setMethod(m)}>{m === "cash" ? t("ரொக்கம்", "Cash") : m === "upi" ? "UPI" : t("அட்டை", "Card")}</button>)}</div></Field>
              <Field label={t("வாடிக்கையாளர் (விருப்பம்)", "Customer (optional)")}>
                <select value={customer} onChange={(e) => setCustomer(e.target.value)}><option value="">{t("நேரடி வாடிக்கை", "Walk-in")}</option>{(customers.data?.rows ?? []).map((c) => <option key={c.partner_id} value={c.partner_id}>{c.name}</option>)}</select></Field>
              {scheduled.length > 0 && <div className="alert info"><b>{t("மருந்துச்சீட்டு தேவை", "Prescription required")}</b>
                <div className="small">{scheduled.map((l) => l.product.name).join(", ")}</div>
                <div className="col" style={{ marginTop: ".6rem" }}>
                  <Field label={t("மருத்துவர் பெயர்", "Doctor name")} required><input value={rx.doctor_name} onChange={(e) => setRx({ ...rx, doctor_name: e.target.value })} /></Field>
                  <Field label={t("மருத்துவர் பதிவு எண்", "Doctor registration no.")} required><input value={rx.doctor_reg_no} onChange={(e) => setRx({ ...rx, doctor_reg_no: e.target.value })} /></Field>
                  <Field label={t("நோயாளி பெயர்", "Patient name")} required><input value={rx.patient_name} onChange={(e) => setRx({ ...rx, patient_name: e.target.value })} /></Field>
                  <Field label={t("நோயாளி முகவரி", "Patient address")}><input value={rx.patient_address} onChange={(e) => setRx({ ...rx, patient_address: e.target.value })} /></Field>
                  <Field label={t("சீட்டு நாள்", "Prescription date")}><input type="date" value={rx.issued_on} max={me?.today} onChange={(e) => setRx({ ...rx, issued_on: e.target.value })} /></Field></div></div>}
              {error && <Alert>{error}</Alert>}
              <button className="btn primary lg block" disabled={busy || !rxOk} onClick={bill}>{busy ? "…" : t("பில் செய்", "Bill & print")}</button>
            </div></>}
        </Card>
      </div>
    </Page>
  );
}
export default function Page_() { return <Shell><Counter /></Shell>; }
