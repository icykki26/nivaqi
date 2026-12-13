// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Who is signed in: the token, the user, the company and the permissions. The server decides what each permission allows; this only hides what would be refused.
"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { get, post, tokenStore } from "./aNukkam";

export type Me = { user: { user_id: number; name: string; login: string }; company: { company_id: number; name: string; state_code: string }; perms: string[]; today: string };
const Ctx = createContext<{ me: Me | null; ready: boolean; can: (p: string) => boolean; login: (l: string, p: string) => Promise<void>; logout: () => void }>(
  { me: null, ready: false, can: () => false, login: async () => {}, logout: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    get<Me>("/me").then(setMe).catch(() => tokenStore.clear()).finally(() => setReady(true));
  }, []);
  const login = useCallback(async (loginName: string, password: string) => {
    const r = await post<{ token: string; user: Me["user"]; company: Me["company"]; perms: string[] }>("/auth/login", { login: loginName, password });
    tokenStore.set(r.token);
    const m = await get<Me>("/me");
    setMe(m);
  }, []);
  const logout = useCallback(() => { tokenStore.clear(); setMe(null); window.location.href = "/uLnuzaivu/"; }, []);
  const can = useCallback((p: string) => !!me && (me.perms.includes("*") || me.perms.includes(p)), [me]);
  return <Ctx.Provider value={{ me, ready, can, login, logout }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
