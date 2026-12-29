import Link from "next/link";

/**
 * The toggle bar on Meet and Books: two parts of one page, one showing at a time.
 * Each part has its own address, so it's a pair of links with the current one marked.
 */
export function Toggle({ label, items, current }: { label: string; items: { href: string; label: string; key: string }[]; current: string }) {
  return (
    <nav className="toggle" aria-label={label}>
      {items.map((i) => (
        <Link key={i.key} href={i.href} className="tg" aria-current={i.key === current ? "page" : undefined} scroll={false}>{i.label}</Link>
      ))}
    </nav>
  );
}

export const MEET_PARTS = [
  { key: "vote", href: "/vote", label: "The vote" },
  { key: "bring", href: "/bring", label: "Who’s bringing what" },
];
export const BOOK_PARTS = [
  { key: "read", href: "/books", label: "All read" },
  { key: "ranked", href: "/vote/history", label: "All shortlisted" },
];
