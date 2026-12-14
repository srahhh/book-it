import Link from "next/link";
import { AvatarButtonLink } from "./AvatarLink";
import { TextLink } from "./TextLink";

type Props = {
  /** Shows "Back to …" in place of the profile picture, e.g. { href: "/vote", label: "the shortlist" }. */
  back?: { href: string; label: string };
  avatarKey?: string | null;
  name?: string;
};

/**
 * App bar: the logo on the left; your picture (to Profile) or a back link on the right.
 * On desktop the sidebar carries the logo and profile, so the bar only shows when there's a back link.
 */
export function AppBar({ back, avatarKey, name = "You" }: Props) {
  return (
    <header className="appbar">
      <Link className="wordmark" href="/" aria-label="Book It home">
        <img src="/assets/logo-book.png" alt="" width={90} height={65} />
      </Link>
      {back ? (
        <TextLink href={back.href}>Back to {back.label}</TextLink>
      ) : (
        <AvatarButtonLink href="/profile" avatarKey={avatarKey} name={name} label="Your profile and settings" />
      )}
    </header>
  );
}
