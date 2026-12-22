"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Cover } from "../Cover";
import { TextLink } from "../TextLink";
import { ArrowRight, Check } from "../icons";
import { ShareBook } from "./ShareBook";

type Opt = { id: string; title: string; author: string | null; pages: number | null; cover_url: string | null; addedBy: string | null };
type Round = {
  n: Record<string, number>; total: number; live: string[]; out: string | null; win: string | null;
  tie: { books: string[]; votes: number; how: "back" | "draw"; round: number } | null;
};
type State = { rounds: Round[]; shown: number; counted: boolean; confirmed: boolean };
type Row = { rounds?: unknown; shown?: number; counted_at?: string | null; confirmed_at?: string | null };

const toState = (r: Row | null): State => ({
  rounds: (r?.rounds as Round[] | undefined) ?? [], shown: r?.shown ?? 0, counted: !!r?.counted_at, confirmed: !!r?.confirmed_at,
});
const and = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const CONFETTI = [6, 17, 29, 41, 53, 64, 76, 88, 95];

/**
 * The count, live for everyone watching: ready → rounds → winner. Anyone in the club can start it,
 * step it on, start it over or make it official; everyone else's screen follows along (Realtime).
 */
export function CountView({ clubId, meetingId, options, ballots, memberCount, month, hostName, initial }: {
  clubId: string; meetingId: string; options: Opt[]; ballots: number; memberCount: number; month: string; hostName: string; initial: State;
}) {
  const router = useRouter();
  const [s, setS] = useState<State>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [undo, setUndo] = useState(false);
  const byId = new Map(options.map((o) => [o.id, o]));
  const t = (id: string | null) => (id && byId.get(id)?.title) || "A removed option";

  // Follow along as whoever's driving steps through the count.
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    const ch = sb.channel(`count:${meetingId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "counts", filter: `meeting_id=eq.${meetingId}` },
        (p) => { if (p.new && "meeting_id" in p.new) setS(toState(p.new as Row)); })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [meetingId]);

  // A recount that includes an option added since this page loaded: fetch the shortlist again.
  const unknown = s.rounds.some((r) => r.live.some((id) => !byId.has(id)));
  useEffect(() => { if (unknown) router.refresh(); }, [unknown, router]);

  async function act(fn: string, args: Record<string, unknown>, after?: () => void) {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true); setErr(null);
    const { error } = await sb.rpc(fn, { mid: meetingId, ...args });
    if (error) { setBusy(false); setErr(friendlyError(error)); return; }
    const { data } = await sb.from("counts").select("rounds, shown, counted_at, confirmed_at").eq("meeting_id", meetingId).maybeSingle();
    setS(toState(data));
    setBusy(false);
    after?.();
  }

  if (!s.counted || !s.rounds.length) {
    return (
      <>
        <div className="illo" style={{ backgroundImage: "url(/assets/illo/count.webp)" }} aria-hidden="true" />
        <div className="stack">
          <p className="mono">Host view</p>
          <h1>Ready to count?</h1>
          <p>{ballots} of {memberCount} ballots are in. Get everyone looking at one screen, then start the count.</p>
        </div>
        {err ? <p className="error" role="alert">{err}</p> : null}
        <Button wide onClick={() => act("run_count", {})} disabled={busy || ballots === 0}>{busy ? "Counting…" : "Count the votes"}</Button>
        {ballots === 0 ? <p className="small">Nobody has ranked yet. Once someone seals a ballot, you can count.</p> : null}
      </>
    );
  }

  const shown = s.confirmed ? s.rounds.length - 1 : Math.min(s.shown, s.rounds.length - 1);
  const r = s.rounds[shown];
  const last = shown === s.rounds.length - 1;
  const max = Math.max(...Object.values(r.n));
  const win = last && r.win ? byId.get(r.win) : undefined;

  const tieNote = (x: Round, i: number) => {
    const tie = x.tie!;
    const tied = `${and(tie.books.map(t))} tied with ${tie.votes} ${tie.votes === 1 ? "vote" : "votes"} each`;
    if (tie.how === "back") {
      const keep = tie.books.filter((id) => id !== x.out).map(t);
      return `Tie-break: ${tied}. ${and(keep)} had more votes in round ${tie.round}, so ${t(x.out)} is out.`;
    }
    return i === 0
      ? `Tie-break: ${tied}. It’s the first round, so we drew one at random: ${t(x.out)} is out.`
      : `Tie-break: ${tied}, and in every round before. We drew one at random: ${t(x.out)} is out.`;
  };
  const notes = (last ? s.rounds.map((x, i) => [x, i] as const).filter(([x]) => x.tie) : r.tie ? [[r, shown] as const] : []);

  return (
    <>
      <p className="sr-only" role="status">
        {last ? `${t(r.win)} wins${s.confirmed ? ". It’s official." : "."}` : `Round ${shown + 1} of ${s.rounds.length}. ${t(r.out)} is out.`}
      </p>
      <div className="stack">
        <p className="mono">Round {shown + 1} of {s.rounds.length}</p>
        <h1>{last ? (s.confirmed ? "It’s official" : "We have a winner") : "The count"}</h1>
        <p>{last
          ? `${t(r.win)} has more than half the votes. It’s ${month}’s book.`
          : "Nobody has a majority yet. The option with the fewest votes is out, and its votes move to each person’s next choice."}</p>
        {notes.map(([x, i]) => <p key={i} className="small tienote">{tieNote(x, i)}</p>)}
      </div>

      {win ? (
        <div className="card win">
          <div className="dots" aria-hidden="true">
            {CONFETTI.map((x, i) => (
              <i key={x} style={{ left: `${x}%`, background: `var(--${["pink", "yellow", "periwinkle"][i % 3]})`, animationDelay: `${-i * 0.31}s`, animationDuration: `${2.2 + (i % 4) * 0.35}s` }} />
            ))}
          </div>
          <div className="book">
            <Cover title={win.title} src={win.cover_url} width={110} />
            <div className="stack">
              <span className="pill pill--yellow">{s.confirmed ? "Official" : "Picked"}</span>
              <h2>{win.title}</h2>
              {win.author || win.pages ? <p className="small">{[win.author, win.pages ? `${win.pages} pages` : null].filter(Boolean).join(" · ")}</p> : null}
              <p className="small">Suggested by {win.addedBy ?? hostName}</p>
            </div>
          </div>
        </div>
      ) : null}

      <ul className="card tally" aria-label={`Votes in round ${shown + 1}`}>
        {options.filter((o) => s.rounds[0].live.includes(o.id)).map((o) => {
          const inn = r.live.includes(o.id);
          const v = inn ? r.n[o.id] ?? 0 : 0;
          const cls = ["line", !inn || o.id === r.out ? "out" : "", inn && v === max ? "lead" : ""].filter(Boolean).join(" ");
          return (
            <li key={o.id} className={cls}>
              <div className="row between">
                <h3>{o.title}</h3>
                <span className="mono">{inn ? `${v} ${v === 1 ? "vote" : "votes"}${o.id === r.out ? ", out" : ""}` : "Out"}</span>
              </div>
              <div className="track" aria-hidden="true"><div className="fill" style={{ width: `${inn && r.total ? (v / r.total) * 100 : 0}%` }} /></div>
            </li>
          );
        })}
      </ul>

      {err ? <p className="error" role="alert">{err}</p> : null}
      {s.confirmed && win ? (
        // Tell the group chat. No date: the next meeting usually isn't booked yet at this point.
        <div className="stack" style={{ gap: 8 }}><ShareBook clubId={clubId} month={month} title={win.title} author={win.author} /></div>
      ) : null}
      {s.confirmed ? (
        <Button wide href="/">Back to home</Button>
      ) : last ? (
        <Button wide onClick={() => act("confirm_count", {})} disabled={busy} iconAfter={<Check />}>Make it official</Button>
      ) : (
        <Button wide onClick={() => act("show_round", { round: shown + 1 })} disabled={busy} iconAfter={<ArrowRight />}>Next round</Button>
      )}
      {s.confirmed ? (
        // Anyone can undo the pick: back to before the count, with every ballot kept.
        undo ? (
          <div className="stack" style={{ gap: 12 }}>
            <p className="small">
              {win ? `${win.title} stops being the pick. ` : ""}Everyone’s votes stay in: people can change their ranking,
              options can be added or removed, and you count again.
            </p>
            <div className="row" style={{ gap: 20 }}>
              <TextLink onClick={() => act("reset_count", {}, () => router.push("/vote"))} disabled={busy}>{busy ? "Resetting…" : "Yes, reset it"}</TextLink>
              <TextLink onClick={() => setUndo(false)}>Keep it official</TextLink>
            </div>
          </div>
        ) : (
          <TextLink className="self-start" onClick={() => setUndo(true)}>Reset official pick</TextLink>
        )
      ) : (
        <TextLink className="self-start" onClick={() => act("run_count", {})}>Start the count over</TextLink>
      )}
    </>
  );
}
