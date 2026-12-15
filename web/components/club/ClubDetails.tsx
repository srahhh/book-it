"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { SaveStatus, track, type Save } from "../SaveStatus";

/** The club's name and description. Anyone can change them; it saves as you go and shows up in Recent changes. */
export function ClubDetails({ clubId, name, description }: { clubId: string; name: string; description: string }) {
  const router = useRouter();
  const [nm, setNm] = useState(name);
  const [desc, setDesc] = useState(description);
  const [save, setSave] = useState<Save>("idle");
  const last = useRef({ nm: name, desc: description });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function commit(n = nm, d = desc) {
    clearTimeout(timer.current);
    if (!n.trim()) { setSave({ error: "Give the club a name." }); return; }
    if (n.trim() === last.current.nm && d.trim() === last.current.desc) return;
    if (await track(setSave, () => getSupabase()!.rpc("update_club", { cid: clubId, new_name: n, new_description: d }), friendlyError)) {
      last.current = { nm: n.trim(), desc: d.trim() };
      router.refresh();
    }
  }
  const later = (n: string, d: string) => { clearTimeout(timer.current); timer.current = setTimeout(() => commit(n, d), 1200); };

  return (
    <>
      <div className="stack" style={{ gap: 8 }}>
        <label htmlFor="club-name">Club name</label>
        <input type="text" id="club-name" maxLength={80} value={nm} aria-describedby="club-save" aria-invalid={typeof save === "object" || undefined}
          onChange={(e) => { setNm(e.target.value); setSave("idle"); later(e.target.value, desc); }} onBlur={() => commit()}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }} />
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <label htmlFor="club-desc">Description</label>
        <textarea id="club-desc" rows={2} maxLength={200} value={desc} aria-describedby="club-save"
          onChange={(e) => { setDesc(e.target.value); setSave("idle"); later(nm, e.target.value); }} onBlur={() => commit()} />
        <SaveStatus state={save} id="club-save" />
      </div>
    </>
  );
}
