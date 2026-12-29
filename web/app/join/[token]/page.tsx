import type { Metadata } from "next";
import { Logo } from "@/components/Brand";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/Button";
import { JoinForm } from "@/components/JoinForm";
import { PrivacyLink } from "@/components/PrivacyLink";
import { getInvite, type Invite } from "@/lib/invite";
import { fmt, timeOfDay } from "@/lib/dates";

type Params = { params: Promise<{ token: string }>; searchParams: Promise<{ from?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const invite = await getInvite((await params).token).catch(() => null);
  return {
    title: invite ? `Join ${invite.name} · Book It` : "Book It",
    description: invite?.description || "A book club on Book It.",
  };
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app app--bare">
      <main className="slim">
        <header className="appbar appbar--bare">
          <Link className="wordmark" href="/" aria-label="Book It">
            <Logo className="logo" />
          </Link>
        </header>
        {children}
        <PrivacyLink />
      </main>
    </div>
  );
}

const Art = () => <div className="illo illo--square" style={{ backgroundImage: "url(/assets/illo/invite.webp)" }} aria-hidden="true" />;

function NextUp({ invite }: { invite: Invite }) {
  const m = invite.meeting;
  if (!m) return null;
  const when = `${fmt(m.starts_at, invite.timezone, { weekday: "long", month: "long", day: "numeric" })} at ${timeOfDay(m.starts_at, invite.timezone)}`;
  const where = m.place || (m.host ? `${m.host}’s place` : "");
  const book = m.book ? `Reading ${m.book.title}${m.book.author ? ` by ${m.book.author}` : ""}.`
    : m.decide_together ? "Picking the first book together." : "Book to be decided.";
  return (
    <div className="card stack" style={{ gap: 8 }}>
      <p className="mono">Next up</p>
      <h3>{when}{where ? `, ${where}` : ""}</h3>
      <p className="small">{book}</p>
    </div>
  );
}

export default async function JoinPage({ params, searchParams }: Params) {
  const { token } = await params;
  const { from } = await searchParams;
  const invite = await getInvite(token, from);

  if (!invite) {
    return (
      <Shell>
        <div className="stack">
          <h1>This invite link doesn&rsquo;t work</h1>
          <p>It may have been reset. Ask whoever invited you to send the link again.</p>
        </div>
        <Button href="/" variant="secondary">Go to Book It</Button>
      </Shell>
    );
  }

  if (invite.already_member) redirect("/");

  const invited = invite.inviter ? `${invite.inviter} invited you` : "You’re invited";

  if (invite.my_club_count >= 3) {
    return (
      <Shell>
        <Art />
        <div className="stack">
          <p className="mono">{invited} to {invite.name}</p>
          <h1>You&rsquo;re in 3 clubs</h1>
          <p>Sorry, that&rsquo;s the maximum! Leave one to join this one.</p>
        </div>
        <Button href="/profile">See your clubs</Button>
      </Shell>
    );
  }

  if (invite.full) {
    return (
      <Shell>
        <Art />
        <div className="stack">
          <p className="mono">{invited} to {invite.name}</p>
          <h1>This club is full</h1>
          <p>A club can have up to 20 members. Ask someone in the club whether there&rsquo;s room.</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <JoinForm
        token={token}
        clubName={invite.name}
        header={
          <>
            <Art />
            <div className="stack">
              <p className="mono">{invited}</p>
              <h1>{invite.name}</h1>
              {invite.description ? <p>{invite.description}</p> : null}
            </div>
            <NextUp invite={invite} />
          </>
        }
      />
    </Shell>
  );
}
