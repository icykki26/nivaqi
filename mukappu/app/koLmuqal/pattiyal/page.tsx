// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// One purchase bill: lines, payments, and dialogs to pay the vendor or return goods.
"use client";
import Link from "next/link";
import { useState } from "react";
import { Shell } from "../../../components/kuTu";
import { Alert, Badge, Card, Dialog, Field, Icon, Loading, Page, Table, useData, useToast } from "../../../components/kURukaL";
import { get, post, P } from "../../../lib/aNukkam";
import { useLang } from "../../../lib/mozi";
import { niceDate, num, paiseText, rupees, toPaise, uuid } from "../../../lib/paNam";
import { useParam } from "../../../lib/vinA";
import { useAuth } from "../../../lib/uLnuzaivu";

type Line = { batch_id: number; product: string; sku: string; lot_no: string; expiry_on: string; quantity: number; free_quantity: number; returned: number; on_hand: number; rate: number; mrp: number; base: number; tax_rate_text: string; tax: number };
type Detail = { bill: { bill_id: number; document_no: string; vendor: string; vendor_ref: string; billed_on: string; base: number; tax_central: number; tax_state: number; tax_integrated: number; total: number; paid: number; returned: number; status: string };
  outstanding: number; lines: Line[]; payments: { payment_id: number; document_no: string; paid_on: string; method: string; amount: number; reference: string }[]; returns: { return_id: number; document_no: string; returned_on: string; reason: string }[] };

function BillView() {
  const { t } = useLang();
  const { can } = useAuth();
  const { toast } = useToast();
  const id = useParam("kuRi");
  const { data, error, loading, reload } = useData(() => (id ? get<Detail>(`/purchases/bills/${id}`) : Promise.resolve(null)), [id]);
  const [payOpen, setPayOpen] = useState(false); const [retOpen, setRetOpen] = useState(false);
  const [amount, setAmount] = useState(""); const [method, setMethod] = useState("bank"); const [ref, setRef] = useState("");
  const [qty, setQty] = useState<Record<number, number>>({}); const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  if (id === undefined || (loading && !data)) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Alert tone="warn">{t("பில் தேர்ந்தெடுக்கப்படவில்லை", "No bill selected")}</Alert>;
  const b = data.bill;
  const pay = async () => {
    const p = toPaise(amount); if (p === null || p <= 0) { setErr(t("தொகை தவறு", "Enter a valid amount")); return; }
    setBusy(true); setErr("");
    try { const r = await post<{ document_no: string }>("/purchases/payments", { bill_id: b.bill_id, amount: p, method, reference: ref, idempotency_key: uuid() }); toast(t(`செலுத்தல் ${r.document_no}`, `Payment ${r.document_no} recorded`), "ok"); setPayOpen(false); setAmount(""); setBusy(false); reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  const doReturn = async () => {
    setBusy(true); setErr("");
    try {
      const lines = Object.entries(qty).filter(([, q]) => q > 0).map(([bid, q]) => ({ batch_id: Number(bid), quantity: q }));
      const r = await post<{ document_no: string }>("/purchases/returns", { bill_id: b.bill_id, lines, reason: reason || t("விற்பனையாளருக்கு திருப்பம்", "Returned to vendor"), idempotency_key: uuid() });
      toast(t(`திருப்பம் ${r.document_no}`, `Return ${r.document_no} recorded`), "ok"); setRetOpen(false); setQty({}); setBusy(false); reload();
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  return (
    <Page title={`${t("கொள்முதல் பில்", "Purchase bill")} ${b.document_no}`} subtitle={`${b.vendor} · ${b.vendor_ref} · ${niceDate(b.billed_on)}`}
      actions={<><Link className="btn" href="/koLmuqal/">← {t("பட்டியல்", "List")}</Link>
        {can(P.paymentCreate) && data.outstanding > 0 && <button className="btn primary" onClick={() => { setPayOpen(true); setAmount(paiseText(data.outstanding)); setErr(""); }}><Icon name="rupee" size={16} />{t("செலுத்து", "Pay vendor")}</button>}
        {can(P.purchaseReturn) && data.lines.some((l) => l.on_hand > 0 && l.quantity - l.returned > 0) && <button className="btn" onClick={() => { setRetOpen(true); setErr(""); }}><Icon name="undo" size={16} />{t("திருப்பம்", "Return goods")}</button>}</>}>
      <div className="grid g4">
        <Card><div className="muted small">{t("மொத்தம்", "Bill total")}</div><b style={{ fontSize: "1.4rem" }}>{rupees(b.total)}</b></Card>
        <Card><div className="muted small">{t("செலுத்தியது", "Paid")}</div><b style={{ fontSize: "1.4rem" }}>{rupees(b.paid)}</b></Card>
        <Card><div className="muted small">{t("பாக்கி", "Outstanding")}</div><b style={{ fontSize: "1.4rem" }} className={data.outstanding > 0 ? "warn" : "ok"}>{rupees(data.outstanding)}</b></Card>
        <Card><div className="muted small">{t("நிலை", "Status")}</div><Badge tone={data.outstanding > 0 ? "warn" : "ok"}>{b.status}</Badge></Card>
      </div>
      <Card title={t("பெற்ற பொருள்கள்", "Items received")} flush className="" >
        <Table rowKey={(l) => l.batch_id} rows={data.lines} cols={[
          { header: t("பொருள்", "Item"), render: (l) => <><b>{l.product}</b><div className="small muted">{l.sku}</div></> }, { header: t("தொகுதி", "Batch"), render: (l) => <><span className="mono">{l.lot_no}</span><div className="small muted">{niceDate(l.expiry_on)}</div></> },
          { header: t("எண்ணிக்கை", "Qty"), num: true, render: (l) => <>{num(l.quantity)}{l.free_quantity > 0 && <span className="small muted"> +{num(l.free_quantity)}</span>}</> }, { header: t("இருப்பு", "On hand"), num: true, render: (l) => num(l.on_hand) },
          { header: t("விலை", "Rate"), num: true, render: (l) => rupees(l.rate) }, { header: t("வரி", "Tax"), num: true, render: (l) => `${l.tax_rate_text}% · ${rupees(l.tax)}` }, { header: t("மதிப்பு", "Value"), num: true, render: (l) => rupees(l.base) }]} />
      </Card>
      <div className="grid g2" style={{ marginTop: "1rem" }}>
        <Card title={t("செலுத்தல்கள்", "Payments")} flush><Table rowKey={(p) => p.payment_id} rows={data.payments} empty={t("இன்னும் செலுத்தவில்லை", "No payments yet")} cols={[{ header: t("எண்", "No."), render: (p) => p.document_no }, { header: t("நாள்", "Date"), render: (p) => niceDate(p.paid_on) }, { header: t("முறை", "Method"), render: (p) => <Badge>{p.method}</Badge> }, { header: t("தொகை", "Amount"), num: true, render: (p) => rupees(p.amount) }]} /></Card>
        <Card title={t("திருப்பங்கள்", "Returns")} flush><Table rowKey={(r) => r.return_id} rows={data.returns} empty={t("திருப்பம் இல்லை", "No returns")} cols={[{ header: t("எண்", "No."), render: (r) => r.document_no }, { header: t("நாள்", "Date"), render: (r) => niceDate(r.returned_on) }, { header: t("காரணம்", "Reason"), render: (r) => r.reason }]} /></Card>
      </div>
      <Dialog open={payOpen} title={t("விற்பனையாளருக்கு செலுத்து", "Pay the vendor")} onClose={() => setPayOpen(false)} footer={<><button className="btn" onClick={() => setPayOpen(false)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy} onClick={pay}>{t("செலுத்து", "Record payment")}</button></>}>
        <div className="col"><Field label={t("தொகை (₹)", "Amount (₹)")} hint={`${t("பாக்கி", "Outstanding")}: ${rupees(data.outstanding)}`}><input value={amount} inputMode="decimal" onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label={t("முறை", "Method")}><select value={method} onChange={(e) => setMethod(e.target.value)}><option value="bank">{t("வங்கி", "Bank")}</option><option value="cash">{t("ரொக்கம்", "Cash")}</option></select></Field>
          <Field label={t("குறிப்பு", "Reference")}><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="UTR / cheque no." /></Field>{err && <Alert>{err}</Alert>}</div>
      </Dialog>
      <Dialog open={retOpen} wide title={t("விற்பனையாளருக்கு திருப்பம்", "Return goods to vendor")} onClose={() => setRetOpen(false)} footer={<><button className="btn" onClick={() => setRetOpen(false)}>{t("மூடு", "Cancel")}</button><button className="btn danger" disabled={busy || !Object.values(qty).some((q) => q > 0)} onClick={doReturn}>{t("திருப்பம் பதிவு செய்", "Record return")}</button></>}>
        <div className="col"><Table rowKey={(l) => l.batch_id} rows={data.lines.filter((l) => l.on_hand > 0)} cols={[{ header: t("பொருள்", "Item"), render: (l) => <>{l.product}<div className="small muted mono">{l.lot_no}</div></> }, { header: t("இருப்பு", "On hand"), num: true, render: (l) => num(l.on_hand) },
          { header: t("திருப்ப", "Return"), num: true, render: (l) => <input className="inline" type="number" min={0} max={Math.min(l.on_hand, l.quantity - l.returned)} value={qty[l.batch_id] ?? 0} onChange={(e) => setQty({ ...qty, [l.batch_id]: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })} /> }]} />
          <Field label={t("காரணம்", "Reason")}><input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>{err && <Alert>{err}</Alert>}</div>
      </Dialog>
    </Page>
  );
}
export default function Pg() { return <Shell><BillView /></Shell>; }
