// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Stock: what is on the shelf by product and by batch, what is about to expire, what the stock is worth (checked against the ledger), and write-off.
"use client";
import { useEffect, useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, Dialog, Field, Loading, Page, Pager, SearchBox, Stat, Table, Tabs, useData, useDebounced, useToast } from "../../components/kURukaL";
import { get, post, P } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { niceDate, num, rupees, uuid } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type Batch = { batch_id: number; product_id: number; product: string; lot_no: string; expiry_on: string; days_left: number; band: string; on_hand: number; purchase_rate: number; mrp: number; value: number };
type Prod = { product_id: number; sku: string; name: string; generic_name: string | null; on_hand: number; reorder_level: number; value: number; next_expiry: string | null; mrp: number };
const bandTone = (b: string) => (b === "expired" ? "bad" : b === "30" || b === "red" ? "bad" : b === "60" || b === "amber" ? "warn" : "ok") as "bad" | "warn" | "ok";

function Stock() {
  const { t } = useLang();
  const { can } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<"stock" | "expiring" | "value">("stock");
  useEffect(() => { const x = new URLSearchParams(window.location.search).get("tab"); if (x === "expiring" || x === "value" || x === "stock") setTab(x); }, []);
  const [search, setSearch] = useState(""); const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [days, setDays] = useState("90");
  const [open, setOpen] = useState<Prod | null>(null);
  const [wo, setWo] = useState<Batch | null>(null); const [woQty, setWoQty] = useState(""); const [woReason, setWoReason] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const prods = useData(() => get<{ rows: Prod[]; total: number; limit: number }>("/products", { q, page, limit: 25 }), [q, page]);
  const batches = useData(() => (open ? get<{ rows: Batch[] }>("/batches", { product_id: open.product_id }) : Promise.resolve(null)), [open?.product_id]);
  const exp = useData(() => get<{ rows: Batch[]; total_value: number; total_on_hand: number; truncated: boolean }>("/stock/expiring", { days }), [days]);
  const val = useData(() => get<{ rows: { product_id: number; sku: string; product: string; on_hand: number; value: number }[]; total_value: number; total_on_hand: number; ledger_balance: number; difference: number; reconciles: boolean }>("/reports/stock-valuation"), []);
  const doWo = async () => {
    if (!wo) return; const n = Number(woQty);
    if (!Number.isInteger(n) || n <= 0 || n > wo.on_hand) { setErr(t("எண்ணிக்கை தவறு", "Quantity must be a whole number up to the stock on hand")); return; }
    setBusy(true); setErr("");
    try { const r = await post<{ document_no?: string; write_off_no?: string; cost: number }>("/stock/write-off", { batch_id: wo.batch_id, quantity: n, reason: woReason || t("காலாவதி", "Expired"), idempotency_key: uuid() });
      toast(t(`நீக்கம் பதிவானது — ${rupees(r.cost)}`, `Written off — ${rupees(r.cost)}`), "ok"); setWo(null); setWoQty(""); setBusy(false); exp.reload(); prods.reload(); val.reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  const woBtn = (b: Batch) => can(P.stockWrite) && b.on_hand > 0 ? <button className="btn sm" onClick={() => { setWo(b); setWoQty(String(b.on_hand)); setWoReason(b.days_left < 0 ? t("காலாவதி", "Expired") : ""); setErr(""); }}>{t("நீக்கு", "Write off")}</button> : null;
  const batchCols = (withWo: boolean) => [
    { header: t("பொருள்", "Product"), render: (b: Batch) => b.product }, { header: t("தொகுதி", "Batch"), render: (b: Batch) => <span className="mono">{b.lot_no}</span> },
    { header: t("காலாவதி", "Expiry"), render: (b: Batch) => <>{niceDate(b.expiry_on)} <Badge tone={bandTone(b.band)}>{b.days_left < 0 ? t("காலாவதி", "expired") : t(`${b.days_left} நாள்`, `${b.days_left}d`)}</Badge></> },
    { header: t("இருப்பு", "On hand"), num: true, render: (b: Batch) => num(b.on_hand) }, { header: t("மதிப்பு", "Value"), num: true, render: (b: Batch) => rupees(b.value) },
    ...(withWo ? [{ header: "", render: woBtn }] : [])];
  return (
    <Page title={t("சரக்கு", "Stock & expiry")}>
      <Tabs value={tab} onChange={setTab} tabs={[["stock", t("இருப்பு", "On hand")], ["expiring", t("காலாவதி", "Expiry")], ["value", t("மதிப்பீடு", "Valuation")]]} />
      {tab === "stock" && <div className="col"><div style={{ maxWidth: 420 }}><SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={t("பொருள் தேடு…", "Search products…")} /></div>
        {prods.error && <Alert>{prods.error}</Alert>}{prods.loading && !prods.data ? <Loading /> : prods.data && <Card flush>
          <Table rowKey={(r) => r.product_id} rows={prods.data.rows} onRowClick={(r) => setOpen(r)} cols={[
            { header: t("பொருள்", "Product"), render: (r) => <><b>{r.name}</b><div className="small muted">{r.sku}{r.generic_name ? ` · ${r.generic_name}` : ""}</div></> },
            { header: t("இருப்பு", "On hand"), num: true, render: (r) => <Badge tone={r.on_hand <= 0 ? "bad" : r.on_hand < r.reorder_level ? "warn" : "ok"}>{num(r.on_hand)}</Badge> }, { header: t("மறுஆர்டர்", "Reorder at"), num: true, render: (r) => num(r.reorder_level) },
            { header: t("அடுத்த காலாவதி", "Next expiry"), render: (r) => niceDate(r.next_expiry) }, { header: t("மதிப்பு", "Value"), num: true, render: (r) => rupees(r.value) }]} />
          <Pager page={page} total={prods.data.total} limit={prods.data.limit} onPage={setPage} /></Card>}</div>}
      {tab === "expiring" && <div className="col">
        <div className="row"><Field label={t("காலம்", "Look ahead")}><select value={days} onChange={(e) => setDays(e.target.value)}><option value="30">30 {t("நாள்", "days")}</option><option value="60">60 {t("நாள்", "days")}</option><option value="90">90 {t("நாள்", "days")}</option><option value="180">180 {t("நாள்", "days")}</option></select></Field>
          {exp.data && <div className="muted" style={{ alignSelf: "flex-end", paddingBottom: ".5rem" }}>{t("மதிப்பு", "At risk")}: <b>{rupees(exp.data.total_value)}</b> · {num(exp.data.total_on_hand)} {t("அலகுகள்", "units")}</div>}</div>
        {exp.error && <Alert>{exp.error}</Alert>}{exp.loading && !exp.data ? <Loading /> : exp.data && <Card flush><Table rowKey={(b) => b.batch_id} rows={exp.data.rows} cols={batchCols(true)} empty={t("இந்த காலத்தில் காலாவதியாகும் இருப்பு இல்லை", "Nothing expires in this window")} /></Card>}</div>}
      {tab === "value" && (val.loading && !val.data ? <Loading /> : val.data && <div className="col">
        <div className="grid g3"><Stat icon="box" label={t("சரக்கு மதிப்பு", "Stock value")} value={rupees(val.data.total_value)} hint={`${num(val.data.total_on_hand)} ${t("அலகுகள்", "units")}`} />
          <Stat icon="book" tone="info" label={t("பேரேட்டில்", "Ledger (inventory account)")} value={rupees(val.data.ledger_balance)} />
          <Stat icon={val.data.reconciles ? "check" : "alert"} tone={val.data.reconciles ? "" : "bad"} label={t("பொருத்தம்", "Reconciliation")} value={val.data.reconciles ? t("பொருந்தும்", "Agrees") : rupees(val.data.difference)} hint={t("சரக்கும் கணக்கும் ஒன்றே", "Shelf stock vs. the books")} /></div>
        <Card flush><Table rowKey={(r) => r.product_id} rows={val.data.rows} cols={[{ header: t("பொருள்", "Product"), render: (r) => <>{r.product}<div className="small muted">{r.sku}</div></> }, { header: t("இருப்பு", "On hand"), num: true, render: (r) => num(r.on_hand) }, { header: t("மதிப்பு", "Value"), num: true, render: (r) => rupees(r.value) }]} /></Card></div>)}

      <Dialog open={!!open} wide title={open ? `${open.name} — ${t("தொகுதிகள்", "batches")}` : ""} onClose={() => setOpen(null)}>
        {batches.loading ? <Loading /> : <Table rowKey={(b) => b.batch_id} rows={batches.data?.rows ?? []} cols={batchCols(true)} />}
      </Dialog>
      <Dialog open={!!wo} title={t("சரக்கு நீக்கம்", "Write off stock")} onClose={() => setWo(null)} footer={<><button className="btn" onClick={() => setWo(null)}>{t("மூடு", "Cancel")}</button><button className="btn danger" disabled={busy} onClick={doWo}>{t("நீக்கு", "Write off")}</button></>}>
        {wo && <div className="col"><div><b>{wo.product}</b> · <span className="mono">{wo.lot_no}</span> · {niceDate(wo.expiry_on)} · {num(wo.on_hand)} {t("இருப்பில்", "on hand")}</div>
          <Field label={t("எண்ணிக்கை", "Quantity")}><input inputMode="numeric" value={woQty} onChange={(e) => setWoQty(e.target.value)} /></Field>
          <Field label={t("காரணம்", "Reason")}><input value={woReason} onChange={(e) => setWoReason(e.target.value)} /></Field>
          <Alert tone="warn">{t("இழப்பு செலவாக கணக்கில் ஏறும்; இதை மாற்ற முடியாது", "The loss is posted to the books as an expense and cannot be edited, only reversed")}</Alert>{err && <Alert>{err}</Alert>}</div>}
      </Dialog>
    </Page>
  );
}
export default function Pg() { return <Shell><Stock /></Shell>; }
