"use client";

import { useDevice } from "./DeviceProvider";

/** Milestone 1 check: shows whether this device has its anonymous Supabase user. */
export function DeviceStatus() {
  const d = useDevice();
  const text =
    d.status === "unconfigured" ? "Supabase isn't connected yet. Add the keys to .env.local to sign this device in."
    : d.status === "loading" ? "Signing this device in…"
    : d.status === "error" ? `Couldn't sign this device in: ${d.message}`
    : `${d.isNew ? "New device signed in" : "This device is signed in"} (anonymous user ${d.userId.slice(0, 8)}…).`;
  return (
    <p className="small" role="status" aria-live="polite">{text}</p>
  );
}
