"use client";

import { MAX_ADVANCE_DAYS, addDays } from "@urban/core";
import { useState, type ReactNode } from "react";

/** Plain GET form, so a search can be shared or bookmarked. */
export function DateSearch({ today, start = "", end = "", className = "", children, submit = "Show free cars" }: {
  today: string; start?: string; end?: string; className?: string; children?: ReactNode; submit?: string;
}) {
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(end);
  const last = addDays(today, MAX_ADVANCE_DAYS);
  return (
    <form action="/cars" className={`search ${className}`}>
      <label className="field"><span className="label">Pickup date</span>
        <input type="date" name="start" value={from} min={today} max={last} onChange={(e) => { setFrom(e.target.value); if (to && e.target.value > to) setTo(e.target.value); }} />
      </label>
      <label className="field"><span className="label">Return date</span>
        <input type="date" name="end" value={to} min={from || today} max={last} onChange={(e) => setTo(e.target.value)} />
      </label>
      {children}
      <button className="btn primary">{submit}</button>
    </form>
  );
}
