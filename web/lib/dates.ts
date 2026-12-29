// Dates for meetings. Meeting times are stored as instants and shown in the club's timezone.

const pad = (n: number) => String(n).padStart(2, '0');

/** Default for a new meeting: the third Friday of next month (brief, section 5), as YYYY-MM-DD. */
export function defaultMeetingDate(from = new Date()): string {
  const y = from.getFullYear(), m = from.getMonth() + 1;
  const firstDow = new Date(y, m, 1).getDay();
  const d = new Date(y, m, 1 + ((5 - firstDow + 7) % 7) + 14);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const fmt = (iso: string, tz: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts }).format(new Date(iso));

/** "Fri, Jan 15" */
export const shortDay = (iso: string, tz: string) => fmt(iso, tz, { weekday: 'short', month: 'short', day: 'numeric' });

/** "6:00 pm" */
export const timeOfDay = (iso: string, tz: string) =>
  fmt(iso, tz, { hour: 'numeric', minute: '2-digit' }).replace(' AM', ' am').replace(' PM', ' pm');

/** Short month label for each turn in the hosting order, counting from the upcoming meeting's month. */
export const turnMonth = (iso: string, tz: string, k: number) => {
  const [y, m] = fmt(iso, tz, { year: 'numeric', month: 'numeric' }).split('/').map(Number).reverse();
  return new Date(y, m - 1 + k, 1).toLocaleDateString('en-US', { month: 'short' });
};

/** The pill on the meeting card: "Just booked", "Tonight", "Tomorrow" or "12 days to go". */
export function meetingPill(startsAt: string, createdAt: string, tz: string, now = new Date()): string {
  if (now.getTime() - new Date(createdAt).getTime() < 24 * 3600 * 1000) return 'Just booked';
  const day = (d: Date) => fmt(d.toISOString(), tz, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const a = new Date(day(now)), b = new Date(day(new Date(startsAt)));
  const days = Math.round((b.getTime() - a.getTime()) / 86400000);
  return days <= 0 ? 'Tonight' : days === 1 ? 'Tomorrow' : `${days} days to go`;
}

/** Whole days from today to the meeting's day, both read in the club's timezone (1 = tomorrow). */
export function daysAway(startsAt: string, tz: string, now = new Date()): number {
  const day = (d: Date) => new Date(fmt(d.toISOString(), tz, { year: 'numeric', month: '2-digit', day: '2-digit' }));
  return Math.round((day(new Date(startsAt)).getTime() - day(now).getTime()) / 86400000);
}

/** The month after the meeting, in full ("February"): the book options are for that meeting. */
/** "January": the month a meeting falls in. */
export const monthOf = (iso: string, tz: string) => fmt(iso, tz, { month: 'long' });

export const monthAfter = (iso: string, tz: string) => {
  const [y, m] = fmt(iso, tz, { year: 'numeric', month: 'numeric' }).split('/').map(Number).reverse();
  return new Date(y, m, 1).toLocaleDateString('en-US', { month: 'long' });
};

/** "Friday, January 15" */
export const longDay = (iso: string, tz: string) => fmt(iso, tz, { weekday: 'long', month: 'long', day: 'numeric' });

/** Once a meeting starts, Home asks to set the next one. */
export const hasStarted = (startsAt: string, now = Date.now()) => now >= new Date(startsAt).getTime();
