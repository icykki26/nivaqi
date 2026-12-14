// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
"use client";
import { useEffect, useState } from "react";
import { useAuth } from "../../lib/uLnuzaivu";
import { useLang } from "../../lib/mozi";
import { Alert, Field, Icon } from "../../components/kURukaL";

const DEMO = [
  { login: "admin", password: "admin123", ta: "நிர்வாகி — எல்லாம்", en: "Administrator — everything" },
  { login: "pharmacist", password: "pharma123", ta: "மருந்தாளர் — விற்பனை, மருந்தகம்", en: "Pharmacist — sales & pharmacy" },
  { login: "accountant", password: "books123", ta: "கணக்காளர் — கணக்கு, அறிக்கை", en: "Accountant — books & reports" },
  { login: "storekeeper", password: "store123", ta: "சரக்காளர் — கொள்முதல், சரக்கு", en: "Storekeeper — purchases & stock" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { lang, setLang, t } = useLang();
  const [demo, setDemo] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  // the demo users and the filled-in form exist only when the server says it is a demo (NIVAQI_DEMO=1 on the web server)
  useEffect(() => { fetch("/config.json").then((r) => r.json()).then((c) => { if (c?.demo === true) { setDemo(true); setName("admin"); setPassword("admin123"); } }).catch(() => {}); }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e?: React.FormEvent, n = name, p = password) => {
    e?.preventDefault(); setBusy(true); setError("");
    try { await login(n, p); window.location.href = "/"; }
    catch (x) { setError(x instanceof Error ? x.message : String(x)); setBusy(false); }
  };
  return (
    <div className="login">
      <div className="hero">
        <div className="row"><span className="logo" style={{ width: 46, height: 46, borderRadius: 13, background: "linear-gradient(135deg,#19b394,#0b7a6b)", display: "grid", placeItems: "center" }}><Icon name="pill" size={26} /></span><b style={{ fontSize: "1.5rem" }}>nivaqi</b></div>
        <h1>{t("மருந்தகத்தை ஒரே இடத்தில் நடத்துங்கள்", "Run the whole pharmacy from one place")}</h1>
        <p>{t("விற்பனை, கொள்முதல், சரக்கு, மருந்தக விதிகள், கணக்கியல் — ஒவ்வொரு விற்பனையும் தானாகவே கணக்கில் பதிவாகும்.", "Sales, purchases, stock, pharmacy rules and accounts — every sale posts itself to the books.")}</p>
        <ul>
          <li>{t("காலாவதி நெருங்கும் மருந்துகள் முதலில் விற்கப்படும் (FEFO)", "Earliest-expiry batch is sold first (FEFO)")}</li>
          <li>{t("அட்டவணை மருந்துகளுக்கு மருந்துச்சீட்டு பதிவு", "Prescription capture for scheduled drugs")}</li>
          <li>{t("ஜிஎஸ்டி பிரிப்பு, திருப்பங்கள், செலுத்தல்கள்", "GST split, returns and vendor payments")}</li>
          <li>{t("பேரேடு, இருப்புநிலை, இலாப நட்டம்", "Ledger, balance sheet, profit & loss")}</li>
        </ul>
      </div>
      <div className="formside"><div className="formbox">
        <div className="row"><h1>{t("உள்நுழைக", "Sign in")}</h1><div className="seg right"><button className={lang === "ta" ? "on" : ""} onClick={() => setLang("ta")}>த</button><button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>EN</button></div></div>
        {demo && <p className="muted">{t("டெமோ நிறுவனம்: அன்னை மெடிக்கல்ஸ்", "Demo company: Annai Medicals")}</p>}
        <form className="col" onSubmit={submit}>
          <Field label={t("பயனர் பெயர்", "User name")}><input value={name} onChange={(e) => setName(e.target.value)} autoFocus autoComplete="username" /></Field>
          <Field label={t("கடவுச்சொல்", "Password")}><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
          {error && <Alert>{error}</Alert>}
          <button className="btn primary lg block" disabled={busy}>{busy ? "…" : t("உள்நுழை", "Sign in")}</button>
        </form>
        {demo && <>
        <h3 style={{ marginTop: "1.4rem" }}>{t("டெமோ பயனர்கள்", "Demo users")}</h3>
        <div className="demo-users">{DEMO.map((d) => <button key={d.login} onClick={() => { setName(d.login); setPassword(d.password); submit(undefined, d.login, d.password); }}>
          <b>{d.login}</b> <span className="muted small">/ {d.password}</span><div className="small muted">{lang === "ta" ? d.ta : d.en}</div></button>)}</div>
        </>}
      </div></div>
    </div>
  );
}
