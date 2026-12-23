import { randomBytes, randomInt } from "node:crypto";
import { checkRange, quote, todayInIndia, type Booking, type BookingInput, type BookingStatus, type Car, type DateRange, type Hold, type HoldInput } from "@urban/core";
import type { Db, Query } from "./client.ts";

const COLUMNS = `b.id, b.ref, b.token, b.car_id, c.brand || ' ' || c.model AS car_name, b.start_date::text AS start, b.end_date::text AS "end",
  b.pickup_time, b.days, b.price_per_day, b.total, b.deposit, b.km_included, b.extra_km_rate, b.customer_name, b.phone, b.email, b.message,
  b.status, b.admin_note, to_char(b.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS created_at`;
const FROM = "FROM bookings b JOIN cars c ON c.id = b.car_id";
const ACTIVE = "status IN ('pending','confirmed')";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

type Clash = DateRange & { kind: "booking" | "hold"; label: string };

/**
 * Locks the car row, then looks for clashes. Every write that takes dates goes through this lock,
 * so two customers booking the same dates at the same moment cannot both succeed.
 */
async function lockAndFindClash(q: Query, carId: string, r: DateRange): Promise<{ car?: Car; clash?: Clash }> {
  const [car] = await q<Car>("SELECT * FROM cars WHERE id = $1 FOR UPDATE", [carId]);
  if (!car) return {};
  const [clash] = await q<Clash>(
    `SELECT 'booking' AS kind, ref || ' (' || customer_name || ')' AS label, start_date::text AS start, end_date::text AS "end"
       FROM bookings WHERE car_id = $1 AND ${ACTIVE} AND start_date <= $3::date AND end_date >= $2::date
     UNION ALL
     SELECT 'hold', reason, start_date::text, end_date::text
       FROM holds WHERE car_id = $1 AND start_date <= $3::date AND end_date >= $2::date
     LIMIT 1`,
    [carId, r.start, r.end],
  );
  return { car, clash };
}

export async function createBooking(db: Db, carId: string, input: BookingInput, today = todayInIndia()): Promise<Result<{ token: string }>> {
  return db.tx(async (q) => {
    const { car, clash } = await lockAndFindClash(q, carId, input);
    if (!car || car.status !== "live") return { ok: false, error: "This car is no longer available to book." };
    const problem = checkRange(input, today, car.min_days);
    if (problem) return { ok: false, error: problem };
    if (clash) return { ok: false, error: "Someone has just taken some of these dates. Choose different dates." };
    const [open] = await q<{ n: number }>("SELECT count(*)::int AS n FROM bookings WHERE phone = $1 AND status = 'pending'", [input.phone]);
    if (open!.n >= 3) return { ok: false, error: "You already have 3 requests waiting for confirmation. Call us to book more." };

    const { days, total, kmIncluded } = quote(car, input.start, input.end);
    const token = randomBytes(18).toString("base64url");
    let ref: string;
    do ref = `UD${randomInt(100000, 1000000)}`;
    while ((await q("SELECT 1 FROM bookings WHERE ref = $1", [ref])).length);
    await q(
      `INSERT INTO bookings (ref, token, car_id, start_date, end_date, pickup_time, days, price_per_day, total, deposit, km_included, extra_km_rate, customer_name, phone, email, message)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [ref, token, carId, input.start, input.end, input.pickup_time, days, car.price_per_day, total, car.deposit, kmIncluded, car.extra_km_rate, input.customer_name, input.phone, input.email, input.message],
    );
    return { ok: true, value: { token } };
  });
}

export async function createHold(db: Db, h: HoldInput): Promise<Result<null>> {
  return db.tx(async (q) => {
    const { car, clash } = await lockAndFindClash(q, h.car_id, h);
    if (!car) return { ok: false, error: "This car no longer exists." };
    if (clash) return { ok: false, error: `These dates overlap ${clash.kind === "hold" ? "another hold" : "booking"}: ${clash.label}, ${clash.start} to ${clash.end}.` };
    await q("INSERT INTO holds (car_id, start_date, end_date, reason, note) VALUES ($1,$2,$3,$4,$5)", [h.car_id, h.start, h.end, h.reason, h.note]);
    return { ok: true, value: null };
  });
}

export async function deleteHold(db: Db, id: string) {
  await db.query("DELETE FROM holds WHERE id = $1", [id]);
}

export async function listHolds(db: Db, from: string): Promise<Hold[]> {
  return db.query(`SELECT id, car_id, start_date::text AS start, end_date::text AS "end", reason, note FROM holds WHERE end_date >= $1::date ORDER BY start_date`, [from]);
}

/** Dates the public may see as taken, per car. Carries no customer details or reasons. */
export async function blockedRanges(db: Db, from = todayInIndia()): Promise<Map<string, DateRange[]>> {
  const rows = await db.query<DateRange & { car_id: string }>(
    `SELECT car_id, start_date::text AS start, end_date::text AS "end" FROM bookings WHERE ${ACTIVE} AND end_date >= $1::date
     UNION ALL SELECT car_id, start_date::text, end_date::text FROM holds WHERE end_date >= $1::date ORDER BY start`,
    [from],
  );
  const map = new Map<string, DateRange[]>();
  for (const { car_id, start, end } of rows) map.set(car_id, [...(map.get(car_id) ?? []), { start, end }]);
  return map;
}

export async function listBookings(db: Db, status?: BookingStatus): Promise<Booking[]> {
  return db.query(
    `SELECT ${COLUMNS} ${FROM} WHERE ($1::text IS NULL OR b.status = $1)
     ORDER BY (b.status = 'pending') DESC, (b.status = 'confirmed') DESC, b.start_date DESC LIMIT 500`,
    [status ?? null],
  );
}

export async function activeBookings(db: Db, from: string): Promise<Booking[]> {
  return db.query(`SELECT ${COLUMNS} ${FROM} WHERE b.${ACTIVE} AND b.end_date >= $1::date ORDER BY b.start_date`, [from]);
}

export async function bookingByToken(db: Db, token: string): Promise<Booking | null> {
  return (await db.query<Booking>(`SELECT ${COLUMNS} ${FROM} WHERE b.token = $1`, [token]))[0] ?? null;
}

export async function findBooking(db: Db, ref: string, phone: string): Promise<Booking | null> {
  return (await db.query<Booking>(`SELECT ${COLUMNS} ${FROM} WHERE b.ref = $1 AND b.phone = $2`, [ref, phone]))[0] ?? null;
}

/** A cancelled or completed booking has given up its dates, so it can never be reopened. */
const NEXT: Record<BookingStatus, BookingStatus[]> = { pending: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled"], completed: [], cancelled: [] };

export async function setBookingStatus(db: Db, id: string, to: BookingStatus): Promise<boolean> {
  const from = (Object.keys(NEXT) as BookingStatus[]).filter((s) => NEXT[s].includes(to));
  if (!from.length) return false;
  const rows = await db.query(`UPDATE bookings SET status = $2 WHERE id = $1 AND status IN (${from.map((s) => `'${s}'`).join(",")}) RETURNING id`, [id, to]);
  return rows.length > 0;
}

export async function setBookingNote(db: Db, id: string, note: string) {
  await db.query("UPDATE bookings SET admin_note = $2 WHERE id = $1", [id, note]);
}
