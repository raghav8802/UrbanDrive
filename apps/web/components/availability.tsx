"use client";

import { MAX_ADVANCE_DAYS, addDays, checkRange, formatDate, formatRange, overlaps, quote, rupees, number, type DateRange } from "@urban/core";
import { useState } from "react";
import { book } from "@/lib/public-actions";
import { ActionForm, Field, FieldError } from "./form";

type Props = {
  car: { id: string; name: string; price_per_day: number; km_per_day: number; extra_km_rate: number; deposit: number; min_days: number; indicative: boolean };
  blocked: DateRange[];
  today: string;
  initial: Partial<DateRange>;
};

const monthOf = (d: string) => d.slice(0, 7);
const shiftMonth = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, mo - 1 + n, 1)).toISOString().slice(0, 7);
};
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Month({ month, dayProps }: { month: string; dayProps: (d: string) => { className: string; disabled: boolean; label: string; onClick: () => void; pressed: boolean } }) {
  const first = `${month}-01`;
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const days: string[] = [];
  for (let d = first; monthOf(d) === month; d = addDays(d, 1)) days.push(d);
  return (
    <div className="month">
      <h4>{formatDate(first, { month: "long", year: "numeric" })}</h4>
      <div className="days">
        {WEEKDAYS.map((w) => <span key={w} className="weekday">{w}</span>)}
        {days.map((d, i) => {
          const p = dayProps(d);
          return (
            <button key={d} type="button" className={`day ${p.className}`} disabled={p.disabled} aria-label={p.label} aria-pressed={p.pressed} onClick={p.onClick} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}>
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Availability({ car, blocked, today, initial }: Props) {
  const last = addDays(today, MAX_ADVANCE_DAYS);
  const taken = (r: DateRange) => blocked.some((b) => overlaps(b, r));
  const startsOk = initial.start && initial.end && !checkRange({ start: initial.start, end: initial.end }, today, car.min_days) && !taken({ start: initial.start, end: initial.end });
  const [start, setStart] = useState(startsOk ? initial.start! : "");
  const [end, setEnd] = useState(startsOk ? initial.end! : "");
  const [month, setMonth] = useState(monthOf(startsOk ? initial.start! : today));
  const [message, setMessage] = useState("");

  function pick(day: string) {
    setMessage("");
    if (!start || end || day < start) {
      setStart(day);
      setEnd("");
      return;
    }
    const range = { start, end: day };
    if (taken(range)) {
      setMessage("The car is taken on a day in between. Pick a shorter range or start again.");
      return;
    }
    const problem = checkRange(range, today, car.min_days);
    if (problem) return setMessage(problem);
    setEnd(day);
  }

  const dayProps = (d: string) => {
    const isTaken = taken({ start: d, end: d });
    const outside = d < today || d > last;
    const selected = d === start || d === end;
    const inside = Boolean(start && end && d > start && d < end);
    return {
      className: [isTaken && !outside && "taken", outside && "outside", selected && "selected", inside && "inside"].filter(Boolean).join(" "),
      disabled: isTaken || outside,
      pressed: selected || inside,
      label: `${formatDate(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${outside ? "not open for booking" : isTaken ? "booked" : selected ? "selected" : "free"}`,
      onClick: () => pick(d),
    };
  };

  const q = start && end ? quote(car, start, end) : null;
  const clear = () => { setStart(""); setEnd(""); setMessage(""); };

  return (
    <div className="booking">
      <div className="calendar">
        <div className="calendar-nav">
          <button type="button" className="btn small" onClick={() => setMonth(shiftMonth(month, -1))} disabled={month <= monthOf(today)}>Earlier</button>
          <p aria-live="polite">{!start ? "Choose your pickup date" : !end ? "Now choose your return date" : formatRange(start, end)}</p>
          <button type="button" className="btn small" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= monthOf(last)}>Later</button>
        </div>
        <div className="months">
          <Month month={month} dayProps={dayProps} />
          <Month month={shiftMonth(month, 1)} dayProps={dayProps} />
        </div>
        <div className="legend">
          <span><i className="swatch" /> Free</span>
          <span><i className="swatch taken" /> Booked</span>
          <span><i className="swatch selected" /> Your dates</span>
          {start && <button type="button" className="link" onClick={clear}>Clear dates</button>}
        </div>
        {message && <p className="notice bad" role="alert">{message}</p>}
      </div>

      <div className="booking-side">
        <dl className="sum">
          <div><dt>{q ? `${rupees(car.price_per_day)} × ${q.days} ${q.days === 1 ? "day" : "days"}` : "Rent per day"}</dt><dd>{rupees(q ? q.total : car.price_per_day)}</dd></div>
          <div><dt>Kilometres included</dt><dd>{number(q ? q.kmIncluded : car.km_per_day)} km{q ? "" : " a day"}</dd></div>
          <div><dt>Extra kilometres</dt><dd>{rupees(car.extra_km_rate)} per km</dd></div>
          <div><dt>Refundable deposit</dt><dd>{rupees(car.deposit)}</dd></div>
          {q && <div className="total"><dt>To pay at pickup</dt><dd>{rupees(q.total + car.deposit)}</dd></div>}
        </dl>
        <p className="hint">
          The pickup day and the return day both count as rental days.
          {car.indicative && " This price is indicative. We confirm the final price when we call you."}
        </p>
        {q ? (
          <ActionForm action={book.bind(null, car.id)} submit="Request this booking" busy="Sending your request…" className="grid-form single" footer={<span className="hint">No payment now. We call or message you to confirm.</span>}>
            <input type="hidden" name="start" value={start} />
            <input type="hidden" name="end" value={end} />
            <div className="trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <Field name="customer_name" label="Full name, as on your licence"><input name="customer_name" autoComplete="name" /></Field>
            <Field name="phone" label="Mobile number"><input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" /></Field>
            <Field name="email" label="Email (optional)"><input name="email" type="email" autoComplete="email" /></Field>
            <Field name="pickup_time" label="Pickup time"><input name="pickup_time" type="time" defaultValue="10:00" /></Field>
            <Field name="message" label="Anything we should know? (optional)"><textarea name="message" rows={2} maxLength={500} /></Field>
            <div>
              <label className="check"><input type="checkbox" name="agree" /><span>I hold a valid driving licence and accept the <a href="/terms" target="_blank">rental terms</a>.</span></label>
              <FieldError name="agree" />
            </div>
          </ActionForm>
        ) : (
          <p className="prompt">Pick your dates in the calendar to see the total and book.</p>
        )}
      </div>
    </div>
  );
}
