"use client";

import { useEffect, useState } from "react";
import { isIOS, isInstalled } from "@/lib/device";
import { Button } from "../Button";
import { Card } from "../Card";
import { TextLink } from "../TextLink";

const KEY = "bookit-install-hint";
type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/**
 * On a phone, in the browser: suggest adding Book It to the Home Screen, where it opens like an app
 * and can show reminders. iPhone gets the steps (Safari has no install button); Android gets the
 * browser's own install prompt. Gone for good on this device once dismissed or installed.
 */
export function InstallHint() {
  const [mode, setMode] = useState<"ios" | "android" | null>(null);
  const [prompt, setPrompt] = useState<Prompt | null>(null);

  useEffect(() => {
    if (isInstalled() || localStorage.getItem(KEY) === "no" || !matchMedia("(pointer: coarse)").matches) return;
    if (isIOS()) { setMode("ios"); return; }
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as Prompt); setMode("android"); };
    const onInstalled = () => { localStorage.setItem(KEY, "no"); setMode(null); };
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    return () => { removeEventListener("beforeinstallprompt", onPrompt); removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (!mode) return null;
  const dismiss = () => { localStorage.setItem(KEY, "no"); setMode(null); };
  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === "accepted") dismiss();
  };

  return (
    <Card className="stack installhint" aria-labelledby="inst-h">
      <h2 id="inst-h" className="h3">Add Book It to your Home Screen</h2>
      <p className="small">
        It opens like an app, and can remind you before meetings.
        {mode === "ios" ? <> Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</> : null}
      </p>
      <div className="row">
        {mode === "android" ? <Button size="sm" onClick={install}>Add to Home Screen</Button> : null}
        <TextLink onClick={dismiss}>Not now</TextLink>
      </div>
    </Card>
  );
}
