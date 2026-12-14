// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Settings: your password, the people who may sign in, and the statutory tables the owner keeps (tax rates, drug schedules).
// The program ships with no real tax rate and no real drug schedule: every row here is entered by the owner with its source, and is
// flagged "verified" only after somebody has checked it against that source.
"use client";
import { useEffect, useState } from "react";
import { Shell } from "../../components/kuTu";
import { Alert, Badge, Card, Dialog, Field, Icon, Loading, Page, Table, Tabs, useData, useToast } from "../../components/kURukaL";
import { get, post, P } from "../../lib/aNukkam";
import { useLang } from "../../lib/mozi";
import { localDate, niceDate } from "../../lib/paNam";
import { useAuth } from "../../lib/uLnuzaivu";

type User = { user_id: number; login: string; display_name: string; active: boolean; locked: boolean; roles: string };
type Role = { role_id: number; name: string; permissions: string };
type Rate = { tax_rate_id: number; hsn: string; rate_text: string; effective_from: string; effective_to: string | null; verified: boolean; source: string; products: number };
type Sched = { code: string; requires_prescription: boolean; register_required: boolean; effective_from: string; source: string; verified: boolean; products: number };

function Password() {
  const { t } = useLang(); const { toast } = useToast();
  const [cur, setCur] = useState(""); const [nw, setNw] = useState(""); const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const save = async () => {
    setErr("");
    if (nw.length < 10) { setErr(t("புதிய கடவுச்சொல் குறைந்தது 10 எழுத்துகள்", "The new password needs at least 10 characters")); return; }
    if (nw !== again) { setErr(t("இரண்டும் ஒன்றாக இல்லை", "The two new passwords differ")); return; }
    setBusy(true);
    try { await post("/auth/password", { current_password: cur, new_password: nw }); toast(t("கடவுச்சொல் மாற்றப்பட்டது", "Password changed"), "ok"); setCur(""); setNw(""); setAgain(""); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  return (<Card title={t("என் கடவுச்சொல்", "My password")}><div className="col" style={{ maxWidth: 420 }}>
    <Field label={t("தற்போதைய கடவுச்சொல்", "Current password")}><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></Field>
    <Field label={t("புதிய கடவுச்சொல்", "New password")} hint={t("குறைந்தது 10 எழுத்துகள்", "At least 10 characters")}><input type="password" value={nw} onChange={(e) => setNw(e.target.value)} autoComplete="new-password" /></Field>
    <Field label={t("மீண்டும் உள்ளிடுக", "Repeat the new password")}><input type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" /></Field>
    {err && <Alert>{err}</Alert>}
    <div><button className="btn primary" disabled={busy || !cur || !nw} onClick={save}>{t("மாற்று", "Change password")}</button></div></div></Card>);
}

function Users() {
  const { t } = useLang(); const { toast } = useToast(); const { can, me } = useAuth();
  const users = useData(() => get<{ rows: User[] }>("/users"), []);
  const roles = useData(() => get<{ rows: Role[] }>("/roles"), []);
  const [add, setAdd] = useState(false); const [edit, setEdit] = useState<User | null>(null);
  const [f, setF] = useState({ login: "", display_name: "", password: "", role: "" });
  const [pw, setPw] = useState(""); const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const write = can(P.usersWrite);
  const create = async () => {
    setBusy(true); setErr("");
    try { await post("/users", { login: f.login.trim(), display_name: f.display_name.trim(), password: f.password, role: f.role }); toast(t("பயனர் சேர்க்கப்பட்டார்", "User added"), "ok"); setAdd(false); setF({ login: "", display_name: "", password: "", role: "" }); users.reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const update = async (body: Record<string, unknown>) => {
    if (!edit) return; setBusy(true); setErr("");
    try { await post("/users/update", { user_id: edit.user_id, ...body }); toast(t("மாற்றப்பட்டது", "Saved"), "ok"); setEdit(null); setPw(""); users.reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  return (<div className="col">
    {write && <div><button className="btn primary" onClick={() => { setAdd(true); setErr(""); setF({ ...f, role: roles.data?.rows[0]?.name ?? "" }); }}><Icon name="plus" size={16} />{t("புதிய பயனர்", "Add user")}</button></div>}
    {users.loading && !users.data ? <Loading /> : <Card flush><Table rowKey={(u) => u.user_id} rows={users.data?.rows ?? []} onRowClick={write ? (u) => { setEdit(u); setErr(""); setRole(u.roles.split(", ")[0] ?? ""); } : undefined} cols={[
      { header: t("உள்நுழைவு", "Login"), render: (u) => <b>{u.login}</b> }, { header: t("பெயர்", "Name"), render: (u) => u.display_name }, { header: t("பாத்திரம்", "Role"), render: (u) => u.roles },
      { header: t("நிலை", "Status"), render: (u) => (u.active ? (u.locked ? <Badge tone="warn">{t("பூட்டு", "locked")}</Badge> : <Badge tone="ok">{t("இயங்குகிறது", "active")}</Badge>) : <Badge tone="bad">{t("முடக்கம்", "off")}</Badge>) }]} /></Card>}
    <Card title={t("பாத்திரங்களும் உரிமைகளும்", "Roles and what each may do")} flush><Table rowKey={(r) => r.role_id} rows={roles.data?.rows ?? []} cols={[{ header: t("பாத்திரம்", "Role"), render: (r) => <b>{r.name}</b> }, { header: t("உரிமைகள்", "Permissions"), render: (r) => <span className="small mono">{r.permissions === "*" ? t("எல்லாம்", "everything") : r.permissions}</span> }]} /></Card>
    <Dialog open={add} title={t("புதிய பயனர்", "Add a user")} onClose={() => setAdd(false)} footer={<><button className="btn" onClick={() => setAdd(false)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy} onClick={create}>{t("சேர்", "Add")}</button></>}>
      <div className="col"><Field label={t("உள்நுழைவு பெயர்", "Login")} required><input value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} autoComplete="off" /></Field>
        <Field label={t("பெயர்", "Name")} required><input value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} /></Field>
        <Field label={t("தொடக்க கடவுச்சொல்", "Starting password")} required hint={t("குறைந்தது 10 எழுத்துகள்; பயனர் தன் அமைப்பில் மாற்றலாம்", "At least 10 characters; the user can change it under Settings")}><input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" /></Field>
        <Field label={t("பாத்திரம்", "Role")} required><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{(roles.data?.rows ?? []).map((r) => <option key={r.role_id} value={r.name}>{r.name}</option>)}</select></Field>
        {err && <Alert>{err}</Alert>}</div></Dialog>
    <Dialog open={!!edit} title={edit ? `${edit.login} — ${edit.display_name}` : ""} onClose={() => setEdit(null)}>
      {edit && <div className="col">
        <div className="grid g2"><Field label={t("பாத்திரம்", "Role")}><select value={role} onChange={(e) => setRole(e.target.value)}>{(roles.data?.rows ?? []).map((r) => <option key={r.role_id} value={r.name}>{r.name}</option>)}</select></Field>
          <div style={{ alignSelf: "flex-end" }}><button className="btn" disabled={busy || role === edit.roles} onClick={() => update({ role })}>{t("பாத்திரத்தை மாற்று", "Change role")}</button></div></div>
        <div className="grid g2"><Field label={t("புதிய கடவுச்சொல் (மீட்டமை)", "New password (reset)")}><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
          <div style={{ alignSelf: "flex-end" }}><button className="btn" disabled={busy || pw.length < 10} onClick={() => update({ password: pw })}>{t("கடவுச்சொல்லை மீட்டமை", "Reset password")}</button></div></div>
        <div>{edit.active ? <button className="btn danger" disabled={busy || edit.user_id === me?.user.user_id} onClick={() => update({ active: false })}>{t("பயனரை முடக்கு", "Switch user off")}</button> : <button className="btn primary" disabled={busy} onClick={() => update({ active: true })}>{t("மீண்டும் இயக்கு", "Switch user on")}</button>}
          {edit.user_id === me?.user.user_id && <span className="muted small"> {t("உங்களையே முடக்க முடியாது", "You cannot switch yourself off")}</span>}</div>
        {err && <Alert>{err}</Alert>}</div>}
    </Dialog>
  </div>);
}

function Law() {
  const { t } = useLang(); const { toast } = useToast(); const { can, me } = useAuth();
  const write = can(P.lawWrite);
  const rates = useData(() => get<{ rows: Rate[] }>("/tax-rates"), []);
  const sched = useData(() => get<{ rows: Sched[] }>("/pharmacy/schedules"), []);
  const [rOpen, setROpen] = useState(false); const [sOpen, setSOpen] = useState(false);
  const [rf, setRf] = useState({ hsn: "", rate_text: "", effective_from: localDate(), source: "", verified: false });
  const [sf, setSf] = useState({ code: "", requires_prescription: true, register_required: true, effective_from: localDate(), source: "", verified: false });
  const [vr, setVr] = useState<{ kind: "rate" | "sched"; row: Rate | Sched } | null>(null); const [vs, setVs] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const run = async (fn: () => Promise<unknown>, done: () => void) => { setBusy(true); setErr(""); try { await fn(); toast(t("சேமிக்கப்பட்டது", "Saved"), "ok"); done(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } setBusy(false); };
  const unver = (rates.data?.rows.filter((r) => !r.verified).length ?? 0) + (sched.data?.rows.filter((r) => !r.verified).length ?? 0);
  return (<div className="col">
    <Alert tone={unver ? "warn" : "ok"}>{unver ? t(`${unver} வரிசைகள் இன்னும் சரிபார்க்கப்படவில்லை. வரி வீதமும் மருந்து அட்டவணையும் சட்டப்படி உள்ளதை நீங்கள் மூலத்துடன் ஒப்பிட்டு உறுதிசெய்யுங்கள்.`, `${unver} rows are not verified yet. Check each tax rate and schedule against its source and mark it verified.`) : t("எல்லா வரிசைகளும் சரிபார்க்கப்பட்டவை", "Every row has been verified")}</Alert>
    <Card title={t("வரி வீதங்கள்", "Tax rates")} actions={write && <button className="btn sm" onClick={() => { setROpen(true); setErr(""); }}><Icon name="plus" size={14} />{t("வீதம் சேர்", "Add rate")}</button>} flush>
      <Table rowKey={(r) => r.tax_rate_id} rows={rates.data?.rows ?? []} empty={t("வரி வீதம் இல்லை — பொருள்கள் விற்க முதலில் சேர்க்கவும்", "No tax rates yet: add them before selling")} cols={[
        { header: t("குறியீடு (HSN)", "Tax code (HSN)"), render: (r) => <b>{r.hsn}</b> }, { header: t("வீதம் %", "Rate %"), num: true, render: (r) => r.rate_text }, { header: t("முதல்", "From"), render: (r) => niceDate(r.effective_from) },
        { header: t("வரை", "To"), render: (r) => (r.effective_to ? niceDate(r.effective_to) : t("நடப்பில்", "in force")) }, { header: t("பொருள்கள்", "Products"), num: true, render: (r) => r.products },
        { header: t("சரிபார்ப்பு", "Verified"), render: (r) => (r.verified ? <Badge tone="ok">{t("ஆம்", "yes")}</Badge> : <Badge tone="warn">{t("இல்லை", "no")}</Badge>) }, { header: t("மூலம்", "Source"), render: (r) => <span className="small">{r.source}</span> },
        ...(write ? [{ header: "", render: (r: Rate) => <button className="btn sm" onClick={() => { setVr({ kind: "rate", row: r }); setVs(r.source); setErr(""); }}>{t("சரிபார்", "Verify")}</button> }] : [])]} /></Card>
    <Card title={t("மருந்து அட்டவணைகள்", "Drug schedules")} actions={write && <button className="btn sm" onClick={() => { setSOpen(true); setErr(""); }}><Icon name="plus" size={14} />{t("அட்டவணை சேர்", "Add schedule")}</button>} flush>
      <Table rowKey={(r) => `${r.code}${r.effective_from}`} rows={sched.data?.rows ?? []} empty={t("அட்டவணை இல்லை", "No schedules yet")} cols={[
        { header: t("குறியீடு", "Code"), render: (r) => <b>{r.code}</b> }, { header: t("சீட்டு தேவை", "Prescription"), render: (r) => (r.requires_prescription ? t("ஆம்", "yes") : t("இல்லை", "no")) }, { header: t("பதிவேடு", "Register"), render: (r) => (r.register_required ? t("ஆம்", "yes") : t("இல்லை", "no")) },
        { header: t("முதல்", "From"), render: (r) => niceDate(r.effective_from) }, { header: t("பொருள்கள்", "Products"), num: true, render: (r) => r.products }, { header: t("சரிபார்ப்பு", "Verified"), render: (r) => (r.verified ? <Badge tone="ok">{t("ஆம்", "yes")}</Badge> : <Badge tone="warn">{t("இல்லை", "no")}</Badge>) },
        { header: t("மூலம்", "Source"), render: (r) => <span className="small">{r.source}</span> }, ...(write ? [{ header: "", render: (r: Sched) => <button className="btn sm" onClick={() => { setVr({ kind: "sched", row: r }); setVs(r.source); setErr(""); }}>{t("சரிபார்", "Verify")}</button> }] : [])]} /></Card>
    <Dialog open={rOpen} title={t("வரி வீதம் சேர்", "Add a tax rate")} onClose={() => setROpen(false)} footer={<><button className="btn" onClick={() => setROpen(false)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy} onClick={() => run(() => post("/tax-rates", { hsn: rf.hsn.trim(), rate_text: rf.rate_text.trim(), effective_from: rf.effective_from, source: rf.source, verified: rf.verified }), () => { setROpen(false); rates.reload(); })}>{t("சேமி", "Save")}</button></>}>
      <div className="col"><div className="grid g2"><Field label={t("குறியீடு (HSN)", "Tax code (HSN)")} required><input value={rf.hsn} onChange={(e) => setRf({ ...rf, hsn: e.target.value })} /></Field><Field label={t("வீதம் %", "Rate %")} required hint="12 · 2.5"><input value={rf.rate_text} inputMode="decimal" onChange={(e) => setRf({ ...rf, rate_text: e.target.value })} /></Field></div>
        <Field label={t("இந்த நாள் முதல்", "In force from")} required hint={t("முந்தைய வீதம் முந்தைய நாளுடன் முடியும்", "An earlier open rate for this code ends the day before")}><input type="date" value={rf.effective_from} onChange={(e) => setRf({ ...rf, effective_from: e.target.value })} /></Field>
        <Field label={t("மூலம் (அறிவிப்பு எண், நாள்)", "Source (notification number and date)")} required><input value={rf.source} onChange={(e) => setRf({ ...rf, source: e.target.value })} /></Field>
        <label className="row"><input type="checkbox" checked={rf.verified} onChange={(e) => setRf({ ...rf, verified: e.target.checked })} /> {t("மூலத்துடன் சரிபார்த்தேன்", "I have checked this against its source")}</label>{err && <Alert>{err}</Alert>}</div></Dialog>
    <Dialog open={sOpen} title={t("மருந்து அட்டவணை சேர்", "Add a drug schedule")} onClose={() => setSOpen(false)} footer={<><button className="btn" onClick={() => setSOpen(false)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy} onClick={() => run(() => post("/schedules", { code: sf.code.trim(), requires_prescription: sf.requires_prescription, register_required: sf.register_required, effective_from: sf.effective_from, source: sf.source, verified: sf.verified }), () => { setSOpen(false); sched.reload(); })}>{t("சேமி", "Save")}</button></>}>
      <div className="col"><Field label={t("குறியீடு", "Schedule code")} required><input value={sf.code} onChange={(e) => setSf({ ...sf, code: e.target.value })} /></Field>
        <label className="row"><input type="checkbox" checked={sf.requires_prescription} onChange={(e) => setSf({ ...sf, requires_prescription: e.target.checked })} /> {t("மருந்துச்சீட்டு தேவை", "Needs a prescription")}</label>
        <label className="row"><input type="checkbox" checked={sf.register_required} onChange={(e) => setSf({ ...sf, register_required: e.target.checked })} /> {t("பதிவேட்டில் பதிய வேண்டும்", "Each sale goes in the register")}</label>
        <Field label={t("இந்த நாள் முதல்", "In force from")} required><input type="date" value={sf.effective_from} onChange={(e) => setSf({ ...sf, effective_from: e.target.value })} /></Field>
        <Field label={t("மூலம்", "Source")} required><input value={sf.source} onChange={(e) => setSf({ ...sf, source: e.target.value })} /></Field>
        <label className="row"><input type="checkbox" checked={sf.verified} onChange={(e) => setSf({ ...sf, verified: e.target.checked })} /> {t("மூலத்துடன் சரிபார்த்தேன்", "I have checked this against its source")}</label>{err && <Alert>{err}</Alert>}</div></Dialog>
    <Dialog open={!!vr} title={t("சரிபார்ப்பு", "Verify against the source")} onClose={() => setVr(null)} footer={<><button className="btn" onClick={() => setVr(null)}>{t("மூடு", "Cancel")}</button><button className="btn primary" disabled={busy || vs.trim().length < 10} onClick={() => run(() => (vr!.kind === "rate" ? post("/tax-rates/verify", { tax_rate_id: (vr!.row as Rate).tax_rate_id, verified: true, source: vs }) : post("/schedules/verify", { code: (vr!.row as Sched).code, effective_from: (vr!.row as Sched).effective_from, verified: true, source: vs })), () => { setVr(null); rates.reload(); sched.reload(); })}>{t("சரிபார்த்ததாகக் குறி", "Mark verified")}</button></>}>
      <div className="col"><Field label={t("மூலம் — எதனுடன் சரிபார்த்தீர்கள்", "Source — what you checked it against")} required hint={t("குறைந்தது 10 எழுத்துகள்", "At least 10 characters")}><input value={vs} onChange={(e) => setVs(e.target.value)} /></Field>{err && <Alert>{err}</Alert>}
        <div className="small muted">{t("சரிபார்ப்பவர்", "Checked by")}: {me?.user.name}</div></div></Dialog>
  </div>);
}

function Settings() {
  const { t } = useLang(); const { can } = useAuth();
  const tabs: ["pw" | "users" | "law", string][] = [["pw", t("என் கடவுச்சொல்", "My password")]];
  if (can(P.usersRead)) tabs.push(["users", t("பயனர்கள்", "Users")]);
  if (can(P.lawRead)) tabs.push(["law", t("வரி, மருந்து அட்டவணை", "Tax rates & schedules")]);
  const [tab, setTab] = useState<"pw" | "users" | "law">("pw");
  useEffect(() => { const x = new URLSearchParams(window.location.search).get("tab"); if ((x === "users" && can(P.usersRead)) || (x === "law" && can(P.lawRead))) setTab(x); }, [can]);
  return (<Page title={t("அமைப்பு", "Settings")}><Tabs value={tab} onChange={setTab} tabs={tabs} />{tab === "pw" && <Password />}{tab === "users" && <Users />}{tab === "law" && <Law />}</Page>);
}
export default function Pg() { return <Shell><Settings /></Shell>; }
