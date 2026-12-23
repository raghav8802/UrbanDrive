import type { BookingStatus } from "@urban/core";
import { getDb, listBookings } from "@urban/db";
import Link from "next/link";
import { BookingRow } from "@/components/booking-row";
import { requireAdmin } from "@/lib/auth";
import { origin } from "@/lib/request";

const TABS: [BookingStatus | "", string][] = [["", "All"], ["pending", "Waiting"], ["confirmed", "Confirmed"], ["completed", "Completed"], ["cancelled", "Cancelled"]];

export default async function Bookings({ searchParams }: PageProps<"/admin/bookings">) {
  await requireAdmin();
  const asked = (await searchParams).status;
  const status = TABS.find(([s]) => s && s === asked)?.[0] || undefined;
  const [list, site] = await Promise.all([listBookings(await getDb(), status), origin()]);
  return (
    <>
      <h1>Bookings</h1>
      <div className="tabs">
        {TABS.map(([s, label]) => <Link key={s} className="btn small" aria-current={(status ?? "") === s ? "page" : undefined} href={s ? `/admin/bookings?status=${s}` : "/admin/bookings"}>{label}</Link>)}
      </div>
      {list.length ? <div className="rows">{list.map((b) => <BookingRow key={b.id} b={b} origin={site} />)}</div> : <p className="prompt">No bookings here yet.</p>}
    </>
  );
}
