// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Customers and vendors. A vendor needs a state code: the CGST/SGST/IGST split depends on it.
"use client";
import { useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, Dialog, Field, Icon, Loading, Page, Pager, SearchBox, Seg, Table, useData, useDebounced, useToast } from "../../components/kURukaL";
import { get, post, P } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { niceDate, rupees, toPaise } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type Par = { partner_id: number; name: string; kind: string; gstin: string | null; phone: string | null; state_code: string | null; address: string | null; drug_licence_no: string | null; drug_licence_to: string | null; credit_limit: number };
const empty = { name: "", kind: "customer", gstin: "", phone: "", state_code: "33", address: "", drug_licence_no: "", drug_licence_to: "", credit_limit: "0" };

function Partners() {
  const { t } = useLang();
  const { can } = useAuth();
  const { toast } = useToast();
  const [kind, setKind] = useState<"" | "customer" | "vendor">("");
  const [search, setSearch] = useState(""); const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false); const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const { data, error, loading, reload } = useData(() => get<{ rows: Par[]; total: number; limit: number }>("/partners", { kind, q, page, limit: 25 }), [kind, q, page]);
  const set = (k: keyof typeof empty, v: string) => setF({ ...f, [k]: v });
  const save = async () => {
    const credit = toPaise(f.credit_limit || "0"); if (credit === null) { setErr(t("கடன் வரம்பு தவறு", "Credit limit is not a valid amount")); return; }
    const body: Record<string, unknown> = { name: f.name.trim(), kind: f.kind, credit_limit: credit };
    for (const k of ["gstin", "phone", "state_code", "address", "drug_licence_no", "drug_licence_to"] as const) if (f[k].trim()) body[k] = f[k].trim();
    setBusy(true); setErr("");
    try { await post("/partners", body); toast(t("சேர்க்கப்பட்டது", "Partner added"), "ok"); setOpen(false); setF(empty); setBusy(false); reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  return (
    <Page title={t("வாடிக்கையாளர் / விற்பனையாளர்", "Customers & vendors")} actions={can(P.partnerWrite) && <button className="btn primary" onClick={() => { setOpen(true); setErr(""); }}><Icon name="plus" size={16} />{t("புதியவர்", "Add partner")}</button>}>
      <div className="row" style={{ marginBottom: ".9rem" }}><Seg value={kind} onChange={(v) => { setKind(v); setPage(1); }} options={[["", t("அனைவரும்", "All")], ["customer", t("வாடிக்கையாளர்", "Customers")], ["vendor", t("விற்பனையாளர்", "Vendors")]]} />
        <div style={{ width: 320 }}><SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={t("தேடு…", "Search…")} /></div></div>
      {error && <Alert>{error}</Alert>}{loading && !data ? <Loading /> : data && <Card flush><Table rowKey={(r) => r.partner_id} rows={data.rows} cols={[
        { header: t("பெயர்", "Name"), render: (r) => <><b>{r.name}</b><div className="small muted">{r.address}</div></> }, { header: t("வகை", "Kind"), render: (r) => <Badge tone={r.kind === "vendor" ? "warn" : r.kind === "both" ? "primary" : "info"}>{r.kind}</Badge> },
        { header: t("தொலைபேசி", "Phone"), render: (r) => r.phone ?? "—" }, { header: "GSTIN", render: (r) => <span className="mono">{r.gstin ?? "—"}</span> }, { header: t("மாநிலம்", "State"), render: (r) => r.state_code ?? "—" },
        { header: t("மருந்து உரிமம்", "Drug licence"), render: (r) => (r.drug_licence_no ? <>{r.drug_licence_no}<div className="small muted">{t("வரை", "to")} {niceDate(r.drug_licence_to)}</div></> : "—") }, { header: t("கடன் வரம்பு", "Credit limit"), num: true, render: (r) => rupees(r.credit_limit) }]} />
        <Pager page={page} total={data.total} limit={data.limit} onPage={setPage} /></Card>}
      <Dialog open={open} wide title={t("புதிய பங்காளி", "Add a customer or vendor")} onClose={() => setOpen(false)} footer={<><button className="btn" onClick={() => setOpen(false)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy} onClick={save}>{t("சேமி", "Save")}</button></>}>
        <div className="col"><div className="grid g2"><Field label={t("பெயர்", "Name")} required><input value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label={t("வகை", "Kind")}><select value={f.kind} onChange={(e) => set("kind", e.target.value)}><option value="customer">{t("வாடிக்கையாளர்", "Customer")}</option><option value="vendor">{t("விற்பனையாளர்", "Vendor")}</option><option value="both">{t("இரண்டும்", "Both")}</option></select></Field>
          <Field label="GSTIN"><input value={f.gstin} onChange={(e) => set("gstin", e.target.value)} /></Field><Field label={t("தொலைபேசி", "Phone")}><input value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label={t("மாநில குறியீடு", "State code")} required={f.kind !== "customer"} hint={t("விற்பனையாளருக்கு தேவை — வரிப் பிரிப்புக்கு", "Needed for vendors — decides the tax split")}><input value={f.state_code} onChange={(e) => set("state_code", e.target.value)} /></Field>
          <Field label={t("மருந்து உரிமம் எண்", "Drug licence no.")}><input value={f.drug_licence_no} onChange={(e) => set("drug_licence_no", e.target.value)} /></Field>
          <Field label={t("மருந்து உரிமம் செல்லும் நாள் வரை", "Drug licence valid until")} hint={t("மருந்து வாங்கும் விற்பனையாளருக்கு தேவை", "A vendor of medicines needs a valid licence")}><input type="date" value={f.drug_licence_to} onChange={(e) => set("drug_licence_to", e.target.value)} /></Field>
          <Field label={t("கடன் வரம்பு (₹)", "Credit limit (₹)")}><input value={f.credit_limit} inputMode="decimal" onChange={(e) => set("credit_limit", e.target.value)} /></Field></div>
          <Field label={t("முகவரி", "Address")}><textarea value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>{err && <Alert>{err}</Alert>}</div>
      </Dialog>
    </Page>
  );
}
export default function Pg() { return <Shell><Partners /></Shell>; }
