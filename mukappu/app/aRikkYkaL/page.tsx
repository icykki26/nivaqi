// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Reports: trial balance, profit and loss, balance sheet. Each is the server's own statement of the books.
"use client";
import { useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, DateInput, Loading, Page, Stat, Table, Tabs, useData } from "../../components/kURukaL";
import { get } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { addDays, localDate, niceDate, rupees } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type Amt = { name: string; amount: number };
function Reports() {
  const { t } = useLang();
  const { me } = useAuth();
  const [tab, setTab] = useState<"pl" | "bs" | "tb">("pl");
  const [from, setFrom] = useState(`${(me?.today ?? localDate()).slice(0, 4)}-01-01`); const [to, setTo] = useState(me?.today ?? localDate());
  const pl = useData(() => get<{ revenue: Amt[]; expenses: Amt[]; total_revenue: number; total_expense: number; net_profit: number }>("/reports/income-statement", { from, to }), [from, to]);
  const bs = useData(() => get<{ assets: Amt[]; liabilities: Amt[]; equity: Amt[]; retained_earnings: number; total_assets: number; total_liabilities: number; total_equity: number; balanced: boolean; as_of: string }>("/reports/balance-sheet"), []);
  const tb = useData(() => get<{ rows: { code: string; name: string; debit: number; credit: number }[]; total_debit: number; total_credit: number; balanced: boolean; as_of: string }>("/reports/trial-balance"), []);
  const amts = (rows: Amt[], total: number, label: string) => <Table rowKey={(r, i) => `${r.name}${i}`} rows={rows} cols={[{ header: label, render: (r) => r.name }, { header: t("தொகை", "Amount"), num: true, render: (r) => rupees(r.amount) }]} foot={<tr><td>{t("மொத்தம்", "Total")}</td><td className="num">{rupees(total)}</td></tr>} />;
  return (
    <Page title={t("அறிக்கைகள்", "Reports")}>
      <Tabs value={tab} onChange={setTab} tabs={[["pl", t("இலாப நட்டம்", "Profit & loss")], ["bs", t("இருப்புநிலை", "Balance sheet")], ["tb", t("சோதனை இருப்பு", "Trial balance")]]} />
      {tab === "pl" && <div className="col"><div className="row" style={{ maxWidth: 480 }}><DateInput label={t("முதல்", "From")} value={from} onChange={setFrom} /><DateInput label={t("வரை", "To")} value={to} onChange={setTo} /></div>
        {pl.error && <Alert>{pl.error}</Alert>}{pl.loading && !pl.data ? <Loading /> : pl.data && <><div className="grid g3"><Stat icon="rupee" label={t("வருவாய்", "Revenue")} value={rupees(pl.data.total_revenue)} /><Stat icon="truck" tone="warn" label={t("செலவு", "Expenses")} value={rupees(pl.data.total_expense)} /><Stat icon="chart" tone={pl.data.net_profit >= 0 ? "info" : "bad"} label={t("நிகர இலாபம்", "Net profit")} value={rupees(pl.data.net_profit)} /></div>
          <div className="grid g2"><Card title={t("வருவாய்", "Revenue")} flush>{amts(pl.data.revenue, pl.data.total_revenue, t("கணக்கு", "Account"))}</Card><Card title={t("செலவுகள்", "Expenses")} flush>{amts(pl.data.expenses, pl.data.total_expense, t("கணக்கு", "Account"))}</Card></div></>}</div>}
      {tab === "bs" && (bs.loading && !bs.data ? <Loading /> : bs.data && <div className="col"><div className="row"><span className="muted">{t("நாள்", "As of")} {niceDate(bs.data.as_of)}</span><Badge tone={bs.data.balanced ? "ok" : "bad"}>{bs.data.balanced ? t("சமன்", "Balanced") : t("சமனில்லை", "Out of balance")}</Badge></div>
        <div className="grid g2"><Card title={t("சொத்துகள்", "Assets")} flush>{amts(bs.data.assets, bs.data.total_assets, t("கணக்கு", "Account"))}</Card>
          <div className="col"><Card title={t("கடன்கள்", "Liabilities")} flush>{amts(bs.data.liabilities, bs.data.total_liabilities, t("கணக்கு", "Account"))}</Card>
            <Card title={t("உரிமை", "Equity")} flush>{amts([...bs.data.equity, { name: t("தேக்க இலாபம்", "Retained earnings"), amount: bs.data.retained_earnings }], bs.data.total_equity, t("கணக்கு", "Account"))}</Card></div></div></div>)}
      {tab === "tb" && (tb.loading && !tb.data ? <Loading /> : tb.data && <div className="col"><div className="row"><span className="muted">{t("நாள்", "As of")} {niceDate(tb.data.as_of)}</span><Badge tone={tb.data.balanced ? "ok" : "bad"}>{tb.data.balanced ? t("பற்று = வரவு", "Debits = credits") : t("சமனில்லை", "Out of balance")}</Badge></div>
        <Card flush><Table rowKey={(r) => r.code} rows={tb.data.rows} cols={[{ header: t("குறியீடு", "Code"), render: (r) => <span className="mono">{r.code}</span> }, { header: t("கணக்கு", "Account"), render: (r) => r.name }, { header: t("பற்று", "Debit"), num: true, render: (r) => (r.debit ? rupees(r.debit) : "") }, { header: t("வரவு", "Credit"), num: true, render: (r) => (r.credit ? rupees(r.credit) : "") }]}
          foot={<tr><td /><td>{t("மொத்தம்", "Total")}</td><td className="num">{rupees(tb.data.total_debit)}</td><td className="num">{rupees(tb.data.total_credit)}</td></tr>} /></Card></div>)}
    </Page>
  );
}
export default function Pg() { return <Shell><Reports /></Shell>; }
