import Link from "next/link";
import { Avatar, type AvatarSize } from "./Avatar";

/** An avatar that navigates (the app bar's way to Profile). Same hover ring as AvatarButton. */
export function AvatarButtonLink({ href, avatarKey, name, size = "md", label }: {
  href: string; avatarKey?: string | null; name: string; size?: AvatarSize; label: string;
}) {
  return (
    <Link href={href} className="av-btn" aria-label={label}>
      <Avatar avatarKey={avatarKey} name={name} size={size} />
    </Link>
  );
}
