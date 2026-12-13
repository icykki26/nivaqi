// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The small parts every screen is built from: page heading, card, stat tile, table, dialog, tabs, field, toast, loading hook, icons.
"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLang } from "../lib/mozi";

const ICONS: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  cart: "M3 4h2l2.4 11.2a2 2 0 002 1.6h7.4a2 2 0 002-1.5L20.5 8H6M9 21a1 1 0 100-2 1 1 0 000 2zm9 0a1 1 0 100-2 1 1 0 000 2z",
  truck: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z",
  box: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8",
  pill: "M10.5 3.5a5 5 0 017 7l-7 7a5 5 0 01-7-7zM8 8l7 7",
  book: "M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  users: "M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-1a4 4 0 00-3-3.9M16 4.1a3.5 3.5 0 010 6.8",
  tag: "M3 12V4h8l10 10-8 8zM8 8h.01",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3",
  alert: "M12 9v4m0 4h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  clock: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z",
  rupee: "M7 5h10M7 9h10M7 5c5 0 6 2.5 6 4s-1 4-6 4l6 6",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6L6 18",
  check: "M5 13l4 4L19 7",
  out: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9",
  menu: "M4 6h16M4 12h16M4 18h16",
  print: "M7 9V3h10v6M7 17H5a2 2 0 01-2-2v-4a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2h-2M7 14h10v7H7z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  file: "M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5",
};
export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name] ?? ICONS.list} /></svg>;
}

export function Page({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  return (<div>
    <div className="pagehead"><div><h1>{title}</h1>{subtitle && <div className="sub">{subtitle}</div>}</div>{actions && <div className="actions noprint">{actions}</div>}</div>
    {children}
  </div>);
}
export function Card({ title, actions, flush, children, className = "" }: { title?: string; actions?: ReactNode; flush?: boolean; children: ReactNode; className?: string }) {
  return (<section className={`card ${flush ? "flush" : ""} ${className}`}>
    {(title || actions) && <div className="cardhead" style={flush ? { padding: "1rem 1.2rem 0" } : undefined}>{title && <h2>{title}</h2>}{actions && <div className="right row">{actions}</div>}</div>}
    {children}
  </section>);
}
export function Stat({ label, value, hint, icon, tone = "" }: { label: string; value: ReactNode; hint?: ReactNode; icon: string; tone?: "" | "warn" | "bad" | "info" }) {
  return (<div className={`card stat ${tone}`}><span className="ico"><Icon name={icon} /></span><div className="label">{label}</div><div className="value">{value}</div>{hint && <div className="hint">{hint}</div>}</div>);
}
export function Badge({ tone = "", children }: { tone?: "" | "ok" | "bad" | "warn" | "info" | "primary"; children: ReactNode }) { return <span className={`badge ${tone}`}>{children}</span>; }
export function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (<label className="field"><span>{label}{required && <span className="req"> *</span>}</span>{children}{hint && <span className="small muted" style={{ fontWeight: 400 }}>{hint}</span>}</label>);
}
export function Alert({ tone = "err", children }: { tone?: "err" | "warn" | "info" | "ok"; children: ReactNode }) { return <div className={`alert ${tone}`} role={tone === "err" ? "alert" : undefined}>{children}</div>; }
export function Loading() { const { t } = useLang(); return <div className="loading"><span className="spinner" /><div style={{ marginTop: ".6rem" }}>{t("ஏற்றுகிறது…", "Loading…")}</div></div>; }
export function Empty({ children, icon = "box" }: { children: ReactNode; icon?: string }) { return <div className="empty"><div className="big"><Icon name={icon} size={34} /></div><div>{children}</div></div>; }

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (t: T) => void }) {
  return <div className="tabs" role="tablist">{tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={value === k} className={`tab ${value === k ? "active" : ""}`} onClick={() => onChange(k)}>{label}</button>)}</div>;
}
export function Seg<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return <div className="seg">{options.map(([k, label]) => <button key={k} className={value === k ? "on" : ""} onClick={() => onChange(k)} type="button">{label}</button>)}</div>;
}

export function Dialog({ open, title, onClose, children, footer, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open, onClose]);
  if (!open) return null;
  return (<div className="dialog-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className={`dialog ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
      <header><h2>{title}</h2><button className="btn ghost sm right" onClick={onClose} aria-label="close"><Icon name="x" /></button></header>
      <div className="body">{children}</div>
      {footer && <footer>{footer}</footer>}
    </div>
  </div>);
}

export type Col<T> = { header: string; render: (r: T, i: number) => ReactNode; num?: boolean; className?: string };
export function Table<T>({ cols, rows, rowKey, onRowClick, foot, empty }: { cols: Col<T>[]; rows: T[]; rowKey: (r: T, i: number) => string | number; onRowClick?: (r: T) => void; foot?: ReactNode; empty?: ReactNode }) {
  const { t } = useLang();
  if (!rows.length) return <Empty>{empty ?? t("பதிவுகள் இல்லை", "Nothing to show")}</Empty>;
  return (<div className="tablewrap"><table><thead><tr>{cols.map((c, i) => <th key={i} className={c.num ? "num" : ""}>{c.header}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={rowKey(r, i)} className={onRowClick ? "click" : ""} onClick={onRowClick ? () => onRowClick(r) : undefined}>{cols.map((c, j) => <td key={j} className={`${c.num ? "num" : ""} ${c.className ?? ""}`}>{c.render(r, i)}</td>)}</tr>)}</tbody>
    {foot && <tfoot>{foot}</tfoot>}</table></div>);
}

export function Pager({ page, total, limit, onPage }: { page: number; total: number; limit: number; onPage: (p: number) => void }) {
  const { t } = useLang();
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (<div className="row" style={{ padding: ".7rem 1rem", justifyContent: "flex-end" }}><span className="muted small">{t(`பக்கம் ${page} / ${pages}`, `Page ${page} of ${pages}`)}</span>
    <button className="btn sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹</button><button className="btn sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>›</button></div>);
}

/** Load something from the server; reload when the dependencies change. */
export function useData<T>(fetcher: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const seq = useRef(0);
  useEffect(() => {
    const mine = ++seq.current; setLoading(true); setError("");
    fetcher().then((d) => { if (mine === seq.current) setData(d); }).catch((e) => { if (mine === seq.current) setError(e instanceof Error ? e.message : String(e)); }).finally(() => { if (mine === seq.current) setLoading(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick((x) => x + 1) };
}
export function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => { const h = setTimeout(() => setV(value), ms); return () => clearTimeout(h); }, [value, ms]);
  return v;
}

const ToastCtx = createContext<{ toast: (msg: string, tone?: "ok" | "err" | "") => void }>({ toast: () => {} });
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; msg: string; tone: string }[]>([]);
  const toast = useCallback((msg: string, tone: "ok" | "err" | "" = "") => {
    const id = Date.now() + Math.random(); setItems((x) => [...x, { id, msg, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), tone === "err" ? 7000 : 3500);
  }, []);
  return <ToastCtx.Provider value={{ toast }}>{children}<div className="toasts" aria-live="polite">{items.map((i) => <div key={i.id} className={`toast ${i.tone}`}>{i.msg}</div>)}</div></ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

export function DateInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return <Field label={label}><input type="date" value={value} onChange={(e) => onChange(e.target.value)} /></Field>;
}
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <div className="searchbox"><Icon name="search" size={16} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>;
}
export function Bars({ data }: { data: { label: string; value: number; show: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return <div className="bars">{data.map((d) => <div className="bar" key={d.label}><span className="val">{d.show}</span><div className="fill" style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} title={d.show} /><span className="cap">{d.label}</span></div>)}</div>;
}
