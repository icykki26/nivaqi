// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The frame every signed-in screen sits in: side menu by module, top bar with the company, the date and the language switch.
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "../lib/uLnuzaivu";
import { useLang } from "../lib/mozi";
import { P } from "../lib/aNukkam";
import { niceDate } from "../lib/paNam";
import { Icon, Loading } from "./kURukaL";

type Item = { href: string; ta: string; en: string; icon: string; perm?: string };
type Group = { ta: string; en: string; items: Item[] };
const GROUPS: Group[] = [
  { ta: "முகப்பு", en: "Overview", items: [{ href: "/", ta: "முகப்பு", en: "Dashboard", icon: "home" }] },
  { ta: "விற்பனை", en: "Sales", items: [
    { href: "/viRpaZY/", ta: "கவுண்டர் விற்பனை", en: "Counter sale (POS)", icon: "cart", perm: P.saleCreate },
    { href: "/viRpaZY/pattiyal/", ta: "விலைப்பட்டியல்கள்", en: "Invoices & returns", icon: "receipt", perm: P.saleRead }] },
  { ta: "கொள்முதல்", en: "Purchases", items: [
    { href: "/koLmuqal/puqiyaqu/", ta: "புதிய கொள்முதல்", en: "New purchase bill", icon: "plus", perm: P.purchaseCreate },
    { href: "/koLmuqal/", ta: "கொள்முதல் பட்டியல்", en: "Bills & payments", icon: "truck", perm: P.purchaseRead }] },
  { ta: "சரக்கு", en: "Inventory", items: [{ href: "/carakku/", ta: "சரக்கு", en: "Stock & expiry", icon: "box", perm: P.stockRead },
    { href: "/paNtam/", ta: "பொருட்கள்", en: "Products", icon: "tag", perm: P.productRead }] },
  { ta: "மருந்தகம்", en: "Pharmacy", items: [{ href: "/marunqakam/", ta: "மருந்தகப் பதிவேடு", en: "Registers & Rx", icon: "pill", perm: P.pharmacyRead }] },
  { ta: "கணக்கியல்", en: "Accounting", items: [
    { href: "/kaNakkiyal/", ta: "கணக்குகள்", en: "Ledger & journal", icon: "book", perm: P.ledgerRead },
    { href: "/aRikkYkaL/", ta: "அறிக்கைகள்", en: "Reports", icon: "chart", perm: P.reportRead }] },
  { ta: "பங்காளிகள்", en: "Partners", items: [{ href: "/pawkALikaL/", ta: "வாடிக்கையாளர் / விற்பனையாளர்", en: "Customers & vendors", icon: "users", perm: P.partnerRead }] },
  { ta: "அமைப்பு", en: "Settings", items: [{ href: "/amaippu/", ta: "பயனர், வரி, கடவுச்சொல்", en: "Users, tax rates, password", icon: "shield" }] },
];

export function Shell({ children }: { children: ReactNode }) {
  const { me, ready, can, logout } = useAuth();
  const { lang, setLang, t } = useLang();
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { if (ready && !me) window.location.href = "/uLnuzaivu/"; }, [ready, me]);
  if (!ready || !me) return <Loading />;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")) && !(href === "/viRpaZY/" && path.startsWith("/viRpaZY/pattiyal")) && !(href === "/koLmuqal/" && path.startsWith("/koLmuqal/puqiyaqu")));
  return (
    <div className="shell">
      <a href="#main" className="skip">{t("உள்ளடக்கத்துக்குச் செல்", "Skip to content")}</a>
      <aside className={`side ${open ? "open" : ""}`}>
        <div className="brand"><span className="logo"><Icon name="pill" size={22} /></span><div><b>nivaqi</b><small>{t("மருந்தக நிர்வாகம்", "Pharmacy ERP")}</small></div></div>
        {GROUPS.map((g) => {
          const items = g.items.filter((i) => !i.perm || can(i.perm));
          if (!items.length) return null;
          return (<div className="navgroup" key={g.en}><h4>{lang === "ta" ? g.ta : g.en}</h4>
            {items.map((i) => <Link key={i.href} href={i.href} className={`navlink ${active(i.href) ? "active" : ""}`}><Icon name={i.icon} />{lang === "ta" ? i.ta : i.en}</Link>)}</div>);
        })}
        <div className="sidefoot"><div>{me.user.name}</div><div className="small">@{me.user.login}</div></div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar noprint">
          <button className="btn sm menu-btn" onClick={() => setOpen(true)} aria-label="menu"><Icon name="menu" /></button>
          <span className="co">{me.company.name}</span><span className="date">· {niceDate(me.today)}</span>
          <span className="right" />
          <div className="seg"><button className={lang === "ta" ? "on" : ""} onClick={() => setLang("ta")}>தமிழ்</button><button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>English</button></div>
          <button className="btn sm" onClick={logout}><Icon name="out" size={16} />{t("வெளியேறு", "Sign out")}</button>
        </header>
        <main id="main" className="content">{children}</main>
      </div>
    </div>
  );
}
