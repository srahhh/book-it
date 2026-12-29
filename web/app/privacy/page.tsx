import Link from "next/link";
import { Logo } from "@/components/Brand";

export const metadata = { title: "Privacy policy · Book It", description: "What Book It keeps about you, who can see it, and how to remove it." };

const CONTACT = "book-it.club@proton.me";

const ROWS: [string, string, string][] = [
  ["Your first name and the picture you pick", "So your club knows who’s who", "Everyone in your clubs"],
  ["A device sign-in (an anonymous ID kept in a cookie)", "So Book It remembers you without a password", "No one; only the app uses it"],
  ["RSVPs and what you sign up to bring", "To plan each meeting", "Everyone in that club"],
  ["Book options you add, with any note", "So the club can choose a book", "Everyone in that club"],
  ["Your ranked ballot", "To count the vote", "Only you. The club sees the result of the count, not your ballot"],
  ["Notes, quotes and reactions", "To share thoughts on the book", "Everyone in that club"],
  ["Food preferences you choose, such as vegetarian or no nuts", "So hosts can plan food", "Only you. Your club sees counts with no names, such as “two vegetarians are coming”"],
  ["Your favorite books", "For your own profile", "Only you"],
  ["Reminder settings and your notification subscription", "To send the reminders you asked for", "No one"],
  ["Recordings of how you use the app (see Microsoft Clarity below)", "To find and fix what’s confusing", "Book It, and Microsoft as the provider"],
];

/** The privacy policy. Public: no club or device needed. Keep it in step with the doc "Book It privacy policy". */
export default function PrivacyPage() {
  return (
    <div className="app app--bare">
      <main className="slim prose">
        <header className="appbar appbar--bare">
          <Link className="wordmark" href="/" aria-label="Book It">
            <Logo className="logo" />
          </Link>
        </header>

        <h1>Privacy policy</h1>
        <p className="small">Effective December 16, 2026</p>
        <p>Book It (book-it.club) is a free, independent app for book clubs. In this policy, “Book It”, “we” and “us” mean the person who runs it. This page says what Book It keeps about you, who can see it, and how to remove it.</p>

        <h2>The short version</h2>
        <ul>
          <li>Book It keeps only what your club needs: your first name, the picture you pick, and what you add to the club.</li>
          <li>There are no passwords or emails. Book It remembers your device instead.</li>
          <li>We don’t sell your information or show ads.</li>
          <li>We use Microsoft Clarity to record how people use the app, so we can find what’s confusing and fix it.</li>
        </ul>

        <h2>What Book It keeps</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">What</th><th scope="col">Why</th><th scope="col">Who can see it</th></tr></thead>
            <tbody>{ROWS.map(([what, why, who]) => <tr key={what}><td>{what}</td><td>{why}</td><td>{who}</td></tr>)}</tbody>
          </table>
        </div>
        <p>Food preferences are optional. Some, such as no nuts or gluten-free, can hint at an allergy or a health need. Your club never sees whose they are, only how many of the people coming have each one.</p>

        <h2>Who else handles it</h2>
        <p>Book It uses a few services to run. They handle your information only to provide that service.</p>
        <ul>
          <li><b>Supabase</b> stores the app’s data.</li>
          <li><b>Vercel</b> hosts the app.</li>
          <li><b>Microsoft Clarity</b> records how the app is used (more below).</li>
          <li><b>Open Library, Apple Books and Goodreads</b>: when you add a book, the title or link you enter is sent to look up its cover and summary. Nothing about you is sent.</li>
        </ul>

        <h2>Microsoft Clarity</h2>
        <p>Clarity records taps, scrolls and what appears on screen, so we can watch where people get stuck. What you type into a box is hidden while you type, but anything saved and shown in the app, such as a note, can appear in a recording. Recordings are kept for up to 30 days. Microsoft collects and uses this data as described in the <a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noopener noreferrer">Microsoft Privacy Statement</a>.</p>

        <h2>What we don’t do</h2>
        <ul>
          <li>We don’t sell or rent your information.</li>
          <li>We don’t show ads or share your information with advertisers.</li>
          <li>We don’t share it with anyone beyond the services listed above, unless the law requires it.</li>
        </ul>

        <h2>Do Not Track</h2>
        <p>Book It doesn’t respond to browsers’ Do Not Track signals.</p>

        <h2>Your choices</h2>
        <ul>
          <li><b>Change your details:</b> edit your name, picture and food preferences any time on your profile.</li>
          <li><b>Leave a club:</b> your name comes off the member list. Notes you wrote stay in the club with your first name on them.</li>
          <li><b>When a club ends:</b> when the last member leaves, the club and everything in it is deleted.</li>
          <li><b>Delete everything:</b> to remove all your information, including notes you wrote, email <a href={`mailto:${CONTACT}`}>{CONTACT}</a> and we’ll delete it within 30 days.</li>
        </ul>

        <h2>Age</h2>
        <p>Book It is meant for adults and isn’t directed at anyone under 18.</p>

        <h2>Security</h2>
        <p>Book It is served only over encrypted connections. Club content is visible only to that club’s members.</p>

        <h2>Changes to this policy</h2>
        <p>When this policy changes, we’ll update it here with a new effective date. If a change affects what we collect or who sees it, we’ll say so in the app.</p>

        <h2>Contact</h2>
        <p>Questions or requests: <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>
      </main>
    </div>
  );
}
