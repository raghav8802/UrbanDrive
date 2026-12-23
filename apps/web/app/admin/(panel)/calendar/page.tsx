import { HOLD_REASONS, addDays, carName, formatDate, formatRange, isDate, todayInIndia } from "@urban/core";
import { activeBookings, getDb, listCars, listHolds } from "@urban/db";
import Link from "next/link";
import { ActionButton } from "@/components/admin-client";
import { ActionForm, Field } from "@/components/form";
import { addHold, removeHold } from "@/lib/admin-actions";
import { requireAdmin } from "@/lib/auth";

const SPAN = 30;

export default async function Calendar({ searchParams }: PageProps<"/admin/calendar">) {
  await requireAdmin();
  const sp = await searchParams;
  const today = todayInIndia();
  const from = isDate(sp.from) ? sp.from : today;
  const db = await getDb();
  const [cars, bookings, holds, upcoming] = await Promise.all([listCars(db, { includeHidden: true }), activeBookings(db, from), listHolds(db, from), listHolds(db, today)]);
  const days = Array.from({ length: SPAN }, (_, i) => addDays(from, i));
  const selected = typeof sp.car === "string" ? sp.car : cars[0]?.id;
  const nameOf = (id: string) => { const c = cars.find((x) => x.id === id); return c ? `${carName(c)} (${c.color.toLowerCase()})` : "Deleted car"; };
  const go = (d: string) => `/admin/calendar?from=${d}${typeof sp.car === "string" ? `&car=${encodeURIComponent(sp.car)}` : ""}`;

  const cell = (carId: string, day: string) => {
    const b = bookings.find((x) => x.car_id === carId && x.start <= day && day <= x.end);
    if (b) return { cls: b.status, title: `${b.ref}, ${b.customer_name}, ${formatRange(b.start, b.end)}` };
    const h = holds.find((x) => x.car_id === carId && x.start <= day && day <= x.end);
    if (h) return { cls: "hold", title: `On hold: ${h.reason}${h.note ? `, ${h.note}` : ""}, ${formatRange(h.start, h.end)}` };
    return { cls: [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay()) ? "weekend" : "", title: "" };
  };

  return (
    <>
      <div className="row-head">
        <h1>Calendar and holds</h1>
        <div className="actions" style={{ margin: 0 }}>
          <Link className="btn small" href={go(addDays(from, -SPAN))}>Earlier</Link>
          <Link className="btn small" href={go(today)}>Today</Link>
          <Link className="btn small" href={go(addDays(from, SPAN))}>Later</Link>
        </div>
      </div>
      <div className="timeline" tabIndex={0} role="region" aria-label={`Fleet calendar, ${formatRange(from, days[SPAN - 1]!)}`}>
        <table>
          <thead><tr><th scope="col">{formatDate(from, { month: "short", year: "numeric" })}</th>
            {days.map((d) => <th key={d} scope="col">{d.endsWith("-01") || d === from ? formatDate(d, { month: "short" }) : formatDate(d, { weekday: "short" })}<br />{Number(d.slice(8))}</th>)}
          </tr></thead>
          <tbody>{cars.map((c) => (
            <tr key={c.id}><th scope="row">{carName(c)}<br /><span className="muted">{c.color}</span></th>
              {days.map((d) => { const x = cell(c.id, d); return <td key={d} className={x.cls} title={x.title || undefined} aria-label={x.title || undefined} />; })}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="key">
        <span><i className="swatch confirmed" /> Confirmed</span><span><i className="swatch pending" /> Waiting for you</span><span><i className="swatch hold" /> On hold</span>
      </div>

      <section className="panel">
        <h2>Put a car on hold</h2>
        <p>Customers cannot book the car on these days. They see the days as booked, without the reason.</p>
        <ActionForm action={addHold} submit="Hold these dates" className="grid-form">
          <Field name="car_id" label="Car"><select key={selected} name="car_id" defaultValue={selected}>{cars.map((c) => <option key={c.id} value={c.id}>{nameOf(c.id)}</option>)}</select></Field>
          <Field name="start" label="First day"><input type="date" name="start" defaultValue={today} /></Field>
          <Field name="end" label="Last day"><input type="date" name="end" defaultValue={today} /></Field>
          <Field name="reason" label="Reason"><select name="reason">{HOLD_REASONS.map((r) => <option key={r}>{r}</option>)}</select></Field>
          <Field name="note" label="Private note (optional)" wide><input name="note" maxLength={200} /></Field>
        </ActionForm>
      </section>

      <h2>Current and upcoming holds</h2>
      {upcoming.length ? (
        <div className="rows">{upcoming.map((h) => (
          <article key={h.id} className="row row-head">
            <div><strong>{nameOf(h.car_id)}</strong><br />{formatRange(h.start, h.end)}, {h.reason.toLowerCase()}{h.note && `: ${h.note}`}</div>
            <ActionButton confirm="Remove this hold? The dates become free to book." action={removeHold.bind(null, h.id)}>Remove hold</ActionButton>
          </article>
        ))}</div>
      ) : <p className="muted">No cars are on hold.</p>}
    </>
  );
}
