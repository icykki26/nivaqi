// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Pharmacy: the register of scheduled-drug sales, prescriptions, substitute medicines and the drug schedules in force.
"use client";
import Link from "next/link";
import { useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, DateInput, Empty, Field, Loading, Page, Table, Tabs, useData } from "../../components/kURukaL";
import { get } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { addDays, niceDate, num } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

function Pharmacy() {
  const { t } = useLang();
  const { me } = useAuth();
  const today = me?.today ?? "";
  const [tab, setTab] = useState<"register" | "rx" | "subs" | "sched">("register");
  const [from, setFrom] = useState(addDays(today, -30)); const [to, setTo] = useState(today);
  const [prod, setProd] = useState("");
  const reg = useData(() => get<{ rows: { entered_on: string; invoice_no: string; product: string; sku: string; lot_no: string; quantity: number; patient_name: string; doctor_name: string; doctor_reg_no: string }[]; total: number; truncated: boolean }>("/reports/schedule-register", { from, to, limit: 200 }), [from, to]);
  const rx = useData(() => get<{ rows: { prescription_id: number; issued_on: string; doctor_name: string; doctor_reg_no: string; patient_name: string; patient_address: string; items: string; invoices: string }[] }>("/pharmacy/prescriptions", { limit: 100 }), []);
  const sch = useData(() => get<{ rows: { code: string; requires_prescription: boolean; register_required: boolean; effective_from: string; source: string; verified: boolean; products: number }[] }>("/pharmacy/schedules"), []);
  const prods = useData(() => get<{ rows: { product_id: number; name: string; generic_name: string | null }[] }>("/products", { limit: 100 }), []);
  const subs = useData(() => (prod ? get<{ composition: string; strength: string; dosage_form: string; rows: { product_id: number; name: string; mrp: number; on_hand: number }[] }>("/pharmacy/substitutes", { product_id: prod }) : Promise.resolve(null)), [prod]);
  return (
    <Page title={t("மருந்தகம்", "Pharmacy")} subtitle={t("அட்டவணை மருந்துகளின் பதிவேடு, மருந்துச்சீட்டுகள், மாற்று மருந்துகள்", "Scheduled-drug register, prescriptions and substitutes")}>
      <Tabs value={tab} onChange={setTab} tabs={[["register", t("அட்டவணை பதிவேடு", "Schedule register")], ["rx", t("மருந்துச்சீட்டுகள்", "Prescriptions")], ["subs", t("மாற்று மருந்துகள்", "Substitutes")], ["sched", t("அட்டவணைகள்", "Schedules")]]} />
      {tab === "register" && <div className="col"><div className="row" style={{ maxWidth: 480 }}><DateInput label={t("முதல்", "From")} value={from} onChange={setFrom} /><DateInput label={t("வரை", "To")} value={to} onChange={setTo} /></div>
        {reg.error && <Alert>{reg.error}</Alert>}{reg.loading && !reg.data ? <Loading /> : reg.data && <Card flush title={undefined}>
          <Table rowKey={(r, i) => `${r.invoice_no}-${i}`} rows={reg.data.rows} empty={t("இந்த காலத்தில் அட்டவணை மருந்து விற்பனை இல்லை", "No scheduled-drug sales in this period")} cols={[
            { header: t("நாள்", "Date"), render: (r) => niceDate(r.entered_on) }, { header: t("விலைப்பட்டியல்", "Invoice"), render: (r) => r.invoice_no }, { header: t("மருந்து", "Drug"), render: (r) => <>{r.product}<div className="small muted">{r.sku}</div></> },
            { header: t("தொகுதி", "Batch"), render: (r) => <span className="mono">{r.lot_no}</span> }, { header: t("எண்ணிக்கை", "Qty"), num: true, render: (r) => num(r.quantity) }, { header: t("நோயாளி", "Patient"), render: (r) => r.patient_name },
            { header: t("மருத்துவர்", "Doctor"), render: (r) => <>{r.doctor_name}<div className="small muted">{r.doctor_reg_no}</div></> }]} />
          <div className="muted small" style={{ padding: ".6rem 1rem" }}>{num(reg.data.total)} {t("பதிவுகள்", "entries")}</div></Card>}</div>}
      {tab === "rx" && <Card flush><Table rowKey={(r) => r.prescription_id} rows={rx.data?.rows ?? []} cols={[
        { header: t("நாள்", "Date"), render: (r) => niceDate(r.issued_on) }, { header: t("நோயாளி", "Patient"), render: (r) => <>{r.patient_name}<div className="small muted">{r.patient_address}</div></> },
        { header: t("மருத்துவர்", "Doctor"), render: (r) => <>{r.doctor_name}<div className="small muted">{r.doctor_reg_no}</div></> }, { header: t("மருந்துகள்", "Drugs"), render: (r) => r.items }, { header: t("விலைப்பட்டியல்", "Invoices"), render: (r) => r.invoices }]} /></Card>}
      {tab === "subs" && <div className="col"><div style={{ maxWidth: 460 }}><Field label={t("மருந்தைத் தேர்ந்தெடு", "Choose a medicine")}><select value={prod} onChange={(e) => setProd(e.target.value)}><option value="">—</option>{(prods.data?.rows ?? []).filter((p) => p.generic_name).map((p) => <option key={p.product_id} value={p.product_id}>{p.name} ({p.generic_name})</option>)}</select></Field></div>
        {subs.data && <Card title={`${subs.data.composition} · ${subs.data.strength} · ${subs.data.dosage_form}`} flush><Table rowKey={(r) => r.product_id} rows={subs.data.rows} empty={t("மாற்று இல்லை", "No substitute with the same composition")} cols={[{ header: t("மாற்று", "Substitute"), render: (r) => r.name }, { header: "MRP", num: true, render: (r) => `₹${(r.mrp / 100).toFixed(2)}` }, { header: t("இருப்பு", "On hand"), num: true, render: (r) => num(r.on_hand) }]} /></Card>}
        {!prod && <Empty icon="pill">{t("ஒரே மூலக்கூறு, வீரியம், வடிவம் கொண்டவை காட்டப்படும்", "Same composition, strength and form are listed")}</Empty>}</div>}
      {tab === "sched" && <div className="col">{(sch.data?.rows ?? []).some((r) => !r.verified) && <Alert tone="warn">{t("சில அட்டவணைகள் சரிபார்க்கப்படவில்லை. அவற்றை அமைப்பில் மூலத்துடன் சரிபார்க்கவும்.", "Some schedules are not verified. Check them against their source under Settings.")} <Link href="/amaippu/?tab=law">{t("அமைப்பு →", "Settings →")}</Link></Alert>}
        <Card flush><Table rowKey={(r) => r.code} rows={sch.data?.rows ?? []} cols={[{ header: t("குறியீடு", "Code"), render: (r) => <b>{r.code}</b> }, { header: t("சீட்டு தேவை", "Prescription"), render: (r) => <Badge tone={r.requires_prescription ? "info" : ""}>{r.requires_prescription ? t("ஆம்", "Yes") : t("இல்லை", "No")}</Badge> },
          { header: t("பதிவேடு", "Register"), render: (r) => <Badge tone={r.register_required ? "info" : ""}>{r.register_required ? t("ஆம்", "Yes") : t("இல்லை", "No")}</Badge> }, { header: t("பொருள்கள்", "Products"), num: true, render: (r) => r.products }, { header: t("நடைமுறை", "In force"), render: (r) => niceDate(r.effective_from) },
          { header: t("சரிபார்ப்பு", "Verified"), render: (r) => <Badge tone={r.verified ? "ok" : "warn"}>{r.verified ? t("ஆம்", "Yes") : t("இல்லை", "Placeholder")}</Badge> }]} /></Card></div>}
      <div className="small muted" style={{ marginTop: "1rem" }}><Link href="/paNtam/">{t("பொருள் அட்டவணை →", "Product master →")}</Link></div>
    </Page>
  );
}
export default function Pg() { return <Shell><Pharmacy /></Shell>; }
