import type { DateRange } from "./types.ts";

/** Dates travel as YYYY-MM-DD strings, so no time zone can shift a booking by a day. */
export const MAX_ADVANCE_DAYS = 180;
export const MAX_RENTAL_DAYS = 30;

const DAY = 86_400_000;
const toUtc = (d: string) => Date.parse(`${d}T00:00:00Z`);

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const t = toUtc(value);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === value;
}

export const addDays = (d: string, n: number) => new Date(toUtc(d) + n * DAY).toISOString().slice(0, 10);

/** Calendar days in a range, counting both the pickup day and the return day. */
export const countDays = (start: string, end: string) => Math.round((toUtc(end) - toUtc(start)) / DAY) + 1;

export const overlaps = (a: DateRange, b: DateRange) => a.start <= b.end && b.start <= a.end;

/** Today in India, whatever time zone the server runs in. */
export const todayInIndia = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** First free day on or after `from`, or null when the car is taken for the whole booking window. */
export function nextFreeDay(blocked: DateRange[], from: string): string | null {
  const last = addDays(from, MAX_ADVANCE_DAYS);
  let day = from;
  while (day <= last) {
    const hit = blocked.find((r) => r.start <= day && day <= r.end);
    if (!hit) return day;
    day = addDays(hit.end, 1);
  }
  return null;
}

export const formatDate = (d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(new Date(toUtc(d)));

export const formatRange = (start: string, end: string) =>
  start === end ? formatDate(start) : `${formatDate(start, { day: "numeric", month: "short" })} to ${formatDate(end)}`;

export type RangeProblem = string | null;

/** One set of rules for the calendar, the booking form and the server. */
export function checkRange(range: DateRange, today: string, minDays = 1): RangeProblem {
  if (!isDate(range.start) || !isDate(range.end)) return "Choose a pickup date and a return date.";
  if (range.end < range.start) return "The return date must be on or after the pickup date.";
  if (range.start < today) return "The pickup date has already passed.";
  if (range.end > addDays(today, MAX_ADVANCE_DAYS)) return `Bookings open ${MAX_ADVANCE_DAYS} days ahead. Choose earlier dates.`;
  const days = countDays(range.start, range.end);
  if (days > MAX_RENTAL_DAYS) return `Online bookings are up to ${MAX_RENTAL_DAYS} days. Call us for longer rentals.`;
  if (days < minDays) return `This car is rented for at least ${minDays} days.`;
  return null;
}
