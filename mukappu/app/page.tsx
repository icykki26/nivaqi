// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The dashboard: every figure is the server's own.
"use client";
import Link from "next/link";
import { Shell } from "../components/kuTu";
import { Bars, Card, Empty, Loading, Page, Stat, Table, useData, Alert, Badge } from "../components/kURukaL";
import { get } from "../lib/aNukkam";
import { useLang } from "../lib/mozi";
import { niceDate, num, rupees } from "../lib/paNam";
import { useAuth } from "../lib/uLnuzaivu";

type Dash = {
  unverified: { rates: number; schedules: number; rates_total: number };
  today: string; sales_today: { payable: number; count: number }; month_sales: { payable: number; count: number };
  stock_value: { on_hand: number; value: number }; payable_outstanding: number; expired_value: { value: number; batches: number }; expiring_soon: { value: number; batches: number };
  low_stock: { product_id: number; sku: string; name: string; on_hand: number; reorder_level: number }[];
  top_products: { name: string; quantity: number; payable: number }[]; trend: { day: string; payable: number }[];
  recent: { invoice_id: number; document_no: string; invoiced_on: string; payable: number; method: string }[];
};

function Dashboard() {
  const { t } = useLang();
  const { can } = useAuth();
  const { data, error, loading } = useData(() => get<Dash>("/dashboard"), []);
  if (loading && !data) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!data) return null;
  return (
    <Page title={t("முகப்பு", "Dashboard")} subtitle={t(`இன்று ${niceDate(data.today)}`, `Today is ${niceDate(data.today)}`)}
      actions={can("viRpaZY.uruvAkku") && <Link className="btn primary" href="/viRpaZY/">{t("புதிய விற்பனை", "New sale")}</Link>}>
      {can("cattam.pati") && (data.unverified.rates_total === 0 || data.unverified.rates > 0 || data.unverified.schedules > 0) && (
        <div style={{ marginBottom: "1rem" }}><Alert tone="warn">
          {data.unverified.rates_total === 0 ? t("வரி வீதங்கள் எதுவும் உள்ளிடப்படவில்லை — விற்பனைக்கு முன் சேர்க்கவும். ", "No tax rates have been entered: add them before selling. ") : ""}
          {data.unverified.rates + data.unverified.schedules > 0 ? t(`${data.unverified.rates} வரி வீதங்களும் ${data.unverified.schedules} மருந்து அட்டவணைகளும் இன்னும் சரிபார்க்கப்படவில்லை. `, `${data.unverified.rates} tax rates and ${data.unverified.schedules} drug schedules are not verified yet. `) : ""}
          <Link href="/amaippu/?tab=law">{t("அமைப்பில் பார்க்க →", "Open Settings →")}</Link></Alert></div>)}
      <div className="grid g4">
        <Stat icon="rupee" label={t("இன்றைய விற்பனை", "Sales today")} value={rupees(data.sales_today.payable)} hint={t(`${num(data.sales_today.count)} விலைப்பட்டியல்கள்`, `${num(data.sales_today.count)} invoices`)} />
        <Stat icon="chart" tone="info" label={t("இந்த மாத விற்பனை", "Sales this month")} value={rupees(data.month_sales.payable)} hint={t(`${num(data.month_sales.count)} விலைப்பட்டியல்கள்`, `${num(data.month_sales.count)} invoices`)} />
        <Stat icon="box" label={t("சரக்கு மதிப்பு", "Stock value")} value={rupees(data.stock_value.value)} hint={t(`${num(data.stock_value.on_hand)} அலகுகள்`, `${num(data.stock_value.on_hand)} units on hand`)} />
        <Stat icon="truck" tone="warn" label={t("வழங்க வேண்டியது", "Payable to vendors")} value={rupees(data.payable_outstanding)} hint={t("செலுத்தப்படாத கொள்முதல்", "Unpaid purchase bills")} />
      </div>
      <div className="grid g2" style={{ marginTop: "1rem" }}>
        <Link href="/carakku/?tab=expiring" style={{ color: "inherit", textDecoration: "none" }}><Stat icon="clock" tone="warn" label={t("விரைவில் காலாவதி", "Expiring soon")} value={rupees(data.expiring_soon.value)} hint={t(`${num(data.expiring_soon.batches)} தொகுதிகள் — பார்க்க`, `${num(data.expiring_soon.batches)} batches — view`)} /></Link>
        <Link href="/carakku/?tab=expiring" style={{ color: "inherit", textDecoration: "none" }}><Stat icon="alert" tone="bad" label={t("காலாவதியானவை", "Expired stock")} value={rupees(data.expired_value.value)} hint={t(`${num(data.expired_value.batches)} தொகுதிகள் — நீக்க வேண்டும்`, `${num(data.expired_value.batches)} batches — write off`)} /></Link>
      </div>
      <div className="grid g2" style={{ marginTop: "1rem" }}>
        <Card title={t("கடந்த நாட்களின் விற்பனை", "Recent sales trend")}>
          {data.trend.length ? <Bars data={data.trend.map((d) => ({ label: d.day.slice(5), value: d.payable, show: rupees(d.payable).replace(/\.00$/, "") }))} /> : <Empty>{t("இன்னும் விற்பனை இல்லை", "No sales yet")}</Empty>}
        </Card>
        <Card title={t("அதிகம் விற்பவை", "Top sellers (this month)")} flush>
          <Table rowKey={(r) => r.name} rows={data.top_products} cols={[
            { header: t("பொருள்", "Product"), render: (r) => r.name }, { header: t("எண்ணிக்கை", "Qty"), num: true, render: (r) => num(r.quantity) }, { header: t("தொகை", "Amount"), num: true, render: (r) => rupees(r.payable) }]} />
        </Card>
      </div>
      <div className="grid g2" style={{ marginTop: "1rem" }}>
        <Card title={t("குறைந்த இருப்பு", "Low stock — reorder")} flush>
          <Table rowKey={(r) => r.product_id} rows={data.low_stock} empty={t("எல்லாம் போதுமான இருப்பில் உள்ளது", "Everything is above its reorder level")} cols={[
            { header: t("பொருள்", "Product"), render: (r) => <><b>{r.name}</b><div className="small muted mono">{r.sku}</div></> },
            { header: t("இருப்பு", "On hand"), num: true, render: (r) => <Badge tone="bad">{num(r.on_hand)}</Badge> }, { header: t("மறுஆர்டர்", "Reorder at"), num: true, render: (r) => num(r.reorder_level) }]} />
        </Card>
        <Card title={t("சமீபத்திய விற்பனை", "Latest invoices")} flush>
          <Table rowKey={(r) => r.invoice_id} rows={data.recent} cols={[
            { header: t("எண்", "No."), render: (r) => <Link href={`/viRpaZY/vilYppattiyal/?kuRi=${r.invoice_id}`}>{r.document_no}</Link> }, { header: t("நாள்", "Date"), render: (r) => niceDate(r.invoiced_on) },
            { header: t("முறை", "Method"), render: (r) => <Badge>{r.method}</Badge> }, { header: t("தொகை", "Total"), num: true, render: (r) => rupees(r.payable) }]} />
        </Card>
      </div>
    </Page>
  );
}
export default function Home() { return <Shell><Dashboard /></Shell>; }
