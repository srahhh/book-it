"use client";

import { useEffect, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { canPush, isIOS, isInstalled, registerWorker, vapidKey } from "@/lib/device";
import { Button } from "../Button";
import { TextLink } from "../TextLink";

type State = "checking" | "install" | "unsupported" | "blocked" | "off" | "on" | "busy";

/** Notifications on this device, for the reminders chosen above. Best effort: Add to calendar is the fallback. */
export function PushToggle({ wanted }: { wanted: boolean }) {
  const [state, setState] = useState<State>("checking");
  const [err, setErr] = useState<string | null>(null);

  const save = async (sub: PushSubscription) => {
    const j = sub.toJSON();
    const { error } = await getSupabase()!.rpc("save_push", { sub_endpoint: sub.endpoint, sub_p256dh: j.keys?.p256dh ?? "", sub_auth: j.keys?.auth ?? "" });
    if (error) throw new Error(friendlyError(error));
  };

  useEffect(() => {
    (async () => {
      if (!canPush() || !vapidKey()) return setState(isIOS() && !isInstalled() ? "install" : "unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await registerWorker();
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return setState("off");
      setState("on");
      save(sub).catch(() => {}); // keep the server's copy current, quietly
    })().catch(() => setState("unsupported"));
  }, []);

  const turnOn = async () => {
    setErr(null);
    // Ask first, straight from the tap: iPhone only shows the prompt in direct response to one.
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setState(perm === "denied" ? "blocked" : "off");
    setState("busy");
    try {
      const reg = await registerWorker();
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription())
        ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKey()! }));
      await save(sub);
      setState("on");
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : "That didn’t work. Try again in a moment.");
      setState("off");
    }
  };

  const turnOff = async () => {
    setErr(null);
    setState("busy");
    try {
      const sub = await (await registerWorker()).pushManager.getSubscription();
      if (sub) {
        await getSupabase()!.rpc("drop_push", { sub_endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setErr("That didn’t work. Try again in a moment.");
      setState("on");
    }
  };

  if (state === "checking") return null;
  const text =
    state === "install" ? "On iPhone, reminders arrive once Book It is on your Home Screen: tap Share, then Add to Home Screen, and open it from there."
    : state === "unsupported" ? "This browser can’t show reminders. Add to calendar on Home sets one for the day before."
    : state === "blocked" ? "Notifications are off for Book It in this device’s settings. Turn them on there to get reminders."
    : state === "on" ? (wanted ? "Reminders come to this device as notifications." : "Notifications are on for this device. Pick when above.")
    : wanted ? "Reminders come as notifications. Turn them on for this device." : null;

  return (
    <div className="stack pushrow" aria-live="polite">
      {text ? <p className="small">{text}</p> : null}
      {state === "off" && wanted ? <Button variant="secondary" size="sm" className="self-start" onClick={turnOn}>Turn on notifications</Button> : null}
      {state === "busy" ? <p className="small">One moment…</p> : null}
      {state === "on" ? <TextLink className="self-start" onClick={turnOff}>Turn off on this device</TextLink> : null}
      {err ? <p className="small error" role="alert">{err}</p> : null}
    </div>
  );
}
