// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The books: chart of accounts with balances, the journal (every sale, bill and payment is an entry), account statements, and manual entries.
"use client";
import { useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, DateInput, Dialog, Field, Icon, Loading, Page, Pager, Table, Tabs, useData, useToast } from "../../components/kURukaL";
import { get, post, P } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { addDays, localDate, niceDate, rupees, toPaise, uuid } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type Acc = { account_id: number; code: string; name: string; kind: string; debit: number; credit: number };
type J = { journal_id: number; document_no: string; posted_on: string; source_type: string; narration: string; amount: number };
type Entry = { entry: { journal_id: number; document_no: string; posted_on: string; source_type: string; narration: string }; lines: { code: string; name: string; debit: number; credit: number }[] };
type Stmt = { account: { code: string; name: string; kind: string }; opening_balance: number; closing_balance: number; lines: { posted_on: string; document_no: string; narration: string; debit: number; credit: number; balance: number }[] };
const kindTone = (k: string) => ({ asset: "info", liability: "warn", equity: "primary", revenue: "ok", expense: "bad" } as Record<string, "info" | "warn" | "primary" | "ok" | "bad">)[k] ?? "";

function Books() {
  const { t } = useLang();
  const { can, me } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<"accounts" | "journal">("accounts");
  const [page, setPage] = useState(1);
  const [stmtCode, setStmtCode] = useState<string | null>(null);
  const [from, setFrom] = useState(addDays(me?.today ?? localDate(), -90)); const [to, setTo] = useState(me?.today ?? localDate());
  const [jid, setJid] = useState<number | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [narr, setNarr] = useState(""); const [d, setD] = useState(me?.today ?? localDate());
  const [lines, setLines] = useState([{ account_code: "", debit: "", credit: "" }, { account_code: "", debit: "", credit: "" }]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const accs = useData(() => get<{ rows: Acc[] }>("/accounting/accounts"), []);
  const jr = useData(() => get<{ rows: J[]; total: number; limit: number }>("/accounting/journal", { page, limit: 20 }), [page]);
  const entry = useData(() => (jid ? get<Entry>(`/accounting/journal/${jid}`) : Promise.resolve(null)), [jid]);
  const stmt = useData(() => (stmtCode ? get<Stmt>(`/accounting/accounts/${stmtCode}/statement`, { from, to }) : Promise.resolve(null)), [stmtCode, from, to]);
  const post_ = async () => {
    const ls = []; for (const l of lines) { if (!l.account_code) continue; const dr = l.debit ? toPaise(l.debit) : 0, cr = l.credit ? toPaise(l.credit) : 0; if (dr === null || cr === null) { setErr(t("தொகை தவறு", "An amount is not valid")); return; } ls.push({ account_code: l.account_code, debit: dr, credit: cr }); }
    setBusy(true); setErr("");
    try { const r = await post<{ document_no: string }>("/accounting/journal", { date: d, narration: narr, lines: ls, idempotency_key: uuid() }); toast(t(`பதிவு ${r.document_no}`, `Entry ${r.document_no} posted`), "ok"); setNewOpen(false); setBusy(false); setNarr(""); jr.reload(); accs.reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  return (
    <Page title={t("கணக்கியல்", "Accounting")} subtitle={t("ஒவ்வொரு விற்பனையும் கொள்முதலும் இங்கே தானாக பதிவாகும். பதிவுகள் மாற்ற முடியாதவை.", "Every sale, bill and payment lands here by itself. Entries cannot be edited, only reversed.")}
      actions={can(P.ledgerPost) && <button className="btn primary" onClick={() => { setNewOpen(true); setErr(""); }}><Icon name="plus" size={16} />{t("கைமுறை பதிவு", "Manual journal")}</button>}>
      <Tabs value={tab} onChange={setTab} tabs={[["accounts", t("கணக்குகள்", "Chart of accounts")], ["journal", t("நாட்குறிப்பு", "Journal")]]} />
      {tab === "accounts" && (accs.loading && !accs.data ? <Loading /> : <Card flush><Table rowKey={(a) => a.account_id} rows={accs.data?.rows ?? []} onRowClick={(a) => setStmtCode(a.code)} cols={[
        { header: t("குறியீடு", "Code"), render: (a) => <span className="mono">{a.code}</span> }, { header: t("கணக்கு", "Account"), render: (a) => <b>{a.name}</b> }, { header: t("வகை", "Type"), render: (a) => <Badge tone={kindTone(a.kind)}>{a.kind}</Badge> },
        { header: t("பற்று", "Debit"), num: true, render: (a) => rupees(a.debit) }, { header: t("வரவு", "Credit"), num: true, render: (a) => rupees(a.credit) }]} /></Card>)}
      {tab === "journal" && (jr.loading && !jr.data ? <Loading /> : jr.data && <Card flush><Table rowKey={(j) => j.journal_id} rows={jr.data.rows} onRowClick={(j) => setJid(j.journal_id)} cols={[
        { header: t("எண்", "No."), render: (j) => <b>{j.document_no}</b> }, { header: t("நாள்", "Date"), render: (j) => niceDate(j.posted_on) }, { header: t("மூலம்", "Source"), render: (j) => <Badge>{j.source_type}</Badge> }, { header: t("விவரம்", "Narration"), render: (j) => j.narration },
        { header: t("தொகை", "Amount"), num: true, render: (j) => rupees(j.amount) }]} /><Pager page={page} total={jr.data.total} limit={jr.data.limit} onPage={setPage} /></Card>)}

      <Dialog open={!!jid} wide title={entry.data ? `${t("பதிவு", "Entry")} ${entry.data.entry.document_no}` : ""} onClose={() => setJid(null)}>
        {entry.data && <div className="col"><div className="muted">{niceDate(entry.data.entry.posted_on)} · {entry.data.entry.source_type} · {entry.data.entry.narration}</div>
          <Table rowKey={(_, i) => i} rows={entry.data.lines} cols={[{ header: t("குறியீடு", "Code"), render: (l) => <span className="mono">{l.code}</span> }, { header: t("கணக்கு", "Account"), render: (l) => l.name }, { header: t("பற்று", "Debit"), num: true, render: (l) => (l.debit ? rupees(l.debit) : "") }, { header: t("வரவு", "Credit"), num: true, render: (l) => (l.credit ? rupees(l.credit) : "") }]} /></div>}
      </Dialog>
      <Dialog open={!!stmtCode} wide title={stmt.data ? `${stmt.data.account.code} · ${stmt.data.account.name}` : ""} onClose={() => setStmtCode(null)}>
        <div className="col"><div className="row" style={{ maxWidth: 480 }}><DateInput label={t("முதல்", "From")} value={from} onChange={setFrom} /><DateInput label={t("வரை", "To")} value={to} onChange={setTo} /></div>
          {stmt.loading && !stmt.data ? <Loading /> : stmt.data && <><div className="row"><span className="muted">{t("தொடக்க இருப்பு", "Opening")}: <b>{rupees(stmt.data.opening_balance)}</b></span><span className="muted right">{t("இறுதி இருப்பு", "Closing")}: <b>{rupees(stmt.data.closing_balance)}</b></span></div>
            <Table rowKey={(_, i) => i} rows={stmt.data.lines} cols={[{ header: t("நாள்", "Date"), render: (l) => niceDate(l.posted_on) }, { header: t("எண்", "No."), render: (l) => l.document_no }, { header: t("விவரம்", "Narration"), render: (l) => l.narration }, { header: t("பற்று", "Debit"), num: true, render: (l) => (l.debit ? rupees(l.debit) : "") }, { header: t("வரவு", "Credit"), num: true, render: (l) => (l.credit ? rupees(l.credit) : "") }, { header: t("இருப்பு", "Balance"), num: true, render: (l) => rupees(l.balance) }]} /></>}</div>
      </Dialog>
      <Dialog open={newOpen} wide title={t("கைமுறை நாட்குறிப்பு பதிவு", "Manual journal entry")} onClose={() => setNewOpen(false)} footer={<><button className="btn" onClick={() => setNewOpen(false)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy} onClick={post_}>{t("பதிவு செய்", "Post entry")}</button></>}>
        <div className="col"><div className="grid g2"><Field label={t("நாள்", "Date")}><input type="date" value={d} max={me?.today} onChange={(e) => setD(e.target.value)} /></Field><Field label={t("விவரம்", "Narration")} required><input value={narr} onChange={(e) => setNarr(e.target.value)} /></Field></div>
          <div className="tablewrap"><table><thead><tr><th>{t("கணக்கு", "Account")}</th><th className="num">{t("பற்று ₹", "Debit ₹")}</th><th className="num">{t("வரவு ₹", "Credit ₹")}</th></tr></thead><tbody>
            {lines.map((l, i) => <tr key={i}><td><select aria-label={t("கணக்கு", "Account")} value={l.account_code} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, account_code: e.target.value } : x)))}><option value="">—</option>{(accs.data?.rows ?? []).map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}</select></td>
              <td className="num"><input aria-label={t("பற்று", "Debit")} className="inline" inputMode="decimal" value={l.debit} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, debit: e.target.value } : x)))} /></td>
              <td className="num"><input aria-label={t("வரவு", "Credit")} className="inline" inputMode="decimal" value={l.credit} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, credit: e.target.value } : x)))} /></td></tr>)}</tbody></table></div>
          <div><button className="btn sm" onClick={() => setLines([...lines, { account_code: "", debit: "", credit: "" }])}>{t("வரி சேர்", "Add line")}</button></div>
          <Alert tone="info">{t("பற்றும் வரவும் சமமாக இருக்க வேண்டும்", "Total debits must equal total credits")}</Alert>{err && <Alert>{err}</Alert>}</div>
      </Dialog>
    </Page>
  );
}
export default function Pg() { return <Shell><Books /></Shell>; }
