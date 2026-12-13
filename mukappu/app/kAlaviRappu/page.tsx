// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
"use client";
// Expiring soon: the server lists batches by expiry and says which band each is in. No date arithmetic here.
import { useEffect, useState } from "react";
import { api, ApiError, t, type Lang } from "../../lib/api";

type Row = { lot_no: string; product: string; expiry_on: string; on_hand: number; band: string };

export default function Expiring() {
  const [lang] = useState<Lang>("ta");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ rows: Row[] }>("/stock/expiring?days=90").then((r) => setRows(r.rows)).catch((e) => setError(e instanceof ApiError ? e.message : String(e)));
  }, []);
  return (
    <div className="card">
      <h1>{t(lang, "விரைவில் காலாவதி", "Expiring soon")}</h1>
      {error && <p className="err" role="alert">{error}</p>}
      <table>
        <thead><tr><th>{t(lang, "மருந்து", "Product")}</th><th>{t(lang, "லாட்", "Lot")}</th><th>{t(lang, "காலாவதி", "Expiry")}</th><th className="num">{t(lang, "இருப்பு", "On hand")}</th><th>{t(lang, "பிரிவு", "Band")}</th></tr></thead>
        <tbody>{rows.map((r) => (<tr key={r.lot_no + r.expiry_on}><td>{r.product}</td><td>{r.lot_no}</td><td>{r.expiry_on}</td><td className="num">{r.on_hand}</td><td className={r.band === "expired" ? "err" : "warn"}>{r.band}</td></tr>))}</tbody>
      </table>
    </div>
  );
}
