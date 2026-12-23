import { formatDate, formatPhone, formatRange, rupees, type Booking } from "@urban/core";
import { changeStatus, saveNote } from "@/lib/admin-actions";
import { whatsappLink } from "@/lib/site";
import { ActionButton } from "./admin-client";

const LABEL = { pending: ["wait", "Waiting for you"], confirmed: ["good", "Confirmed"], completed: ["off", "Completed"], cancelled: ["off", "Cancelled"] } as const;

export function BookingRow({ b, origin }: { b: Booking; origin: string }) {
  const [tone, label] = LABEL[b.status];
  const message = `Hello ${b.customer_name}, this is Urban Drive Car Rental about your booking ${b.ref}: ${b.car_name}, ${formatRange(b.start, b.end)}, pickup at ${b.pickup_time}. Details: ${origin}/booking/${b.token}`;
  return (
    <article className="row">
      <div className="row-head"><h3>{b.car_name}</h3><span><span className="muted">{b.ref}</span> <span className={`status ${tone}`}>{label}</span></span></div>
      <div className="row-grid">
        <div><strong>{formatRange(b.start, b.end)}</strong><br />{b.days} {b.days === 1 ? "day" : "days"}, pickup at {b.pickup_time}</div>
        <div><strong>{b.customer_name}</strong><br /><a href={`tel:${b.phone}`}>{formatPhone(b.phone)}</a>{b.email && <><br /><a href={`mailto:${b.email}`}>{b.email}</a></>}</div>
        <div><strong>{rupees(b.total)}</strong> rent<br />{rupees(b.deposit)} deposit</div>
        <div className="muted">Requested {formatDate(b.created_at)}{b.message && <><br />“{b.message}”</>}</div>
      </div>
      <form action={saveNote.bind(null, b.id)} className="note-form">
        <input key={b.admin_note} name="note" defaultValue={b.admin_note} aria-label="Private note" placeholder="Private note, such as advance paid" maxLength={500} />
        <button className="btn small">Save note</button>
      </form>
      <div className="actions">
        {b.status === "pending" && <ActionButton className="btn small primary" action={changeStatus.bind(null, b.id, "confirmed")}>Confirm booking</ActionButton>}
        {b.status === "confirmed" && <ActionButton className="btn small primary" confirm="Mark this rental as completed? Any days left on it become free to book." action={changeStatus.bind(null, b.id, "completed")}>Car returned</ActionButton>}
        <a className="btn small" href={whatsappLink(b.phone, message)} target="_blank" rel="noreferrer">WhatsApp customer</a>
        {(b.status === "pending" || b.status === "confirmed") && (
          <ActionButton className="btn small danger" confirm={`Cancel booking ${b.ref}? Its dates become free and it cannot be reopened.`} action={changeStatus.bind(null, b.id, "cancelled")}>{b.status === "pending" ? "Decline" : "Cancel booking"}</ActionButton>
        )}
      </div>
    </article>
  );
}
