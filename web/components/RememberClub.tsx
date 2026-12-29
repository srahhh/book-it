"use client";

import { useEffect } from "react";
import { rememberClub } from "@/lib/supabase/client";

/** Notes this club on the device, so a lost sign-in can rejoin it on its own (see lib/supabase/client.ts). */
export function RememberClub({ clubId, token, memberId }: { clubId: string; token: string; memberId: string }) {
  useEffect(() => { rememberClub({ clubId, token, memberId }); }, [clubId, token, memberId]);
  return null;
}
