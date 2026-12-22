"use client";

import { useEffect, useState } from "react";
import { TextLink } from "../TextLink";
import { Copy, Share } from "../icons";

/**
 * Once a book is official: a note for the club's group chat with the book and a link to its notes.
 * On phones it opens the share sheet; elsewhere it copies the note.
 */
export function ShareBook({ clubId, month, title, author }: { clubId: string; month: string; title: string; author: string | null }) {
  const [canShare, setCanShare] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    setCanShare(typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches);
  }, []);

  async function send() {
    setMsg("");
    const link = `${window.location.origin}/switch?club=${clubId}&to=/notes`;
    const text = `It’s official: our book for ${month} is ${title}${author ? ` by ${author}` : ""}. Notes and thoughts go in Book It.\n${link}`;
    if (canShare) {
      try { await navigator.share({ text }); setMsg("Sent."); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); setMsg("Copied. Paste it into your group text."); }
    catch { setMsg("Couldn’t copy this time. Try again."); }
  }

  return (
    <>
      <TextLink onClick={send} icon={canShare ? <Share /> : <Copy size={16} stroke={2} />} className="self-start">
        {canShare ? "Share with the club" : "Copy a note for the club"}
      </TextLink>
      {msg ? <p className="small" role="status">{msg}</p> : null}
    </>
  );
}
