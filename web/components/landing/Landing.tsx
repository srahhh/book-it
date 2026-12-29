import Link from "next/link";
import { Logo } from "../Brand";
import { Button } from "../Button";
import { TextLink } from "../TextLink";

// Figma: "Desktop / Landing" (292:5582) and "Phone / Landing" (292:5671).
// art: null marks a picture still to come out of Figma (a blank tile holds its place).
const FEATURES: { title: string; body: string; art: string | null }[] = [
  { title: "No passwords. No emails.", body: "Book It is tied to your device, so joining takes one link and a first name (chicken avatar optional.)", art: null },
  { title: "A fair pick, every time", body: "Everyone ranks the options. Ranked-choice voting finds the book the most people are happy with.", art: "/assets/illo/count.webp" },
  { title: "Your shelf, kept together", body: "Everyone pitches in to keep track of what you’ve read, and every book that was in the running.", art: null },
  { title: "Notes and reactions", body: "Keep notes on the book and capture how it made you feel, together.", art: "/assets/illo/notes.webp" },
  { title: "Covers and summaries", body: "Type a title or paste a link. Book It pulls in the cover and summary for you.", art: null },
  { title: "Who’s bringing what", body: "Sort out snacks and drinks for each meeting without a single group text.", art: "/assets/illo/bring.webp" },
];
const HERO_ART: string | null = null;

/** book-it.club for someone who isn't in a club yet: what Book It is, and the two ways in. */
export function Landing() {
  return (
    <div className="landing">
      <header className="ld-nav">
        <Link href="/" className="ld-logo" aria-label="Book It home"><Logo className="logo" /></Link>
        <div className="ld-actions">
          <TextLink href="/start?invite=1" className="ld-ink">Got an invite?</TextLink>
          <Button href="/start" className="ld-desk">Start a club</Button>
        </div>
      </header>

      <main>
        <section className="ld-hero" aria-labelledby="ld-h">
          <div className="ld-copy">
            <p className="mono">A FREE AND EASY TOOL TO MANAGE YOUR BOOK CLUB</p>
            <div className="ld-art ld-heroart ld-phone">{HERO_ART ? <img src={HERO_ART} alt="" /> : null}</div>
            <h1 id="ld-h">Keep the focus on the fun.</h1>
            <p className="ld-lede">Book It handles the planning and the remembering, so your get-togethers are all about the book😉</p>
            <div className="ld-buttons">
              <Button href="/start">Start your club</Button>
              <Button href="/start?invite=1" variant="secondary">Got an invite?</Button>
            </div>
            <p className="ld-small">No passwords, no emails– synched across desktop and mobile.</p>
          </div>
          <div className="ld-art ld-heroart ld-desk">{HERO_ART ? <img src={HERO_ART} alt="" /> : null}</div>
        </section>

        <section className="ld-features" aria-labelledby="ld-f">
          <div className="ld-head">
            <h2 id="ld-f">Start your club</h2>
            <p className="ld-lede">Everyone in the club can help run it, and enjoys access to all features</p>
          </div>
          <ul className="ld-grid">
            {FEATURES.map((f) => (
              <li key={f.title} className="ld-card">
                <div className="ld-art">{f.art ? <img src={f.art} alt="" loading="lazy" decoding="async" /> : null}</div>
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
