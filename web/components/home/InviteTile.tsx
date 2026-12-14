"use client";

import { TextLink } from "../TextLink";
import { Copy } from "../icons";
import { useInvite } from "./useInvite";

/** The dashed "Invite some folks!" tile at the end of the hosting order while you're on your own. */
export function InviteTile({ club, meId }: { club: { id: string; name: string; link_token: string }; meId: string }) {
  const { invite, message } = useInvite(club, meId);
  return (
    <>
      <div className="who invite">
        <p>Invite some folks!</p>
        <TextLink icon={<Copy />} onClick={invite}>Copy the link</TextLink>
      </div>
      {message ? <p className="small rota-msg" role="status">{message}</p> : null}
    </>
  );
}
