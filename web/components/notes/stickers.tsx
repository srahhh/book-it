// The note reactions, drawn as line icons like the Figma file (paths from the prototype's STICON).
// Each has a label ("Cried so hard"); reactions show with their labels where there's room.
export const STICKERS = ["heart", "sparkle", "hundred", "fire", "point", "cry", "laugh", "wild", "ohmy", "dizzy", "hawt", "mind", "meh", "quote", "wine", "book", "star"] as const;
export type StickerKey = (typeof STICKERS)[number];

export const STICKER_NAME: Record<StickerKey, string> = {
  heart: "Heart", sparkle: "Sparkles", hundred: "100", fire: "Fire", point: "Pointing up", cry: "Crying",
  laugh: "Laughing", meh: "Meh", quote: "Quote", wine: "Wine", book: "Book", star: "Star",
  wild: "Wide eyes", ohmy: "Sweat smile", dizzy: "Dizzy", hawt: "Hot face", mind: "Mind blown",
};

/** What each reaction says, shown beside its icon. */
export const STICKER_LABEL: Record<StickerKey, string> = {
  heart: "Loved this", sparkle: "Beautiful writing", hundred: "So true", fire: "Hot take", point: "This part",
  cry: "Cried so hard", laugh: "Laughed out loud", meh: "Not for me", wild: "Wild", ohmy: "Oh my",
  dizzy: "What is happening", hawt: "Hawt", mind: "Mind blown", quote: "Quote of the book",
  wine: "Discuss over wine", book: "Couldn’t put it down", star: "Favorite moment",
};

/** Reactions you can tag your own note with ("So true" is for agreeing with someone else). */
export const TAGS = STICKERS.filter((k) => k !== "hundred");
export const isSticker = (k: string): k is StickerKey => (STICKERS as readonly string[]).includes(k);

const PATH: Record<StickerKey, string> = {
  wild: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM10.6 10.5a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0zM16.6 10.5a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0zM10.8 15.6h2.4",
  ohmy: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM8.5 13.5a4 4 0 0 0 7 0M7.8 10.2l1.4-1.2 1.4 1.2M13.4 10.2l1.4-1.2 1.4 1.2M20.5 2.5c-.9 1.3-1.4 2.1-1.4 2.8a1.4 1.4 0 0 0 2.8 0c0-.7-.5-1.5-1.4-2.8z",
  dizzy: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM8 8.8l2.4 2.4M10.4 8.8L8 11.2M13.6 8.8l2.4 2.4M16 8.8l-2.4 2.4M8.5 15.5c1-.8 2-.8 3 0s2 .8 3 0",
  hawt: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM8.3 10h2.2M13.5 10h2.2M8.5 13.5h7M10.5 13.5v2a1.5 1.5 0 0 0 3 0v-2",
  mind: "M19 14.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM12 2v3M7.3 3.4l1.4 2.4M16.7 3.4l-1.4 2.4M9.5 13.5h.01M14.5 13.5h.01M10.8 17.5h2.4",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  quote: "M9 7c-2 1-3 3-3 6v3h4v-4H8c0-2 .6-3 2-4M17 7c-2 1-3 3-3 6v3h4v-4h-2c0-2 .6-3 2-4",
  wine: "M12 11.5a3.5 3.5 0 0 0 3.5-3.5L16 3H8l.5 5a3.5 3.5 0 0 0 3.5 3.5zm0 0V20M8 21h8",
  book: "M6 4h10a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2zM6 18a2 2 0 0 1 2-2h10",
  star: "M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z",
  sparkle: "M10 3l1.6 4.4L16 9l-4.4 1.6L10 15l-1.6-4.4L4 9l4.4-1.6zM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z",
  hundred: "M3.5 8.2l2-1.4V15.5M10.5 7c-1.6 0-2.4 1.9-2.4 4.25S8.9 15.5 10.5 15.5s2.4-1.9 2.4-4.25S12.1 7 10.5 7zM17.5 7c-1.6 0-2.4 1.9-2.4 4.25s.8 4.25 2.4 4.25 2.4-1.9 2.4-4.25S19.1 7 17.5 7zM3.5 18.2l16.5-.8M5 20.5l13.5-.6",
  fire: "M12 21c-3.6 0-6-2.5-6-5.7 0-3 2.2-4.6 3.2-7.3.4 1.4 1.2 2.3 2 2.8.4-3.2 1.6-5.8 3.8-7.8-.3 2.7.8 4.6 2 6.3.8 1.2 1 2.4 1 3.7 0 4.4-2.6 8-6 8zM12 21c-1.6 0-2.8-1.1-2.8-2.7 0-1.8 1.4-2.6 2-4 .8 1.4 3.6 2.2 3.6 4.2 0 1.4-1.2 2.5-2.8 2.5z",
  point: "M10 13.5V4.6a1.5 1.5 0 0 1 3 0V12M13 11.6a1.5 1.5 0 0 1 3 0v1.2M16 12.4a1.5 1.5 0 0 1 3 0V16c0 2.8-2.2 5-5 5h-1.4c-1.9 0-3.4-.9-4.5-2.4l-2.6-3.4a1.4 1.4 0 0 1 2.2-1.7L10 16.2",
  cry: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM6.3 9.6c.7.6 1.8.6 2.5 0M15.2 9.6c.7.6 1.8.6 2.5 0M10 16c.5-1.5 3.5-1.5 4 0zM7.55 11.4v7.4M16.45 11.4v7.4",
  laugh: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM7.6 8.4l2.2 1.4-2.2 1.4M16.4 8.4l-2.2 1.4 2.2 1.4M8 13.2h8a4 4 0 0 1-8 0zM7.3 10.6C5.4 10.8 2.8 12 2.8 13.7c0 1 .9 1.7 2 1.4 1.3-.3 2-2 2.5-4.5zM16.7 10.6c1.9.2 4.5 1.4 4.5 3.1 0 1-.9 1.7-2 1.4-1.3-.3-2-2-2.5-4.5z",
  meh: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM8.7 10.2a.7.7 0 1 0 1.4 0 .7.7 0 1 0-1.4 0M13.9 10.2a.7.7 0 1 0 1.4 0 .7.7 0 1 0-1.4 0M8.8 16c1.8-1.2 4.4-1.4 6.4-.6",
};

export function StickerIcon({ k }: { k: StickerKey }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" aria-hidden="true" focusable="false">
      <path d={PATH[k]} stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round"
        transform={k === "laugh" ? "rotate(-22 12 12)" : undefined} />
    </svg>
  );
}
