"use client";

/** What this phone or browser can do about installing Book It and showing notifications. */
export const isIOS = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Opened from the Home Screen (or installed on Android/desktop), not in a browser tab. */
export const isInstalled = () =>
  matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** The service worker that shows reminders. Registering is cheap and safe to repeat. */
export const registerWorker = () => navigator.serviceWorker.register("/sw.js", { scope: "/" });

export function vapidKey(): Uint8Array<ArrayBuffer> | null {
  const b64 = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!b64) return null;
  const raw = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
