"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { QUICK } from "@/lib/avatars";
import { ensureDevice, friendlyError } from "@/lib/supabase/client";
import { Avatar } from "./Avatar";
import { AvatarGrid, AvatarQuickRow } from "./AvatarPicker";
import { Button } from "./Button";
import { TextLink } from "./TextLink";

/** Open a club on Home next time (until the club switcher arrives, Home shows this club first). */
const rememberClub = (id: string) => { document.cookie = `bookit-club=${id}; path=/; max-age=31536000; samesite=lax`; };

type Props = { token: string; clubName: string; header: React.ReactNode };

/** The invite: your name and picture, "Join the club!", and "I'm already a member". */
export function JoinForm({ token, clubName, header }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [members, setMembers] = useState<{ id: string; name: string; avatar_key: string | null }[] | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  const [memberErr, setMemberErr] = useState("");

  useEffect(() => { setAvatar(QUICK[Math.floor(Math.random() * QUICK.length)]); }, []);

  const opened = useRef(false);
  useEffect(() => {
    if (picking) { opened.current = true; window.scrollTo(0, 0); document.getElementById("pick-h")?.focus({ preventScroll: true }); }
    else if (opened.current) document.getElementById("av-l")?.scrollIntoView({ block: "center" });
  }, [picking]);

  async function join(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setErr("Add your first name so the club knows who you are."); document.getElementById("join-name")?.focus(); return; }
    setBusy(true); setErr("");
    try {
      const sb = await ensureDevice();
      const { data, error } = await sb.rpc("join_club", { token, member_name: name.trim(), member_avatar: avatar });
      if (error) throw error;
      rememberClub(String(data));
      router.replace("/");
      router.refresh();
    } catch (e) {
      setBusy(false);
      setErr(friendlyError(e));
    }
  }

  async function toggleMembers() {
    setShowMembers((s) => !s);
    if (members) return;
    try {
      const sb = await ensureDevice();
      const { data, error } = await sb.rpc("get_invite_members", { token });
      if (error) throw error;
      setMembers(data ?? []);
    } catch (e) { setMemberErr(friendlyError(e)); }
  }

  async function claim(id: string) {
    setBusy(true); setMemberErr("");
    try {
      const sb = await ensureDevice();
      const { data, error } = await sb.rpc("claim_member", { token, member: id });
      if (error) throw error;
      rememberClub(String(data));
      router.replace("/");
      router.refresh();
    } catch (e) {
      setBusy(false);
      setMemberErr(friendlyError(e));
    }
  }

  if (picking) {
    return <AvatarGrid name={name.trim()} value={avatar} onCancel={() => setPicking(false)} onSave={(k) => { setAvatar(k); setPicking(false); }} />;
  }

  return (
    <>
      {header}
      <form method="post" className="stack" style={{ gap: 24 }} onSubmit={join} noValidate aria-label={`Join ${clubName}`}>
        <div className="field">
          <label htmlFor="join-name" className="label">What should we call you?</label>
          <input type="text" id="join-name" placeholder="First name is plenty" autoComplete="given-name" maxLength={40}
            value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!err && !name.trim() || undefined} />
        </div>
        <AvatarQuickRow label="Choose a profile pic" value={avatar} onChange={setAvatar} onSeeAll={() => setPicking(true)} />
        {err ? <p className="small error" role="alert">{err}</p> : null}
        <Button type="submit" wide disabled={busy}>{busy ? "Joining…" : "Join the club!"}</Button>
        <p className="small">No account, email or password. This device will remember you.</p>
      </form>
      <div className="stack">
        <TextLink className="self-start" onClick={toggleMembers} aria-expanded={showMembers} aria-controls="pick-me">I&rsquo;m already a member</TextLink>
        {showMembers ? (
          <div className="stack" id="pick-me" style={{ gap: 12 }}>
            <p className="small">On a new phone or browser? Pick your name to get back in. Everyone in the club will see this device was added.</p>
            {members === null && !memberErr ? <p className="small" role="status">Loading the members…</p> : null}
            {members?.length ? (
              <div className="row" role="group" aria-label="Members">
                {members.map((m) => (
                  <button key={m.id} type="button" className="chip chip--person" onClick={() => claim(m.id)} disabled={busy}>
                    <Avatar avatarKey={m.avatar_key} name={m.name} size="sm" />{m.name}
                  </button>
                ))}
              </div>
            ) : null}
            {memberErr ? <p className="small error" role="alert">{memberErr}</p> : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
