// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
"use client";
// Sell: pick products and quantities, send them, show what the SERVER priced. The server chooses the batch (first expiry
// first out), applies the prescription rule and computes tax; this screen only collects input and displays the reply.
import { useState } from "react";
import { api, ApiError, rupees, t, type Lang } from "../../lib/api";

type Line = { product_id: number; quantity: number; discount_pct: number };
type Reply = { document_no: string; payable: number; round_off: number; tax: number; picks: { batch_id: number; quantity: number }[] };

export default function Sell() {
  const [lang, setLang] = useState<Lang>("ta");
  const [token, setToken] = useState("");
  const [lines, setLines] = useState<Line[]>([{ product_id: 0, quantity: 1, discount_pct: 0 }]);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const setLine = (i: number, patch: Partial<Line>) => setLines(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));

  async function submit() {
    setBusy(true); setError(""); setReply(null);
    try {
      const key = crypto.randomUUID();                       // an idempotency key: a retry cannot sell twice
      setReply(await api<Reply>("/sales/invoices", { method: "POST", headers: { "Idempotency-Key": key }, body: JSON.stringify({ lines, inside_state: true }) }, token));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally { setBusy(false); }
  }

  return (
    <div className="card">
      <h1>{t(lang, "விற்பனை", "Sell")}</h1>
      <p><button onClick={() => setLang(lang === "ta" ? "en" : "ta")}>{lang === "ta" ? "English" : "தமிழ்"}</button></p>
      <p><input placeholder="token" value={token} onChange={(e) => setToken(e.target.value)} aria-label="token" /></p>
      <table>
        <thead><tr><th>{t(lang, "பொருள் எண்", "Product id")}</th><th className="num">{t(lang, "அளவு", "Quantity")}</th><th className="num">{t(lang, "தள்ளுபடி %", "Discount %")}</th></tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td><input type="number" min={1} value={l.product_id} onChange={(e) => setLine(i, { product_id: Number(e.target.value) })} /></td>
              <td className="num"><input type="number" min={1} value={l.quantity} onChange={(e) => setLine(i, { quantity: Number(e.target.value) })} /></td>
              <td className="num"><input type="number" min={0} max={100} value={l.discount_pct} onChange={(e) => setLine(i, { discount_pct: Number(e.target.value) })} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <button onClick={() => setLines([...lines, { product_id: 0, quantity: 1, discount_pct: 0 }])}>{t(lang, "வரி சேர்", "Add line")}</button>{" "}
        <button disabled={busy} onClick={submit}>{t(lang, "விற்பனை செய்", "Confirm sale")}</button>
      </p>
      {error && <p className="err" role="alert">{error}</p>}
      {reply && (
        <p role="status">{reply.document_no} · {t(lang, "செலுத்த வேண்டியது", "Payable")}: <strong>{rupees(reply.payable)}</strong></p>
      )}
    </div>
  );
}
