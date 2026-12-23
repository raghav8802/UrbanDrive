import { nextFreeDay, overlaps, type DateRange } from "@urban/core";

export function availabilityFor(blocked: DateRange[] = [], today: string, range?: DateRange | null) {
  const wanted = range ?? { start: today, end: today };
  return { free: !blocked.some((b) => overlaps(b, wanted)), next: nextFreeDay(blocked, range ? wanted.start : today), today };
}
