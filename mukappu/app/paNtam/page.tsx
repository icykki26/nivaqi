// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The product master: search, and add a product (with its drug details when it is a medicine).
"use client";
import { useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, Dialog, Field, Icon, Loading, Page, Pager, SearchBox, Table, useData, useDebounced, useToast } from "../../components/kURukaL";
import { get, post, P } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { num, rupees } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type Prod = { product_id: number; sku: string; name: string; hsn: string; barcode: string | null; generic_name: string | null; composition: string | null; strength: string | null; dosage_form: string | null; schedule_code: string | null; is_drug: boolean; reorder_level: number; allow_loose: boolean; on_hand: number; mrp: number };
const empty = { sku: "", name: "", hsn: "DEMO-12", barcode: "", reorder_level: "20", is_drug: true, composition: "", strength: "", dosage_form: "Tablet", generic_name: "", schedule_code: "" };

function Products() {
  const { t } = useLang();
  const { can } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState(""); const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false); const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const { data, error, loading, reload } = useData(() => get<{ rows: Prod[]; total: number; limit: number }>("/products", { q, page, limit: 25 }), [q, page]);
  const save = async () => {
    setBusy(true); setErr("");
    const rl = Number(f.reorder_level);
    if (!Number.isInteger(rl) || rl < 0) { setErr(t("மறுஆர்டர் அளவு தவறு", "Reorder level must be a whole number")); setBusy(false); return; }
    const body: Record<string, unknown> = { sku: f.sku.trim(), name: f.name.trim(), hsn: f.hsn.trim(), reorder_level: rl, allow_loose: true };
    if (f.barcode.trim()) body.barcode = f.barcode.trim();
    if (f.is_drug) body.drug = { composition: f.composition.trim(), strength: f.strength.trim(), dosage_form: f.dosage_form.trim(), ...(f.generic_name.trim() ? { generic_name: f.generic_name.trim() } : {}), ...(f.schedule_code.trim() ? { schedule_code: f.schedule_code.trim() } : {}) };
    try { await post("/products", body); toast(t("பொருள் சேர்க்கப்பட்டது", "Product added"), "ok"); setOpen(false); setF(empty); setBusy(false); reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  const set = (k: keyof typeof empty, v: string | boolean) => setF({ ...f, [k]: v });
  return (
    <Page title={t("பொருட்கள்", "Products")} subtitle={t("மருந்துகளும் பிற பொருள்களும்", "Medicines and other items")} actions={can(P.productWrite) && <button className="btn primary" onClick={() => { setOpen(true); setErr(""); }}><Icon name="plus" size={16} />{t("புதிய பொருள்", "Add product")}</button>}>
      <div style={{ maxWidth: 420, marginBottom: ".9rem" }}><SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={t("பெயர், SKU, பார்கோடு…", "Name, SKU, barcode…")} /></div>
      {error && <Alert>{error}</Alert>}{loading && !data ? <Loading /> : data && <Card flush><Table rowKey={(r) => r.product_id} rows={data.rows} cols={[
        { header: t("பொருள்", "Product"), render: (r) => <><b>{r.name}</b><div className="small muted">{r.sku}{r.barcode ? ` · ${r.barcode}` : ""}</div></> },
        { header: t("மூலக்கூறு", "Generic / composition"), render: (r) => <>{r.generic_name ?? "—"}<div className="small muted">{[r.strength, r.dosage_form].filter(Boolean).join(" · ")}</div></> },
        { header: "HSN", render: (r) => <span className="mono">{r.hsn}</span> }, { header: t("அட்டவணை", "Schedule"), render: (r) => (r.schedule_code ? <Badge tone="info">{r.schedule_code}</Badge> : r.is_drug ? <Badge>OTC</Badge> : "") },
        { header: "MRP", num: true, render: (r) => rupees(r.mrp) }, { header: t("இருப்பு", "On hand"), num: true, render: (r) => <Badge tone={r.on_hand <= 0 ? "bad" : r.on_hand < r.reorder_level ? "warn" : "ok"}>{num(r.on_hand)}</Badge> }]} />
        <Pager page={page} total={data.total} limit={data.limit} onPage={setPage} /></Card>}
      <Dialog open={open} wide title={t("புதிய பொருள்", "Add a product")} onClose={() => setOpen(false)} footer={<><button className="btn" onClick={() => setOpen(false)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy} onClick={save}>{t("சேமி", "Save")}</button></>}>
        <div className="col"><div className="grid g2"><Field label="SKU" required><input value={f.sku} onChange={(e) => set("sku", e.target.value)} /></Field><Field label={t("பெயர்", "Name")} required><input value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="HSN" required hint={t("டெமோ வரிக் குழுக்கள்: DEMO-5, DEMO-12, DEMO-18", "Demo tax groups: DEMO-5, DEMO-12, DEMO-18")}><input value={f.hsn} onChange={(e) => set("hsn", e.target.value)} list="hsn-list" /></Field><datalist id="hsn-list"><option value="DEMO-5" /><option value="DEMO-12" /><option value="DEMO-18" /></datalist><Field label={t("பார்கோடு", "Barcode")}><input value={f.barcode} onChange={(e) => set("barcode", e.target.value)} /></Field>
          <Field label={t("மறுஆர்டர் அளவு", "Reorder level")}><input value={f.reorder_level} inputMode="numeric" onChange={(e) => set("reorder_level", e.target.value)} /></Field></div>
          <label className="row"><input type="checkbox" checked={f.is_drug} onChange={(e) => set("is_drug", e.target.checked)} /> {t("இது ஒரு மருந்து", "This is a medicine")}</label>
          {f.is_drug && <div className="grid g2"><Field label={t("கலவை", "Composition")} required><input value={f.composition} onChange={(e) => set("composition", e.target.value)} /></Field><Field label={t("வீரியம்", "Strength")} required><input value={f.strength} onChange={(e) => set("strength", e.target.value)} /></Field>
            <Field label={t("வடிவம்", "Dosage form")} required><input value={f.dosage_form} onChange={(e) => set("dosage_form", e.target.value)} /></Field><Field label={t("பொதுப்பெயர்", "Generic name")}><input value={f.generic_name} onChange={(e) => set("generic_name", e.target.value)} /></Field>
            <Field label={t("அட்டவணை குறியீடு", "Schedule code")} hint="DEMO-RX / DEMO-RX-REG"><input value={f.schedule_code} onChange={(e) => set("schedule_code", e.target.value)} /></Field></div>}
          {err && <Alert>{err}</Alert>}</div>
      </Dialog>
    </Page>
  );
}
export default function Pg() { return <Shell><Products /></Shell>; }
