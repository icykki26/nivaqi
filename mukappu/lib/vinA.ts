// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// Reads a value from the address bar (?kuRi=7). The pages are a static export, so this reads it in the browser, after load.
"use client";
import { useEffect, useState } from "react";

export function useParam(name: string): string | null | undefined {
  const [v, setV] = useState<string | null | undefined>(undefined);
  useEffect(() => { setV(new URLSearchParams(window.location.search).get(name)); }, [name]);
  return v;
}
