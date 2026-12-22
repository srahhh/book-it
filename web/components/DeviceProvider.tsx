"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ensureDevice, getSupabase } from "@/lib/supabase/client";

/** "This device": one Supabase anonymous user per browser, created on first visit (brief, section 3). */
export type DeviceState =
  | { status: "unconfigured" }
  | { status: "loading" }
  | { status: "ready"; userId: string }
  | { status: "error"; message: string };

const DeviceContext = createContext<DeviceState>({ status: "loading" });
export const useDevice = () => useContext(DeviceContext);

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DeviceState>(() =>
    getSupabase() ? { status: "loading" } : { status: "unconfigured" },
  );

  // The service worker keeps book covers after their first load (see public/sw.js).
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {}); }, []);

  useEffect(() => {
    if (!getSupabase()) return;
    let cancelled = false;
    ensureDevice()
      .then((sb) => sb.auth.getSession())
      .then(({ data }) => {
        if (!cancelled && data.session) setState({ status: "ready", userId: data.session.user.id });
      })
      .catch((e) => !cancelled && setState({ status: "error", message: String(e?.message ?? e) }));
    return () => { cancelled = true; };
  }, []);

  return <DeviceContext.Provider value={state}>{children}</DeviceContext.Provider>;
}
