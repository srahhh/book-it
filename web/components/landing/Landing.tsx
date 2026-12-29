import Link from "next/link";
import { Button } from "../Button";
import { TextLink } from "../TextLink";

// Figma: "Desktop / Landing" (292:5582) and "Phone / Landing" (292:5671).
// Each card's art is the Figma Art layer's stack of image fills, bottom first: a full-cover image, or one
// placed by percent of the 362 × 200 box (the box keeps that shape at every size, so the placements hold).
type Layer = { src: string; at?: [number, number, number, number] }; // left, top, width, height in %
const A = "/assets/landing/";
const FEATURES: { title: string; body: string; bg?: string; art: Layer[] }[] = [
  { title: "No passwords. No emails.", body: "Book It is tied to your device, so joining takes one link and a first name (chicken avatar optional.)",
    bg: "#F5F3F0", art: [{ src: A + "join-1.webp", at: [10.73, -113.13, 78.55, 300.75] }, { src: A + "join-2.webp", at: [13.5, 0.43, 72.8, 103.82] }] },
  { title: "A fair pick, every time", body: "Everyone ranks the options. Ranked-choice voting finds the book the most people are happy with.",
    art: [{ src: A + "pick-1.webp" }, { src: A + "pick-2.webp", at: [-3.62, -0.12, 107.24, 107.38] }, { src: A + "pick-3.webp", at: [0.04, 0.03, 99.94, 100.11] }] },
  { title: "Your shelf, kept together", body: "Everyone pitches in to keep track of what you’ve read, and every book that was in the running.",
    art: [{ src: A + "shelf.webp", at: [-8.14, -8.17, 155.18, 145.88] }] },
  { title: "Notes and reactions", body: "Keep notes on the book and capture how it made you feel, together.",
    art: [{ src: A + "notes-1.webp" }, { src: A + "notes-2.webp", at: [0, 0, 100, 188.95] }, { src: A + "notes-3.webp", at: [-1.32, -17.95, 103.16, 151.91] }] },
  { title: "Covers and summaries", body: "Type a title or paste a link. Book It pulls in the cover and summary for you.",
    bg: "rgba(0, 0, 0, .2)", art: [{ src: A + "covers.webp", at: [0, 0, 133.15, 179.31] }] },
  { title: "Who’s bringing what", body: "Sort out snacks and drinks for each meeting without a single group text.",
    art: [{ src: A + "bring-1.webp" }, { src: A + "bring-2.webp", at: [-14.88, 0, 124.47, 148.67] }, { src: A + "bring-3.webp", at: [0.03, 0.2, 100, 106.28] }] },
];
const HERO_ART = A + "hero.webp";

/** book-it.club for someone who isn't in a club yet: what Book It is, and the two ways in. */
export function Landing() {
  return (
    <div className="landing">
      <header className="ld-nav">
        <Link href="/" className="ld-logo"><img src={A + "logo.webp"} alt="Book It" width={90} height={65} /></Link>
        <div className="ld-actions">
          <TextLink href="/start?invite=1" className="ld-ink">Got an invite?</TextLink>
          <Button href="/start" className="ld-desk">Start a club</Button>
        </div>
      </header>

      <main>
        <section className="ld-hero" aria-labelledby="ld-h">
          <div className="ld-copy">
            <p className="mono">A FREE AND EASY TOOL TO MANAGE YOUR BOOK CLUB</p>
            <div className="ld-art ld-heroart ld-phone"><img src={HERO_ART} alt="" /></div>
            <h1 id="ld-h">Keep the focus on the fun.</h1>
            <p className="ld-lede">Book It handles the planning and the remembering, so your get-togethers are all about the book😉</p>
            <div className="ld-buttons">
              <Button href="/start">Start your club</Button>
              <Button href="/start?invite=1" variant="secondary">Got an invite?</Button>
            </div>
            <p className="ld-small">No passwords, no emails– synched across desktop and mobile.</p>
          </div>
          <div className="ld-art ld-heroart ld-desk"><img src={HERO_ART} alt="" /></div>
        </section>

        <section className="ld-features" aria-labelledby="ld-f">
          <div className="ld-head">
            <h2 id="ld-f">Start your club</h2>
            <p className="ld-lede">Everyone in the club can help run it, and enjoys access to all features</p>
          </div>
          <ul className="ld-grid">
            {FEATURES.map((f) => (
              <li key={f.title} className="ld-card">
                <div className="ld-art" style={f.bg ? { background: f.bg } : undefined}>
                  {f.art.map((l) => (
                    <img key={l.src} src={l.src} alt="" loading="lazy" decoding="async"
                      style={l.at ? { left: `${l.at[0]}%`, top: `${l.at[1]}%`, width: `${l.at[2]}%`, height: `${l.at[3]}%`, objectFit: "fill" } : undefined} />
                  ))}
                </div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </li>
            ))}
          </ul>
          <p className="mono ld-limits">Up to 20 members per club&nbsp;&nbsp;·&nbsp;&nbsp;Up to 3 clubs each&nbsp;&nbsp;·&nbsp;&nbsp;Free</p>
        </section>

        <section className="ld-cta" aria-labelledby="ld-c">
          <div className="ld-band">
            <div className="ld-bandcopy">
              <h2 id="ld-c">Your next meeting, sorted.</h2>
              <p className="ld-lede">Start a club in a minute, then share one link with everyone.</p>
            </div>
            <Button href="/start">Start your club</Button>
          </div>
        </section>
      </main>

      <footer className="ld-foot">
        <div className="ld-notes">
          <p>Book It is a free, independent project.</p>
          <p>We use Microsoft Clarity to see how people use Book It, so we can make it better. Details are in our privacy policy.</p>
        </div>
        <div className="ld-links">
          <TextLink href="/privacy">Privacy policy</TextLink>
          <TextLink href="/start?invite=1">Got an invite?</TextLink>
        </div>
      </footer>
    </div>
  );
}
