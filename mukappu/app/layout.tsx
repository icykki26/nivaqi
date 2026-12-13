// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
import "./globals.css";
import type { ReactNode } from "react";
import { LangProvider } from "../lib/mozi";
import { AuthProvider } from "../lib/uLnuzaivu";
import { ToastProvider } from "../components/kURukaL";

export const metadata = { title: "nivaqi — மருந்தக நிர்வாகம் / Pharmacy ERP", description: "Sales, purchase, inventory, pharmacy and accounting in one place." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ta"><body><LangProvider><AuthProvider><ToastProvider>{children}</ToastProvider></AuthProvider></LangProvider></body></html>
  );
}
