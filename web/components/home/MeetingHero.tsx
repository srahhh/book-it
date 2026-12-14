import { meetingPill, shortDay, timeOfDay } from "@/lib/dates";
import type { Meeting, Member } from "@/lib/club";

/**
 * The next meeting on Home. Milestone 2 shows the date, time, place and book;
 * RSVP, Add to calendar, Copy details and Add notes arrive in milestone 4.
 */
export function MeetingHero({ meeting, tz, host, meId, firstMeeting }: {
  meeting: Meeting; tz: string; host: Member | undefined; meId: string; firstMeeting: boolean;
}) {
  const place = meeting.place || (host ? (host.id === meId ? "your place" : `${host.name}’s place`) : "a place to be decided");
  const book = meeting.book
    ? `Reading ${meeting.book.title}${meeting.book.author ? ` by ${meeting.book.author}` : ""}.`
    : meeting.decide_together ? "You’ll pick the first book together."
    : firstMeeting ? "First book to be decided. Pick it now or together at the meeting."
    : "Book to be decided.";
  return (
    <section className="hero" aria-labelledby="hero-h">
      <div className="row"><span className="pill">{meetingPill(meeting.starts_at, meeting.created_at, tz)}</span></div>
      <h2 className="date" id="hero-h"><span className="upn">Up next</span>{shortDay(meeting.starts_at, tz)}</h2>
      <p className="det small">{timeOfDay(meeting.starts_at, tz)} at {place}. {book}</p>
      <div className="art" aria-hidden="true" />
    </section>
  );
}
