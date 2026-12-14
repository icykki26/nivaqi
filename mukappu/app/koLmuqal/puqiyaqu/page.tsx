// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// A purchase bill: the vendor, then one row per batch received. Tax is split by the server from the two state codes; a printed total, if given, must match.
"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "../../../components/kuTu";
import { Alert, Card, Field, Icon, Page, useData, useToast } from "../../../components/kURukaL";
import { get, post, P } from "../../../lib/aNukkam";
import { useLang } from "../../../lib/mozi";
import { addDays, localDate, paiseText, rupees, toPaise } from "../../../lib/paNam";
import { useAuth } from "../../../lib/uLnuzaivu";

type Row = { product_id: string; lot_no: string; expiry_on: string; quantity: string; free_quantity: string; rate: string; mrp: string };
const blank = (): Row => ({ product_id: "", lot_no: "", expiry_on: addDays(localDate(), 540), quantity: "", free_quantity: "", rate: "", mrp: "" });

function NewBill() {
  const { t } = useLang();
  const { can, me } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const vendors = useData(() => get<{ rows: { partner_id: number; name: string }[] }>("/partners", { kind: "vendor", limit: 100 }), []);
  const products = useData(() => get<{ rows: { product_id: number; name: string; sku: string; mrp: number }[] }>("/products", { limit: 100 }), []);
  const [vendor, setVendor] = useState(""); const [ref, setRef] = useState(""); const [date, setDate] = useState(localDate());
  const [printed, setPrinted] = useState("");
  const [rows, setRows] = useState<Row[]>([blank()]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const set = (i: number, k: keyof Row, v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const pick = (i: number, id: string) => { const p = products.data?.rows.find((x) => String(x.product_id) === id); setRows((r) => r.map((x, j) => (j === i ? { ...x, product_id: id, mrp: p && !x.mrp ? paiseText(p.mrp) : x.mrp } : x))); };
  if (!can(P.purchaseCreate)) return <Alert tone="warn">{t("அனுமதி இல்லை", "You do not have permission to enter purchases")}</Alert>;

  const save = async () => {
    setError("");
    const lines = [];
    for (const [i, r] of rows.entries()) {
      const rate = toPaise(r.rate), mrp = toPaise(r.mrp), qty = Number(r.quantity), free = Number(r.free_quantity || 0);
      if (!r.product_id || !r.lot_no.trim() || !Number.isInteger(qty) || qty <= 0 || rate === null || mrp === null || !Number.isInteger(free) || free < 0) { setError(t(`வரி ${i + 1}: பொருள், தொகுதி எண், எண்ணிக்கை, விலை, MRP தேவை`, `Row ${i + 1}: product, batch no., quantity, rate and MRP are required`)); return; }
      lines.push({ product_id: Number(r.product_id), lot_no: r.lot_no.trim(), expiry_on: r.expiry_on, quantity: qty, free_quantity: free, rate, mrp });
    }
    if (!vendor || !ref.trim()) { setError(t("விற்பனையாளர் மற்றும் பில் எண் தேவை", "Vendor and the vendor's bill number are required")); return; }
    const body: Record<string, unknown> = { vendor_id: Number(vendor), vendor_ref: ref.trim(), billed_on: date, lines };
    if (printed.trim()) { const p = toPaise(printed); if (p === null) { setError(t("அச்சிட்ட மொத்தம் தவறு", "The printed total is not a valid amount")); return; } body.bill_total = p; }
    setBusy(true);
    try {
      const r = await post<{ bill_id: number; bill_no: string; total: number }>("/purchases/bills", body);
      toast(t(`பில் ${r.bill_no} பதிவானது`, `Bill ${r.bill_no} recorded`), "ok");
      router.push(`/koLmuqal/pattiyal/?kuRi=${r.bill_id}`);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  return (
    <Page title={t("புதிய கொள்முதல் பில்", "New purchase bill")} subtitle={t("பெற்ற பொருள்களின் தொகுதிகளை உள்ளிடுக — சரக்கும் கணக்கும் தானாக ஏறும்", "Enter the batches received — stock and the books update together")}>
      <Card>
        <div className="grid g4">
          <Field label={t("விற்பனையாளர்", "Vendor")} required><select value={vendor} onChange={(e) => setVendor(e.target.value)}><option value="">—</option>{(vendors.data?.rows ?? []).map((v) => <option key={v.partner_id} value={v.partner_id}>{v.name}</option>)}</select></Field>
          <Field label={t("விற்பனையாளர் பில் எண்", "Vendor bill no.")} required><input value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
          <Field label={t("பில் நாள்", "Bill date")}><input type="date" value={date} max={me?.today} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label={t("அச்சிட்ட மொத்தம் (சரிபார்க்க)", "Printed total (to verify)")} hint={t("விருப்பம்", "optional, e.g. 3360.00")}><input value={printed} onChange={(e) => setPrinted(e.target.value)} inputMode="decimal" /></Field>
        </div>
      </Card>
      <Card title={t("வரிசைகள்", "Batches received")} flush className="" actions={<button className="btn sm" onClick={() => setRows([...rows, blank()])}><Icon name="plus" size={14} />{t("வரி சேர்", "Add row")}</button>}>
        <div className="tablewrap"><table><thead><tr><th>{t("பொருள்", "Product")}</th><th>{t("தொகுதி எண்", "Batch no.")}</th><th>{t("காலாவதி", "Expiry")}</th><th className="num">{t("எண்ணிக்கை", "Qty")}</th><th className="num">{t("இலவசம்", "Free")}</th><th className="num">{t("விலை (₹/அலகு)", "Rate ₹/unit")}</th><th className="num">MRP ₹</th><th /></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>
            <td style={{ minWidth: 220 }}><select aria-label={t("பொருள்", "Product")} value={r.product_id} onChange={(e) => pick(i, e.target.value)}><option value="">—</option>{(products.data?.rows ?? []).map((p) => <option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></td>
            <td><input aria-label={t("தொகுதி எண்", "Batch no.")} value={r.lot_no} onChange={(e) => set(i, "lot_no", e.target.value)} style={{ minWidth: 110 }} /></td>
            <td><input aria-label={t("காலாவதி", "Expiry")} type="date" value={r.expiry_on} onChange={(e) => set(i, "expiry_on", e.target.value)} /></td>
            <td className="num"><input aria-label={t("எண்ணிக்கை", "Qty")} className="inline" inputMode="numeric" value={r.quantity} onChange={(e) => set(i, "quantity", e.target.value)} /></td>
            <td className="num"><input aria-label={t("இலவசம்", "Free")} className="inline" inputMode="numeric" value={r.free_quantity} onChange={(e) => set(i, "free_quantity", e.target.value)} /></td>
            <td className="num"><input aria-label={t("விலை", "Rate")} className="inline" inputMode="decimal" value={r.rate} onChange={(e) => set(i, "rate", e.target.value)} /></td>
            <td className="num"><input aria-label="MRP" className="inline" inputMode="decimal" value={r.mrp} onChange={(e) => set(i, "mrp", e.target.value)} /></td>
            <td>{rows.length > 1 && <button className="btn ghost sm" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="remove"><Icon name="trash" size={16} /></button>}</td></tr>)}</tbody></table></div>
      </Card>
      {error && <div style={{ marginTop: "1rem" }}><Alert>{error}</Alert></div>}
      <div className="row" style={{ marginTop: "1rem" }}><button className="btn primary lg" disabled={busy} onClick={save}>{busy ? "…" : t("பில் பதிவு செய்", "Save purchase bill")}</button>
        <span className="muted small">{t("வரி கணக்கு சர்வரால் செய்யப்படும்", "Tax and total are calculated by the server")}{rows[0]?.rate && toPaise(rows[0].rate) !== null ? ` · ${rupees(toPaise(rows[0].rate) ?? 0)}` : ""}</span></div>
    </Page>
  );
}
export default function Pg() { return <Shell><NewBill /></Shell>; }
