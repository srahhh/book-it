"use client";

import { useEffect, useState } from "react";
import { canPush, isIOS, isInstalled, registerWorker, vapidKey } from "@/lib/device";
import { ensureDevice, friendlyError } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Card } from "../Card";
import { TextLink } from "../TextLink";

const KEY = "bookit-remind-hint";

/**
 * Testers asked for reminders without knowing they already exist (they live on Profile).
 * So Home offers them once, on a device that can show notifications and hasn't got them on:
 * one tap turns on "a week before" and "the day before" and asks for notifications.
 * Gone for good on this device once turned on or dismissed. On an iPhone in the browser, the
 * Home Screen hint comes first (iPhones only notify from the Home Screen app).
 */
export function RemindHint() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      if (localStorage.getItem(KEY) === "no") return;
      if (isIOS() && !isInstalled()) return;
      if (!canPush() || !vapidKey() || Notification.permission === "denied") return;
      const sub = await (await registerWorker()).pushManager.getSubscription();
      const sb = await ensureDevice();
      const { data: ship } = await sb.from("memberships").select("person_id").limit(1).maybeSingle();
      const { data: s } = ship ? await sb.from("person_settings").select("remind").eq("person_id", ship.person_id).maybeSingle() : { data: null };
      if (sub && (s?.remind?.length ?? 0) > 0) { localStorage.setItem(KEY, "no"); return; }
      setShow(true);
    })().catch(() => {});
  }, []);

  if (!show) return null;
  const dismiss = () => { localStorage.setItem(KEY, "no"); setShow(false); };

  async function turnOn() {
    setErr("");
    // Ask straight from the tap: iPhones only show the prompt in direct response to one.
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { if (perm === "denied") dismiss(); return; }
    setBusy(true);
    try {
      const sb = await ensureDevice();
      const reg = await registerWorker();
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKey()! }));
      const j = sub.toJSON();
      const { error: e1 } = await sb.rpc("save_push", { sub_endpoint: sub.endpoint, sub_p256dh: j.keys?.p256dh ?? "", sub_auth: j.keys?.auth ?? "" });
      if (e1) throw e1;
      const { data: ship } = await sb.from("memberships").select("person_id").limit(1).maybeSingle();
      if (ship) {
        const { error: e2 } = await sb.from("person_settings").upsert({ person_id: ship.person_id, remind: ["week", "day"] });
        if (e2) throw e2;
      }
      dismiss();
    } catch (e) {
      setErr(friendlyError(e)); setBusy(false);
    }
  }

  return (
    <Card className="stack installhint" aria-labelledby="remh-h">
      <h2 id="remh-h" className="h3">Want a nudge before book club?</h2>
      <p className="small">Book It can remind you a week before, to pick up the book, and the day before. Change it any time on your profile.</p>
      {err ? <p className="small error" role="alert">{err}</p> : null}
      <div className="row">
        <Button size="sm" onClick={turnOn} disabled={busy}>{busy ? "Turning on…" : "Remind me"}</Button>
        <TextLink onClick={dismiss}>Not now</TextLink>
      </div>
    </Card>
  );
}
