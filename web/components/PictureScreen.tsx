"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { AvatarGrid } from "./AvatarPicker";

/** Pick your picture: saves to your member in this club, then goes back to your profile. */
export function PictureScreen({ memberId, name, value }: { memberId: string; name: string; value: string | null }) {
  const router = useRouter();
  const [err, setErr] = useState("");
  async function save(k: string) {
    const { error } = await getSupabase()!.from("members").update({ avatar_key: k }).eq("id", memberId);
    if (error) { setErr(friendlyError(error)); return; }
    router.push("/profile");
    router.refresh();
  }
  return (
    <>
      <AvatarGrid name={name} value={value} onSave={save} onCancel={() => router.push("/profile")} />
      {err ? <p className="small error" role="alert">{err}</p> : null}
    </>
  );
}
