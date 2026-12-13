// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, Loading, Page, Pager, Table, Tabs, useData } from "../../components/kURukaL";
import { get, P } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { niceDate, rupees } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type Bill = { bill_id: number; document_no: string; billed_on: string; vendor: string; vendor_ref: string; base: number; tax: number; total: number; paid: number; outstanding: number; returned: number; status: string };
type Pay = { payment_id: number; document_no: string; paid_on: string; vendor: string; bill_no: string; method: string; amount: number; reference: string };

function Purchases() {
  const { t } = useLang();
  const { can } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"bills" | "payments" | "returns">("bills");
  const [page, setPage] = useState(1);
  const bills = useData(() => get<{ rows: Bill[]; total: number; limit: number }>("/purchases/bills", { page, limit: 20 }), [page]);
  const pays = useData(() => get<{ rows: Pay[] }>("/purchases/payments", { limit: 50 }), []);
  const rets = useData(() => get<{ rows: { return_id: number; document_no: string; returned_on: string; reason: string; bill_no?: string; refund?: number; total?: number }[] }>("/purchases/returns", { limit: 50 }), []);
  const unpaid = (bills.data?.rows ?? []).filter((b) => b.outstanding > 0).length;
  return (
    <Page title={t("கொள்முதல்", "Purchases")} subtitle={unpaid ? t(`இந்த பக்கத்தில் ${unpaid} பில்கள் செலுத்தப்படவில்லை`, `${unpaid} bills on this page are unpaid`) : undefined}
      actions={can(P.purchaseCreate) && <Link className="btn primary" href="/koLmuqal/puqiyaqu/">{t("புதிய கொள்முதல்", "New purchase bill")}</Link>}>
      <Tabs value={tab} onChange={setTab} tabs={[["bills", t("பில்கள்", "Bills")], ["payments", t("செலுத்தல்கள்", "Payments")], ["returns", t("திருப்பங்கள்", "Returns")]]} />
      {tab === "bills" && (bills.error ? <Alert>{bills.error}</Alert> : bills.loading && !bills.data ? <Loading /> : bills.data && <Card flush>
        <Table rowKey={(r) => r.bill_id} rows={bills.data.rows} onRowClick={(r) => router.push(`/koLmuqal/pattiyal/?kuRi=${r.bill_id}`)} cols={[
          { header: t("எண்", "No."), render: (r) => <><b>{r.document_no}</b><div className="small muted">{r.vendor_ref}</div></> }, { header: t("நாள்", "Date"), render: (r) => niceDate(r.billed_on) }, { header: t("விற்பனையாளர்", "Vendor"), render: (r) => r.vendor },
          { header: t("மொத்தம்", "Total"), num: true, render: (r) => rupees(r.total) }, { header: t("செலுத்தியது", "Paid"), num: true, render: (r) => rupees(r.paid) },
          { header: t("பாக்கி", "Outstanding"), num: true, render: (r) => r.outstanding > 0 ? <b className="warn">{rupees(r.outstanding)}</b> : <Badge tone="ok">{t("செலுத்தியது", "Paid")}</Badge> }]} />
        <Pager page={page} total={bills.data.total} limit={bills.data.limit} onPage={setPage} /></Card>)}
      {tab === "payments" && <Card flush><Table rowKey={(r) => r.payment_id} rows={pays.data?.rows ?? []} cols={[
        { header: t("எண்", "No."), render: (r) => <b>{r.document_no}</b> }, { header: t("நாள்", "Date"), render: (r) => niceDate(r.paid_on) }, { header: t("விற்பனையாளர்", "Vendor"), render: (r) => r.vendor },
        { header: t("பில்", "Bill"), render: (r) => r.bill_no }, { header: t("முறை", "Method"), render: (r) => <Badge>{r.method}</Badge> }, { header: t("குறிப்பு", "Reference"), render: (r) => r.reference },
        { header: t("தொகை", "Amount"), num: true, render: (r) => rupees(r.amount) }]} /></Card>}
      {tab === "returns" && <Card flush><Table rowKey={(r) => r.return_id} rows={rets.data?.rows ?? []} cols={[
        { header: t("எண்", "No."), render: (r) => <b>{r.document_no}</b> }, { header: t("நாள்", "Date"), render: (r) => niceDate(r.returned_on) }, { header: t("காரணம்", "Reason"), render: (r) => r.reason },
        { header: t("தொகை", "Amount"), num: true, render: (r) => rupees(r.refund ?? r.total ?? 0) }]} /></Card>}
    </Page>
  );
}
export default function Pg() { return <Shell><Purchases /></Shell>; }
