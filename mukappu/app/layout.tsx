// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "நிவதி · nivaqi" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ta">
      <body>
        <nav>
          <a href="/">நிவதி · nivaqi</a>
          <a href="/vilpanY/">விற்பனை · Sell</a>
          <a href="/kAlaviRappu/">காலாவதி · Expiring soon</a>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
