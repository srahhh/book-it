"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getSupabase } from "@/lib/supabase/client";

/** "This device": one Supabase anonymous user per browser, created on first visit (brief, section 3). */
export type DeviceState =
  | { status: "unconfigured" }
  | { status: "loading" }
  | { status: "ready"; userId: string; isNew: boolean }
  | { status: "error"; message: string };

const DeviceContext = createContext<DeviceState>({ status: "loading" });
export const useDevice = () => useContext(DeviceContext);

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DeviceState>(() =>
    getSupabase() ? { status: "loading" } : { status: "unconfigured" },
  );

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let cancelled = false;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        if (!cancelled) setState({ status: "ready", userId: data.session.user.id, isNew: false });
        return;
      }
      const { data: signedIn, error } = await supabase.auth.signInAnonymously();
      if (cancelled) return;
      if (error || !signedIn.user) {
        setState({ status: "error", message: error?.message ?? "Couldn't sign this device in." });
      } else {
        setState({ status: "ready", userId: signedIn.user.id, isNew: true });
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && !cancelled) setState((s) => (s.status === "ready" && s.userId === session.user.id ? s : { status: "ready", userId: session.user.id, isNew: false }));
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return <DeviceContext.Provider value={state}>{children}</DeviceContext.Provider>;
}
