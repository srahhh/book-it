"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { QUICK } from "@/lib/avatars";
import { ensureDevice, friendlyError } from "@/lib/supabase/client";
import { AvatarGrid, AvatarQuickRow } from "./AvatarPicker";
import { Button } from "./Button";
import { TextLink } from "./TextLink";

/** Start a book club: your name and picture, the club's name and description. */
export function StartClubForm({ invite = false }: { invite?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [club, setClub] = useState("");
  const [desc, setDesc] = useState("");
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field?: "name" | "club"; text: string } | null>(null);
  const [pasting, setPasting] = useState(invite);
  const [badLink, setBadLink] = useState(false);

  function openInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = String(new FormData(e.currentTarget).get("link") ?? "");
    const m = v.match(/\/join\/([\w-]{6,64})/);
    if (!m) { setBadLink(true); document.getElementById("inv-link")?.focus(); return; }
    router.push(`/join/${m[1]}${v.match(/[?&]from=([\w-]+)/) ? `?from=${v.match(/[?&]from=([\w-]+)/)![1]}` : ""}`);
  }

  // A different starting picture per person (a sea of identical chickens helps no one); still optional to change.
  useEffect(() => { setAvatar(QUICK[Math.floor(Math.random() * QUICK.length)]); }, []);

  // Opening the picker starts at its heading; closing it returns to the picture row.
  const opened = useRef(false);
  useEffect(() => {
    if (picking) {
      opened.current = true;
      window.scrollTo(0, 0);
      document.getElementById("pick-h")?.focus({ preventScroll: true });
    } else if (opened.current) {
      const row = document.getElementById("av-l");
      row?.scrollIntoView({ block: "center" });
      row?.closest(".stack")?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    }
  }, [picking]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return fail("name", "Add your first name so the club knows who you are.");
    if (!club.trim()) return fail("club", "Give the club a name. You can change it later.");
    setBusy(true);
    setError(null);
    try {
      const sb = await ensureDevice();
      const { error } = await sb.rpc("create_club", {
        club_name: club.trim(),
        club_description: desc.trim(),
        member_name: name.trim(),
        member_avatar: avatar,
        club_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      if (error) throw error;
      router.replace("/");
      router.refresh();
    } catch (err) {
      setBusy(false);
      setError({ text: friendlyError(err) });
    }
  }

  function fail(field: "name" | "club", text: string) {
    setError({ field, text });
    document.getElementById(field === "name" ? "st-name" : "st-club")?.focus();
  }

  if (picking) {
    return (
      <AvatarGrid name={name.trim()} value={avatar} onCancel={() => setPicking(false)}
        onSave={(k) => { setAvatar(k); setPicking(false); }} />
    );
  }

  const pasteForm = (
    <form method="post" className="card stack" onSubmit={openInvite} noValidate>
      <label htmlFor="inv-link" className="label">Paste your invite link</label>
      <input type="url" id="inv-link" name="link" autoFocus placeholder="book-it.club/join/…" autoComplete="off"
        aria-invalid={badLink || undefined} aria-describedby="inv-help" />
      <p className={badLink ? "small error" : "small"} id="inv-help" role={badLink ? "alert" : undefined}>
        {badLink ? "That doesn\u2019t look like a Book It invite. Ask whoever invited you to send the link again."
          : "Usually you can just tap the link in your text. This is for when you opened Book It on its own."}
      </p>
      <div className="row" style={{ gap: 20 }}>
        <Button type="submit" variant="secondary">Open invite</Button>
        {invite ? null : <TextLink onClick={() => { setPasting(false); setBadLink(false); }}>Cancel</TextLink>}
      </div>
    </form>
  );

  // From "Got an invite?" on the landing page: the invite box first, starting a club below it.
  return (
    <>
      {invite ? (
        <div className="stack">
          <h1>Got an invite?</h1>
          {pasteForm}
        </div>
      ) : null}
      <div className="illo illo--square" style={{ backgroundImage: "url(/assets/illo/invite.webp)" }} aria-hidden="true" />
      <div className="stack">
        {invite ? <h2>Or start a book club</h2> : <h1>Start a book club</h1>}
        <p>Name it, share one link, and you&rsquo;re set. Everyone can help run it.</p>
      </div>
      <form method="post" className="stack" style={{ gap: 24 }} onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="st-name" className="label">What should we call you?</label>
          <input type="text" id="st-name" placeholder="First name is plenty" autoComplete="given-name" maxLength={40}
            value={name} onChange={(e) => setName(e.target.value)}
            aria-invalid={error?.field === "name" || undefined} aria-describedby={error?.field === "name" ? "st-err" : undefined} />
        </div>
        <AvatarQuickRow value={avatar} onChange={setAvatar} onSeeAll={() => setPicking(true)} />
        <div className="field">
          <label htmlFor="st-club" className="label">Club name</label>
          <input type="text" id="st-club" placeholder="Cool Babes Book Club" maxLength={80}
            value={club} onChange={(e) => setClub(e.target.value)}
            aria-invalid={error?.field === "club" || undefined} aria-describedby={error?.field === "club" ? "st-err" : undefined} />
        </div>
        <div className="field">
          <label htmlFor="st-desc" className="label">What&rsquo;s it like? (optional)</label>
          <textarea id="st-desc" rows={3} maxLength={200} aria-describedby="st-desc-h"
            placeholder="Some friends, one book a month, and a table full of wine, noms, cheer, and chatting!"
            value={desc} onChange={(e) => setDesc(e.target.value)} />
          <p className="small" id="st-desc-h">New people see this when you invite them. You can change it later.</p>
        </div>
        {error ? <p className="small error" id="st-err" role="alert">{error.text}</p> : null}
        <Button type="submit" wide disabled={busy}>{busy ? "Starting…" : "Start the club!"}</Button>
        <p className="small">No account, email or password. This device will remember you.</p>
      </form>
      {invite ? null : pasting ? pasteForm : (
        <TextLink className="self-start" onClick={() => setPasting(true)}>Got an invite instead?</TextLink>
      )}
    </>
  );
}
