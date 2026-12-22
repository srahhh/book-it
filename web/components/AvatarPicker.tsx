"use client";

import { useState } from "react";
import { AVATARS, filterAvatars, QUICK, type AvatarFilter } from "@/lib/avatars";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { Chip } from "./Chip";
import { TextLink } from "./TextLink";
import { ArrowRight } from "./icons";

/** The quick row: nine pictures (seven on narrow phones), the chosen one first, then "See all". */
export function AvatarQuickRow({ value, onChange, onSeeAll, label = "Pick a picture" }: {
  value: string | null; onChange: (k: string) => void; onSeeAll: () => void; label?: string;
}) {
  const keys = [...new Set([...(value ? [value] : []), ...QUICK])].slice(0, 9);
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="stack" style={{ gap: 6 }}>
        <span className="label" id="av-l">{label}</span>
        <p className="small">Optional. You can change it later from your profile.</p>
      </div>
      <div className="row avrow" role="radiogroup" aria-labelledby="av-l">
        {keys.map((k, i) => (
          <button key={k} type="button" role="radio" aria-checked={k === value} aria-label={`Picture ${i + 1}`} onClick={() => onChange(k)}>
            <Avatar avatarKey={k} name="" />
          </button>
        ))}
      </div>
      <TextLink icon={<ArrowRight />} onClick={onSeeAll} className="self-start">See all</TextLink>
    </div>
  );
}

const FILTERS: [AvatarFilter, string][] = [["all", "All"], ["people", "People"], ["animals", "Animals and treats"]];

/** Pick your picture: all 130, filtered All / People / Animals and treats, with Save and Cancel. */
export function AvatarGrid({ name, value, onSave, onCancel }: {
  name: string; value: string | null; onSave: (k: string) => void; onCancel: () => void;
}) {
  const [pick, setPick] = useState<string | null>(value);
  const [filter, setFilter] = useState<AvatarFilter>("all");
  const list = filterAvatars(filter);
  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 8 }}>
        <h1 id="pick-h" tabIndex={-1}>Pick your picture</h1>
        <p className="small">It shows next to your name everywhere in the club. You can change it any time.</p>
      </div>
      <div className="row" style={{ gap: 20, flexWrap: "nowrap" }}>
        <Avatar avatarKey={pick} name={name || "?"} size="xxl" />
        <div className="stack" style={{ gap: 4 }}>
          <h2>{name || "You"}</h2>
          <p className="small">Shown next to your name</p>
        </div>
      </div>
      <div className="row" role="group" aria-label="Show">
        {FILTERS.map(([k, l]) => <Chip key={k} pressed={filter === k} onClick={() => setFilter(k)}>{l}</Chip>)}
      </div>
      <div className="avgrid" role="radiogroup" aria-label="Pictures">
        {list.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={k === pick} aria-label={`Picture ${AVATARS.indexOf(k as (typeof AVATARS)[number]) + 1}`} onClick={() => setPick(k)}>
            <Avatar avatarKey={k} name="" />
          </button>
        ))}
      </div>
      <div className="row" style={{ gap: 20, flexWrap: "nowrap" }}>
        <Button wide onClick={() => pick && onSave(pick)} disabled={!pick}>Save picture</Button>
        <TextLink onClick={onCancel}>Cancel</TextLink>
      </div>
    </div>
  );
}
