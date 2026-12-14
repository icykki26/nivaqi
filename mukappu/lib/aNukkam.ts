// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The ONLY place the browser talks to the server. The API speaks ezuqqu (the transliteration scheme); this file converts every key,
// once, at the edge, in both directions, so the screens read English names. It computes nothing: every figure on screen is a figure the
// server returned, and money is whole paise that is only formatted (paNam.ts).
import { E2W, W2E } from "./peyarkaL";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const TOKEN_KEY = "nivaqi.token";
export const tokenStore = {
  get: (): string | null => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => window.localStorage.setItem(TOKEN_KEY, t),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};

/** English keys to wire keys, deeply. Keys the map does not know are sent as they are. */
export function toWire(v: any): any {
  if (Array.isArray(v)) return v.map(toWire);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [E2W[k] ?? k, toWire(x)]));
  return v;
}
/** Wire keys to English keys, deeply. */
export function fromWire(v: any): any {
  if (Array.isArray(v)) return v.map(fromWire);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [W2E[k] ?? k, fromWire(x)]));
  return v;
}

export type Query = Record<string, string | number | boolean | undefined | null>;

function queryString(q?: Query): string {
  if (!q) return "";
  const parts = Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(E2W[k] ?? k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join("&")}` : "";
}

export async function api<T = any>(method: "GET" | "POST", path: string, opts: { query?: Query; body?: any } = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`/api/v1${path}${queryString(opts.query)}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: opts.body === undefined ? undefined : JSON.stringify(toWire(opts.body)),
  });
  const raw = await res.json().catch(() => ({}));
  const body = fromWire(raw);
  if (res.status === 401 && token && typeof window !== "undefined") {
    tokenStore.clear();
    window.location.href = "/uLnuzaivu/";
  }
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? res.statusText);
  return body as T;
}
export const get = <T = any>(path: string, query?: Query) => api<T>("GET", path, { query });
export const post = <T = any>(path: string, body: any) => api<T>("POST", path, { body });

/** The permission codes (ezuqqu), by what they allow. */
export const P = {
  saleCreate: "viRpaZY.uruvAkku", saleRead: "viRpaZY.pati", saleReturn: "viRpaZY.qiruppam",
  purchaseCreate: "koLmuqal.uruvAkku", purchaseRead: "koLmuqal.pati", purchaseReturn: "koLmuqal.qiruppam", paymentCreate: "celuqqal.uruvAkku",
  stockRead: "carakku.pati", stockWrite: "carakku.mARRu", productRead: "paNtam.pati", productWrite: "paNtam.mARRu",
  partnerRead: "pawkALi.pati", partnerWrite: "pawkALi.mARRu", ledgerRead: "kaNakku.pati", ledgerPost: "kaNakku.paqivu",
  reportRead: "aRikkY.pati", pharmacyRead: "marunqakam.pati",
  usersRead: "payaZar.pati", usersWrite: "payaZar.mARRu", lawRead: "cattam.pati", lawWrite: "cattam.mARRu",
} as const;
