import { checkRange, formatRange, todayInIndia, type DateRange } from "@urban/core";
import { blockedRanges, getDb, listCars } from "@urban/db";
import type { Metadata } from "next";
import { CarCard } from "@/components/car-card";
import { DateSearch } from "@/components/date-search";
import { availabilityFor } from "@/lib/availability";

export const metadata: Metadata = { title: "Cars for self-drive rent" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Cars({ searchParams }: PageProps<"/cars">) {
  const sp = await searchParams;
  const f = { start: one(sp.start), end: one(sp.end), type: one(sp.type), fuel: one(sp.fuel), gear: one(sp.gear), seats: one(sp.seats), sort: one(sp.sort) };
  const db = await getDb();
  const [all, blocked] = await Promise.all([listCars(db), blockedRanges(db)]);
  const today = todayInIndia();

  const problem = f.start || f.end ? checkRange({ start: f.start, end: f.end }, today) : null;
  const range: DateRange | null = f.start && f.end && !problem ? { start: f.start, end: f.end } : null;
  const options = (key: "body_type" | "fuel" | "transmission") => [...new Set(all.map((c) => c[key]))].sort();

  const rows = all
    .filter((c) => (!f.type || c.body_type === f.type) && (!f.fuel || c.fuel === f.fuel) && (!f.gear || c.transmission === f.gear) && (!f.seats || c.seats >= Number(f.seats)))
    .map((car) => ({ car, a: availabilityFor(blocked.get(car.id), today, range) }));
  if (f.sort === "low") rows.sort((x, y) => x.car.price_per_day - y.car.price_per_day);
  if (f.sort === "high") rows.sort((x, y) => y.car.price_per_day - x.car.price_per_day);
  if (range) rows.sort((x, y) => Number(y.a.free) - Number(x.a.free));
  const free = rows.filter((r) => r.a.free).length;
  const query = range ? `?start=${range.start}&end=${range.end}` : "";

  const pick = (name: string, label: string, any: string, values: [string, string][], value: string) => (
    <label className="field"><span className="label">{label}</span>
      <select name={name} defaultValue={value}><option value="">{any}</option>{values.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </label>
  );
  const same = (list: string[]) => list.map((v) => [v, v] as [string, string]);

  return (
    <div className="wrap page">
      <h1>Choose your car</h1>
      <DateSearch key={JSON.stringify(f)} today={today} start={f.start} end={f.end} className="filters" submit="Update list">
        {pick("type", "Type", "Any type", same(options("body_type")), f.type)}
        {pick("fuel", "Fuel", "Any fuel", same(options("fuel")), f.fuel)}
        {pick("gear", "Gearbox", "Any gearbox", same(options("transmission")), f.gear)}
        {pick("seats", "Seats", "Any size", [["5", "5 or more"], ["7", "7 or more"]], f.seats)}
        {pick("sort", "Sort by", "Our order", [["low", "Lowest price"], ["high", "Highest price"]], f.sort)}
      </DateSearch>
      {problem && <p className="notice bad" role="alert">{problem}</p>}
      <p className="muted count">{range ? `${free} of ${rows.length} free for ${formatRange(range.start, range.end)}` : `${rows.length} ${rows.length === 1 ? "car" : "cars"}`}</p>
      {rows.length ? (
        <div className="cards">{rows.map(({ car, a }) => <CarCard key={car.id} car={car} availability={a} query={query} />)}</div>
      ) : (
        <p className="prompt">No car matches these filters. <a href="/cars">Clear the filters</a> to see every car.</p>
      )}
    </div>
  );
}
