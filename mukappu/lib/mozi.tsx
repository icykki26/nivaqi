// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Language: Tamil first, English one click away. Every label is written once, in both, at the place it is used: t("தமிழ்", "English").
"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ta" | "en";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (ta: string, en: string) => string }>({ lang: "ta", setLang: () => {}, t: (ta) => ta });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ta");
  useEffect(() => { const s = window.localStorage.getItem("nivaqi.lang"); if (s === "en" || s === "ta") setLangState(s); }, []);
  const setLang = (l: Lang) => { setLangState(l); window.localStorage.setItem("nivaqi.lang", l); document.documentElement.lang = l; };
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t: (ta, en) => (lang === "ta" ? ta : en) }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
