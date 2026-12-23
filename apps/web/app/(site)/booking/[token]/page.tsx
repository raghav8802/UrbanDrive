import { formatPhone, formatRange, number, rupees, type BookingStatus } from "@urban/core";
import { bookingByToken, getDb, getSettings } from "@urban/db";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Your booking", robots: { index: false }, referrer: "no-referrer" };

const TEXT: Record<BookingStatus, [string, string]> = {
  pending: ["Request received", "These dates are being kept for you. We will call or message you to confirm."],
  confirmed: ["Booking confirmed", "Your car is ready for these dates. See you at pickup."],
  completed: ["Rental completed", "Thank you for driving with us."],
  cancelled: ["Booking cancelled", "These dates have been released. Call us if you did not expect this."],
};

export default async function BookingPage({ params }: PageProps<"/booking/[token]">) {
  const db = await getDb();
  const [b, s] = await Promise.all([bookingByToken(db, (await params).token), getSettings(db)]);
  if (!b) notFound();
  const [title, text] = TEXT[b.status];
  const open = b.status === "pending" || b.status === "confirmed";
  return (
    <div className="wrap narrow page">
      <p className="plate big">{b.ref}</p>
      <h1>{title}</h1>
      <p className="lead">{text}</p>
      <dl className="specs">
        <div><dt>Car</dt><dd>{b.car_name}</dd></div>
        <div><dt>Dates</dt><dd>{formatRange(b.start, b.end)} ({b.days} {b.days === 1 ? "day" : "days"})</dd></div>
        <div><dt>Pickup time</dt><dd>{b.pickup_time}</dd></div>
        <div><dt>Name</dt><dd>{b.customer_name}</dd></div>
        <div><dt>Rent</dt><dd>{rupees(b.total)}</dd></div>
        <div><dt>Refundable deposit</dt><dd>{rupees(b.deposit)}</dd></div>
        <div><dt>Kilometres included</dt><dd>{number(b.km_included)} km, then {rupees(b.extra_km_rate)} per km</dd></div>
      </dl>
      {open && (
        <>
          <div className="actions">
            {s.whatsapp && <a className="btn primary" href={whatsappLink(s.whatsapp, `Hello, this is ${b.customer_name}. My booking is ${b.ref}: ${b.car_name}, ${formatRange(b.start, b.end)}.`)}>Send to us on WhatsApp</a>}
            {s.phone && <a className="btn" href={`tel:${s.phone}`}>Call {formatPhone(s.phone)}</a>}
          </div>
          <h2>At pickup</h2>
          <p>{s.address}</p>
          <ul className="ticks"><li>Your original driving licence</li><li>A government photo ID</li><li>{rupees(b.total + b.deposit)} for the rent and refundable deposit</li></ul>
          <p className="hint">Save this page, or open it again from “My booking” with your booking number and mobile number.</p>
        </>
      )}
    </div>
  );
}
