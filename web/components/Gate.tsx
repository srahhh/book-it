import { AppBar } from "./AppBar";
import { Button } from "./Button";

/** A screen that needs something first, e.g. "Book the next meeting first". */
export function Gate({ title, text, href, label, art }: { title: string; text: string; href: string; label: string; art?: string }) {
  return (
    <main className="slim">
      <AppBar back={{ href: "/", label: "home" }} />
      {art ? <div className="illo" style={{ backgroundImage: `url(/assets/illo/${art}.webp)` }} aria-hidden="true" /> : null}
      <div className="stack"><h1>{title}</h1><p>{text}</p></div>
      <Button href={href} className="self-start">{label}</Button>
    </main>
  );
}
