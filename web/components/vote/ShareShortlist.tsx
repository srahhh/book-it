"use client";

import { useEffect, useState } from "react";
import { Button } from "../Button";
import { Copy, Share } from "../icons";

/**
 * Host only, once there are options to rank: a ready-made note for the club's group chat.
 * On phones it opens the share sheet (Messages, WhatsApp...); elsewhere it copies the note.
 */
export function ShareShortlist({ clubId, month, titles, deadline }: { clubId: string; month: string; titles: string[]; deadline: string }) {
  const [origin, setOrigin] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
    setCanShare(typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches);
  }, []);

  const list = titles.length <= 5
    ? titles.length > 1 ? `${titles.slice(0, -1).join(", ")} and ${titles.at(-1)}` : titles[0]
    : `${titles.slice(0, 4).join(", ")} and ${titles.length - 4} more`;
  const link = `${origin}/switch?club=${clubId}&to=/vote`;
  const note = `The book options for ${month} are in: ${list}. Rank them in Book It before ${deadline}.`;
  const text = `${note}\n${link}`;

  async function send() {
    setMsg("");
    if (canShare) {
      try { await navigator.share({ text }); setMsg("Sent. New options show up for everyone, so you can still add more."); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); setMsg("Copied. Paste it into your group text."); }
    catch { setMsg("Couldn’t copy. Press and hold the message to copy it."); }
  }

  return (
    <section className="sharenote" aria-labelledby="share-h">
      <p className="label label--ink" id="share-h">Done adding? Tell the club</p>
      <blockquote className="body">{note}</blockquote>
      <Button variant="secondary" onClick={send} iconAfter={canShare ? <Share /> : <Copy size={16} stroke={2} />}>
        {canShare ? "Share with the club" : "Copy the message"}
      </Button>
      <p className="small" role="status">{msg}</p>
    </section>
  );
}
