// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// One invoice: the printable bill, its prescription, its returns, and a return dialog.
"use client";
import Link from "next/link";
import { useState } from "react";
import { Shell } from "../../../components/kuTu";
import { Alert, Badge, Dialog, Field, Icon, Loading, Page, Table, useData, useToast } from "../../../components/kURukaL";
import { get, post, P } from "../../../lib/aNukkam";
import { useLang } from "../../../lib/mozi";
import { niceDate, num, rupees, uuid } from "../../../lib/paNam";
import { useParam } from "../../../lib/vinA";
import { useAuth } from "../../../lib/uLnuzaivu";

type Line = { batch_id: number; product_id: number; product: string; sku: string; lot_no: string; expiry_on: string; quantity: number; returned: number; mrp: number; base: number; tax: number; payable: number; tax_rate_text: string; discount_pct_text: string };
type Detail = {
  invoice: { invoice_id: number; document_no: string; invoiced_on: string; customer: string; status: string; base: number; tax_central: number; tax_state: number; tax_integrated: number; round_off: number; payable: number; inside_state: boolean };
  company: { name: string; state_code: string; drug_licence_no: string | null }; lines: Line[]; tenders: { method: string; amount: number }[];
  prescription: { doctor_name: string; doctor_reg_no: string; patient_name: string; patient_address: string; issued_on: string } | null;
  returns: { return_id: number; document_no: string; returned_on: string; refund: number; reason: string }[];
};

function InvoiceView() {
  const { t } = useLang();
  const { can } = useAuth();
  const { toast } = useToast();
  const id = useParam("kuRi");
  const { data, error, loading, reload } = useData(() => (id ? get<Detail>(`/sales/invoices/${id}`) : Promise.resolve(null)), [id]);
  const [dlg, setDlg] = useState(false);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState("cash");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (id === undefined || (loading && !data)) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Alert tone="warn">{t("விலைப்பட்டியல் தேர்ந்தெடுக்கப்படவில்லை", "No invoice selected")}</Alert>;
  const inv = data.invoice;
  const returnable = data.lines.filter((l) => l.quantity - l.returned > 0);
  const doReturn = async () => {
    setBusy(true); setErr("");
    try {
      const lines = Object.entries(qty).filter(([, q]) => q > 0).map(([b, q]) => ({ batch_id: Number(b), quantity: q }));
      const r = await post<{ document_no: string; refund?: number }>("/sales/returns", { invoice_id: inv.invoice_id, lines, reason: reason || t("வாடிக்கையாளர் திருப்பம்", "Customer return"), payment: method, idempotency_key: uuid() });
      toast(t(`திருப்பம் ${r.document_no} பதிவானது`, `Return ${r.document_no} recorded`), "ok"); setDlg(false); setQty({}); setBusy(false); reload();
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  return (
    <Page title={`${t("விலைப்பட்டியல்", "Invoice")} ${inv.document_no}`} subtitle={niceDate(inv.invoiced_on)}
      actions={<><Link className="btn" href="/viRpaZY/pattiyal/">← {t("பட்டியல்", "List")}</Link><button className="btn" onClick={() => window.print()}><Icon name="print" size={16} />{t("அச்சிடு", "Print")}</button>
        {can(P.saleReturn) && returnable.length > 0 && <button className="btn danger" onClick={() => { setDlg(true); setErr(""); }}><Icon name="undo" size={16} />{t("திருப்பம்", "Return items")}</button>}</>}>
      <div className="invoice">
        <div className="row"><div><h2>{data.company.name}</h2><div className="small muted">{data.company.drug_licence_no ? `${t("மருந்து உரிமம்", "Drug licence")}: ${data.company.drug_licence_no} · ` : ""}{t("மாநிலம்", "State")} {data.company.state_code}</div></div>
          <div className="right" style={{ textAlign: "right" }}><b style={{ fontSize: "1.1rem" }}>{t("வரி விலைப்பட்டியல்", "TAX INVOICE")}</b><div className="mono">{inv.document_no}</div><Badge tone={inv.status === "posted" ? "ok" : "warn"}>{inv.status}</Badge></div></div>
        <div className="meta"><div><span className="muted small">{t("வாடிக்கையாளர்", "Customer")}</span><div><b>{inv.customer || t("நேரடி வாடிக்கை", "Walk-in")}</b></div></div><div><span className="muted small">{t("நாள்", "Date")}</span><div><b>{niceDate(inv.invoiced_on)}</b></div></div>
          <div><span className="muted small">{t("வரி வகை", "Tax")}</span><div><b>{inv.inside_state ? "CGST + SGST" : "IGST"}</b></div></div></div>
        <Table rowKey={(l) => l.batch_id} rows={data.lines} cols={[
          { header: t("பொருள்", "Item"), render: (l) => <><b>{l.product}</b><div className="small muted">{l.sku}</div></> }, { header: t("தொகுதி", "Batch"), render: (l) => <><span className="mono">{l.lot_no}</span><div className="small muted">{niceDate(l.expiry_on)}</div></> },
          { header: t("எண்ணிக்கை", "Qty"), num: true, render: (l) => <>{num(l.quantity)}{l.returned > 0 && <div className="small err">−{num(l.returned)}</div>}</> }, { header: "MRP", num: true, render: (l) => rupees(l.mrp) },
          { header: t("வரி %", "Tax %"), num: true, render: (l) => `${l.tax_rate_text}%` }, { header: t("வரி", "Tax"), num: true, render: (l) => rupees(l.tax) }, { header: t("தொகை", "Amount"), num: true, render: (l) => rupees(l.payable) }]} />
        <div className="totals" style={{ marginTop: "1rem" }}>
          <div><span>{t("வரிக்கு முன்", "Taxable value")}</span><span>{rupees(inv.base)}</span></div>
          {inv.inside_state ? <><div><span>CGST</span><span>{rupees(inv.tax_central)}</span></div><div><span>SGST</span><span>{rupees(inv.tax_state)}</span></div></> : <div><span>IGST</span><span>{rupees(inv.tax_integrated)}</span></div>}
          <div><span>{t("ரவுண்டு", "Round off")}</span><span>{rupees(inv.round_off)}</span></div>
          <div className="grand"><span>{t("மொத்தம்", "Total")}</span><span>{rupees(inv.payable)}</span></div>
          {data.tenders.map((x, i) => <div key={i} className="small muted"><span>{t("செலுத்தியது", "Paid by")} {x.method}</span><span>{rupees(x.amount)}</span></div>)}</div>
        {data.prescription && <div className="alert info" style={{ marginTop: "1rem" }}><b>{t("மருந்துச்சீட்டு", "Prescription")}</b> — {data.prescription.doctor_name} ({data.prescription.doctor_reg_no}) · {t("நோயாளி", "Patient")}: {data.prescription.patient_name}, {data.prescription.patient_address} · {niceDate(data.prescription.issued_on)}</div>}
        {data.returns.length > 0 && <div style={{ marginTop: "1rem" }}><h3>{t("திருப்பங்கள்", "Returns on this invoice")}</h3>{data.returns.map((r) => <div key={r.return_id} className="small">{r.document_no} · {niceDate(r.returned_on)} · {r.reason} · <b>{rupees(r.refund)}</b></div>)}</div>}
        <div className="small muted" style={{ marginTop: "1.2rem" }}>{t("நன்றி! மீண்டும் வருக.", "Thank you. Please visit again.")}</div>
      </div>
      <Dialog open={dlg} title={t("பொருள் திருப்பம்", "Return items")} onClose={() => setDlg(false)} wide footer={<><button className="btn" onClick={() => setDlg(false)}>{t("மூடு", "Cancel")}</button><button className="btn danger" disabled={busy || !Object.values(qty).some((q) => q > 0)} onClick={doReturn}>{t("திருப்பம் பதிவு செய்", "Record return")}</button></>}>
        <div className="col">
          <Table rowKey={(l) => l.batch_id} rows={returnable} cols={[{ header: t("பொருள்", "Item"), render: (l) => <>{l.product}<div className="small muted mono">{l.lot_no}</div></> }, { header: t("வாங்கியது", "Sold"), num: true, render: (l) => num(l.quantity) },
            { header: t("ஏற்கனவே திருப்பியது", "Returned"), num: true, render: (l) => num(l.returned) },
            { header: t("இப்போது திருப்ப", "Return now"), num: true, render: (l) => <input className="inline" type="number" min={0} max={l.quantity - l.returned} value={qty[l.batch_id] ?? 0} onChange={(e) => setQty({ ...qty, [l.batch_id]: Math.max(0, Math.min(l.quantity - l.returned, Math.trunc(Number(e.target.value)) || 0)) })} /> }]} />
          <div className="grid g2"><Field label={t("காரணம்", "Reason")}><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("எ.கா. தவறான பொருள்", "e.g. wrong item")} /></Field>
            <Field label={t("பணம் திருப்பும் முறை", "Refund by")}><select value={method} onChange={(e) => setMethod(e.target.value)}><option value="cash">{t("ரொக்கம்", "Cash")}</option><option value="upi">UPI</option><option value="card">{t("அட்டை", "Card")}</option></select></Field></div>
          {err && <Alert>{err}</Alert>}
        </div>
      </Dialog>
    </Page>
  );
}
export default function Pg() { return <Shell><InvoiceView /></Shell>; }
