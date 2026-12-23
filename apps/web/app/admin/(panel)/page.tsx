import { carName, todayInIndia } from "@urban/core";
import { activeBookings, getDb, listCars } from "@urban/db";
import Link from "next/link";
import { BookingRow } from "@/components/booking-row";
import { requireAdmin } from "@/lib/auth";
import { origin } from "@/lib/request";

export default async function Overview() {
  await requireAdmin();
  const db = await getDb();
  const today = todayInIndia();
  // From the earliest date, so a request nobody answered in time still shows up.
  const [active, cars, site] = await Promise.all([activeBookings(db, "2000-01-01"), listCars(db, { includeHidden: true }), origin()]);
  const pending = active.filter((b) => b.status === "pending");
  const confirmed = active.filter((b) => b.status === "confirmed");
  const pickups = confirmed.filter((b) => b.start === today);
  const returns = confirmed.filter((b) => b.end <= today);
  const review = cars.filter((c) => c.needs_review);

  const group = (title: string, list: typeof active, empty: string) => (
    <section><h2>{title}</h2>{list.length ? <div className="rows">{list.map((b) => <BookingRow key={b.id} b={b} origin={site} />)}</div> : <p className="muted">{empty}</p>}</section>
  );
  return (
    <>
      <h1>Overview</h1>
      {review.length > 0 && (
        <div className="notice wait">
          <strong>Check these cars before customers rely on them.</strong> Their price, deposit, km limit and mileage are estimates. Open each one, correct it and save:{" "}
          {review.map((c, i) => <span key={c.id}>{i > 0 && ", "}<Link href={`/admin/cars/${c.id}`}>{carName(c)} ({c.color.toLowerCase()})</Link></span>)}.
        </div>
      )}
      <div className="counts">
        <Link href="/admin/bookings?status=pending"><strong>{pending.length}</strong>waiting for you</Link>
        <Link href="/admin/bookings?status=confirmed"><strong>{pickups.length}</strong>pickups today</Link>
        <Link href="/admin/bookings?status=confirmed"><strong>{returns.length}</strong>returns due</Link>
        <Link href="/admin/cars"><strong>{cars.filter((c) => c.status === "live").length}</strong>cars live</Link>
      </div>
      {group("Waiting for you", pending, "No new requests.")}
      {group("Pickups today", pickups, "No pickups today.")}
      {group("Returns due", returns, "No cars are due back.")}
    </>
  );
}
