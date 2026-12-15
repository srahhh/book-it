"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Member } from "@/lib/club";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { TextLink } from "../TextLink";
import { ArrowDown, ArrowUp, Pen, Trash } from "../icons";
import { ClubLink } from "./ClubLink";

/**
 * Members in hosting order, plus the club link (so removing someone can suggest resetting it).
 * Anyone can change the order (whoever hosts next stays first), remove someone, or leave.
 */
export function Members({ clubId, token, hosts, meId, hostingDay, turns }: {
  clubId: string; token: string; hosts: Member[]; meId: string;
  /** "Fri, Jan 16" when a meeting is booked. */
  hostingDay: string | null;
  /** "March" for each position, when a meeting is booked. */
  turns: string[] | null;
}) {
  const router = useRouter();
  const [moving, setMoving] = useState(false);
  const [order, setOrder] = useState(hosts);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const list = moving ? order : hosts;

  function mv(i: number, d: number) {
    const next = [...order];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setOrder(next);
    setMsg(`${next[i + d].id === meId ? "You" : next[i + d].name} moved to number ${i + d + 1}.`);
  }
  async function done() {
    if (order.map((m) => m.id).join() === hosts.map((m) => m.id).join()) { setMoving(false); setMsg(""); return; }
    setBusy(true);
    const { error } = await getSupabase()!.rpc("set_hosting_order", { cid: clubId, ids: order.map((m) => m.id) });
    setBusy(false);
    if (error) { setMsg(friendlyError(error)); return; }
    setMoving(false); setMsg("Order saved.");
    router.refresh();
  }
  async function remove(m: Member) {
    setBusy(true);
    const { error } = await getSupabase()!.rpc("remove_member", { cid: clubId, mem: m.id });
    setBusy(false); setConfirm(null);
    if (error) { setMsg(friendlyError(error)); return; }
    setNudge(m.name); setMsg(`${m.name} is out.`);
    router.refresh();
  }

  const sub = (i: number) => i === 0 ? (hostingDay ? `Hosting ${hostingDay}` : "Hosts next") : turns ? `Hosts in ${turns[i]}` : `Turn ${i + 1}`;
  return (
    <>
      <ClubLink clubId={clubId} token={token} nudge={nudge} onNudgeDone={() => setNudge(null)} />
      <section className="stack" aria-labelledby="mem-h">
        <div className="row between" style={{ alignItems: "center" }}>
          <h2 id="mem-h">Members</h2>
          {hosts.length > 2 ? (moving
            ? <TextLink onClick={done} disabled={busy}>Done</TextLink>
            : <TextLink onClick={() => { setOrder(hosts); setMoving(true); setMsg(""); setConfirm(null); }} icon={<Pen />}>Change order</TextLink>) : null}
        </div>
        <p className="small">
          {moving ? `${list[0].id === meId ? "You stay" : `${list[0].name} stays`} first${hostingDay ? `, since ${list[0].id === meId ? "you’re" : "they’re"} hosting ${hostingDay}` : ""}. Move everyone else up or down, then tap Done. Changes show up in Recent changes.`
            : hosts.length > 1 ? "Listed in hosting order. Everyone takes a turn, and any member can change it."
            : "Just you so far. People join in the order they arrive, and everyone takes a turn hosting."}
        </p>
        <ol className={`rank hosts${moving ? " moving" : ""}`}>
          {list.map((m, i) => {
            const you = m.id === meId;
            return (
              <li key={m.id} className={i === 0 ? "host" : undefined}>
                <Avatar avatarKey={m.avatar_key} name={m.name} size="sm" />
                <div className="what">
                  <h3>{m.name}{you ? <span className="small"> (that&rsquo;s you)</span> : null}</h3>
                  {confirm === m.id ? (
                    <div className="stack" style={{ gap: 8 }}>
                      <p className="small">Remove {m.name}? Everyone will see who did it.</p>
                      <div className="row" style={{ gap: 20, alignItems: "center" }}>
                        <Button variant="secondary" onClick={() => remove(m)} disabled={busy}>Remove</Button>
                        <TextLink onClick={() => setConfirm(null)} autoFocus>Cancel</TextLink>
                      </div>
                    </div>
                  ) : <p className="small">{sub(i)}</p>}
                </div>
                {moving ? (i > 0 ? (
                  <div className="mv">
                    <button type="button" aria-label={`Move ${m.name} earlier`} disabled={i === 1} onClick={() => mv(i, -1)}><ArrowUp /></button>
                    <button type="button" aria-label={`Move ${m.name} later`} disabled={i === list.length - 1} onClick={() => mv(i, 1)}><ArrowDown /></button>
                  </div>
                ) : null)
                  : you ? (hosts.length > 1 ? <TextLink href="/club/leave">Leave</TextLink> : null)
                  : i === 0 || confirm === m.id ? null
                  : <button type="button" className="iconbtn" aria-label={`Remove ${m.name}`} onClick={() => { setConfirm(m.id); setMsg(""); }}><Trash size={18} /></button>}
              </li>
            );
          })}
        </ol>
        <p className="small" role="status">{msg}</p>
      </section>
    </>
  );
}
