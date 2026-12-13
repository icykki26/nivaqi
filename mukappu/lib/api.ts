// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// The ONLY place the browser talks to the server. It computes nothing: every figure on screen is a figure the
// server returned. Money arrives as whole paise and is only FORMATTED here, never added or taxed.

export type Lang = "ta" | "en";

export const t = (lang: Lang, ta: string, en: string): string => (lang === "ta" ? ta : en);

/** Format whole paise as rupees for display only. No arithmetic on the amount beyond splitting it. */
export function rupees(paise: number): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const whole = Math.trunc(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}₹${whole.toLocaleString("en-IN")}.${frac}`;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? res.statusText);
  return body as T;
}
