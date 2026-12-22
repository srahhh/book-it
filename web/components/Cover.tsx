/**
 * A book cover: the Open Library image when there is one, otherwise a printed-look cover in one of
 * six colour pairs (picked from the title, so a book always gets the same one) with the title on it.
 * The printed cover sits under the photo, so it shows while the photo loads.
 */
export function Cover({ title, src, width }: { title: string; src: string | null; width?: number }) {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const kind = `k${(h % 6) + 1}`;
  return (
    <div className={`cover ${kind}${src ? " real" : ""}`} style={width ? ({ "--w": `${width}px` } as React.CSSProperties) : undefined} aria-hidden="true">
      <span>{title}</span>
      {/* Keyed by address: a new book gets a fresh image, so the printed cover shows until it loads,
          never the previous book's picture. */}
      {src ? <img key={src} src={src} alt="" loading="lazy" decoding="async" /> : null}
    </div>
  );
}
