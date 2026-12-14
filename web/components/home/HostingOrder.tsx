import { Fragment } from "react";
import { turnMonth } from "@/lib/dates";
import type { Club, Meeting, Member } from "@/lib/club";
import { Avatar } from "../Avatar";
import { TextLink } from "../TextLink";
import { ArrowRight, Pen } from "../icons";
import { InviteTile } from "./InviteTile";

/** Hosting order: whoever hosts next first (periwinkle outline), your tile in butter. */
export function HostingOrder({ hosts, me, club, meeting }: { hosts: Member[]; me: Member; club: Club; meeting: Meeting | null }) {
  const alone = hosts.length < 2;
  return (
    <section className="stack hostsec" aria-labelledby="ho-h">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 id="ho-h">Hosting order</h2>
        <TextLink href="/club" icon={<Pen />}>Manage</TextLink>
      </div>
      {alone ? <p className="small">Just you so far. The order fills in as people join, and everyone takes a turn.</p> : null}
      <div className="rota">
        <ol className="rota-list">
          {hosts.map((m, i) => (
            <Fragment key={m.id}>
              {i ? <li className="rota-arrow" aria-hidden="true"><ArrowRight /></li> : null}
              <li className={["who", i === 0 ? "now" : "", m.id === me.id ? "me" : ""].join(" ")}>
                <Avatar avatarKey={m.avatar_key} name={m.name} size="sm" />
                <span className="nm">{m.id === me.id ? "You" : m.name}</span>
                {meeting ? <span className="mono">{turnMonth(meeting.starts_at, club.timezone, i)}</span> : null}
                {i === 0 ? <span className="sr-only">, hosting next</span> : null}
              </li>
            </Fragment>
          ))}
        </ol>
        {alone ? (
          <>
            <span className="rota-arrow" aria-hidden="true"><ArrowRight /></span>
            <InviteTile club={club} meId={me.id} />
          </>
        ) : null}
      </div>
    </section>
  );
}
