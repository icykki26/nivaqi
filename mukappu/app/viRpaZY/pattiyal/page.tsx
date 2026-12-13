// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "../../../components/kuTu";
import { Alert, Badge, Card, DateInput, Loading, Page, Pager, Table, Tabs, useData } from "../../../components/kURukaL";
import { get } from "../../../lib/aNukkam";
import { useLang } from "../../../lib/mozi";
import { niceDate, rupees } from "../../../lib/paNam";

type Inv = { invoice_id: number; document_no: string; invoiced_on: string; customer: string; lines: number; method: string; payable: number; status: string };
type Ret = { return_id: number; document_no: string; returned_on: string; invoice_id: number; invoice_no: string; reason: string; refund: number };

function Invoices() {
  const { t } = useLang();
  const router = useRouter();
  const [tab, setTab] = useState<"invoices" | "returns">("invoices");
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const inv = useData(() => get<{ rows: Inv[]; total: number; limit: number }>("/sales/invoices", { page, limit: 20, from, to }), [page, from, to, tab === "invoices"]);
  const ret = useData(() => get<{ rows: Ret[] }>("/sales/returns", { limit: 50 }), []);
  return (
    <Page title={t("விற்பனை பட்டியல்", "Sales invoices")} actions={<Link className="btn primary" href="/viRpaZY/">{t("புதிய விற்பனை", "New sale")}</Link>}>
      <Tabs value={tab} onChange={setTab} tabs={[["invoices", t("விலைப்பட்டியல்கள்", "Invoices")], ["returns", t("விற்பனைத் திருப்பங்கள்", "Sales returns")]]} />
      {tab === "invoices" ? <>
        <div className="row" style={{ marginBottom: ".8rem", maxWidth: 480 }}><DateInput label={t("முதல்", "From")} value={from} onChange={(v) => { setFrom(v); setPage(1); }} /><DateInput label={t("வரை", "To")} value={to} onChange={(v) => { setTo(v); setPage(1); }} /></div>
        {inv.error && <Alert>{inv.error}</Alert>}
        {inv.loading && !inv.data ? <Loading /> : inv.data && <Card flush>
          <Table rowKey={(r) => r.invoice_id} rows={inv.data.rows} onRowClick={(r) => router.push(`/viRpaZY/vilYppattiyal/?kuRi=${r.invoice_id}`)} cols={[
            { header: t("எண்", "No."), render: (r) => <b>{r.document_no}</b> }, { header: t("நாள்", "Date"), render: (r) => niceDate(r.invoiced_on) },
            { header: t("வாடிக்கையாளர்", "Customer"), render: (r) => r.customer || t("நேரடி", "Walk-in") }, { header: t("வரிகள்", "Lines"), num: true, render: (r) => r.lines },
            { header: t("முறை", "Method"), render: (r) => <Badge>{r.method}</Badge> }, { header: t("நிலை", "Status"), render: (r) => <Badge tone={r.status === "posted" ? "ok" : "warn"}>{r.status}</Badge> },
            { header: t("தொகை", "Total"), num: true, render: (r) => <b>{rupees(r.payable)}</b> }]} />
          <Pager page={page} total={inv.data.total} limit={inv.data.limit} onPage={setPage} /></Card>}
      </> : <Card flush><Table rowKey={(r) => r.return_id} rows={ret.data?.rows ?? []} cols={[
        { header: t("எண்", "No."), render: (r) => <b>{r.document_no}</b> }, { header: t("நாள்", "Date"), render: (r) => niceDate(r.returned_on) },
        { header: t("விலைப்பட்டியல்", "Invoice"), render: (r) => <Link href={`/viRpaZY/vilYppattiyal/?kuRi=${r.invoice_id}`}>{r.invoice_no}</Link> }, { header: t("காரணம்", "Reason"), render: (r) => r.reason },
        { header: t("திருப்பிய தொகை", "Refund"), num: true, render: (r) => rupees(r.refund) }]} /></Card>}
    </Page>
  );
}
export default function Pg() { return <Shell><Invoices /></Shell>; }
