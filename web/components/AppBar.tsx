import Link from "next/link";
import { Logo } from "@/components/Brand";
import { AvatarButtonLink } from "./AvatarLink";
import { TextLink } from "./TextLink";

type Props = {
  /** Shows "Back to …" in place of the profile picture, e.g. { href: "/vote", label: "the shortlist" }. */
  back?: { href: string; label: string };
  avatarKey?: string | null;
  name?: string;
  className?: string;
};

/**
 * App bar. Phones show no logo (the open book at the top of the screen stands in for it): a back link on the left,
 * or your picture (to Profile) on the right. The logo here only shows on wide screens for pages without the sidebar.
 * On desktop the sidebar carries the logo and profile, so the bar only shows when there's a back link.
 */
export function AppBar({ back, avatarKey, name = "You", className }: Props) {
  return (
    <header className={className ? `appbar ${className}` : "appbar"}>
      <Link className="wordmark" href="/" aria-label="Book It home">
        <Logo className="logo" />
      </Link>
      {back ? (
        <TextLink href={back.href}>Back to {back.label}</TextLink>
      ) : (
        <AvatarButtonLink href="/profile" avatarKey={avatarKey} name={name} label="Your profile and settings" />
      )}
    </header>
  );
}
