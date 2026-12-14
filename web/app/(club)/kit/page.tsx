"use client";

import { useState } from "react";
import { AppBar } from "@/components/AppBar";
import { Avatar, AvatarButton } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { TextLink } from "@/components/TextLink";
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Copy, ExternalLink, Pen, Plus } from "@/components/icons";

const RSVP = [["in", "I'm in"], ["maybe", "Maybe"], ["out", "Can't make it"]] as const;
const GENRES = ["mystery", "literary", "historical", "humor", "scifi", "romance", "thriller", "horror", "biography", "other"];
const PEOPLE = [["ana", "Ana"], ["kim", "Kim"], ["theo", "Theo"], ["priya", "Priya"], ["you", "You"], [null, "Sam"]] as const;

// Component sheet for checking tokens, type and hover states in the real app (not linked from the tabs).
export default function Kit() {
  const [rsvp, setRsvp] = useState<string>("in");
  return (
    <main>
      <AppBar back={{ href: "/", label: "home" }} />
      <div className="stack" style={{ gap: 8 }}>
        <h1>Components</h1>
        <p>Hover a button to see the fill rise and the label roll. Tab through to check focus.</p>
      </div>

      <Card className="stack">
        <h2>Type</h2>
        <p className="h1">Heading one, Literata Light 34</p>
        <p className="h2">Heading two, Literata Light 28</p>
        <h3>Title, League Spartan 17/600</h3>
        <p>Body: Literata Light 14. The club meets on the third Friday; bring something to share.</p>
        <p className="small">Small: Literata Light 13. You and 4 others are in.</p>
        <span className="label">Label: League Spartan 14/500</span>
        <span className="mono">Small label: League Spartan 12/400</span>
      </Card>

      <Card className="stack">
        <h2>Buttons</h2>
        <div className="row">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="highlight">Highlight</Button>
        </div>
        <div className="row">
          <Button size="sm" icon={<Plus />}>Add an option</Button>
          <Button size="sm" variant="secondary">Small secondary</Button>
          <Button size="sm" variant="highlight">Small highlight</Button>
          <Button disabled>Disabled</Button>
        </div>
        <Button wide>Wide primary</Button>
      </Card>

      <Card className="stack">
        <h2>Text links</h2>
        <div className="row" style={{ gap: 20 }}>
          <TextLink href="/">Back to home</TextLink>
          <TextLink icon={<Calendar />}>Add to calendar</TextLink>
          <TextLink icon={<Copy />}>Copy details</TextLink>
          <TextLink icon={<Pen />}>Add notes</TextLink>
          <TextLink icon={<ArrowRight />}>See all</TextLink>
          <TextLink href="https://openlibrary.org" external icon={<ExternalLink />}>Open Library</TextLink>
        </div>
        <nav className="row" style={{ justifyContent: "space-between" }} aria-label="Pager example">
          <TextLink icon={<ChevronLeft />} iconPosition="before">Older</TextLink>
          <span className="mono">2026</span>
          <TextLink icon={<ChevronRight />} disabled>Newer</TextLink>
        </nav>
      </Card>

      <Card className="stack">
        <h2>Chips</h2>
        <div className="row" role="group" aria-label="Are you coming?">
          {RSVP.map(([k, label]) => (
            <Chip key={k} pressed={rsvp === k} onClick={() => setRsvp(k)}>{label}</Chip>
          ))}
        </div>
        <div className="row">
          <Chip>Snacks</Chip><Chip>Wine</Chip><Chip>Dessert</Chip>
        </div>
      </Card>

      <Card className="stack">
        <h2>Avatars</h2>
        <div className="row" style={{ gap: 14 }}>
          {PEOPLE.map(([k, n]) => <AvatarButton key={n} avatarKey={k} name={n} label={`${n}'s profile`} />)}
        </div>
        <div className="row" style={{ alignItems: "flex-end", gap: 16 }}>
          <Avatar avatarKey="hope" name="Hope" size="sm" />
          <Avatar avatarKey="hope" name="Hope" size="md" />
          <Avatar avatarKey="hope" name="Hope" size="xl" />
          <Avatar avatarKey="hope" name="Hope" size="xxl" />
        </div>
      </Card>

      <div className="stack">
        <h2>Cards</h2>
        <Card><p>Plain card: card fill, 2px white edge.</p></Card>
        <Card variant="host"><p>Host: periwinkle outline.</p></Card>
        <Card variant="you"><p>You: butter tile.</p></Card>
        <Card variant="dashed"><p>Dashed: an empty slot to add to.</p></Card>
      </div>

      <Card className="stack">
        <h2>Pills and genre tags</h2>
        <div className="row"><span className="pill">Next meeting</span><span className="pill pill--yellow">Picked</span></div>
        <div className="row" style={{ gap: 12 }}>
          {GENRES.map((g) => (
            <span key={g} className="genre genre--tilt" style={{ background: `var(--genre-${g})` }}>{g}</span>
          ))}
        </div>
      </Card>
    </main>
  );
}
