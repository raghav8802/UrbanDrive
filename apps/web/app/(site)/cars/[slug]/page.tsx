import { carName, number, rupees, todayInIndia, formatDate, formatPhone } from "@urban/core";
import { blockedRanges, getCar, getDb, getSettings } from "@urban/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Availability } from "@/components/availability";
import { Gallery } from "@/components/gallery";
import { availabilityFor } from "@/lib/availability";
import { whatsappLink } from "@/lib/site";

const load = async (slug: string) => {
  const car = await getCar(await getDb(), { slug });
  return car?.status === "live" ? car : notFound();
};

export async function generateMetadata({ params }: PageProps<"/cars/[slug]">): Promise<Metadata> {
  const car = await load((await params).slug);
  return {
    title: `${carName(car)} for self-drive rent`,
    description: `Rent the ${car.color.toLowerCase()} ${carName(car)} from ${rupees(car.price_per_day)} a day. ${car.seats} seats, ${car.fuel.toLowerCase()}, ${car.transmission.toLowerCase()}.`,
    openGraph: { images: car.photos[0] ? [car.photos[0].url] : [] },
  };
}

export default async function CarPage({ params, searchParams }: PageProps<"/cars/[slug]">) {
  const car = await load((await params).slug);
  const sp = await searchParams;
  const db = await getDb();
  const [blockedAll, s] = await Promise.all([blockedRanges(db), getSettings(db)]);
  const blocked = blockedAll.get(car.id) ?? [];
  const today = todayInIndia();
  const a = availabilityFor(blocked, today);
  const name = carName(car);
  const hasInterior = car.interior_color || car.interior_summary || car.interior_features.length > 0;

  const specs: [string, string][] = [
    ["Expected mileage", `${car.mileage_min} to ${car.mileage_max} km per litre`],
    ...(car.tank_litres ? [["Range on a full tank", `about ${number(Math.round((car.tank_litres * car.mileage_min) / 10) * 10)} km`] as [string, string]] : []),
    ["Fuel", car.fuel],
    ["Gearbox", car.transmission],
    ["Seats", String(car.seats)],
    ...(car.boot_litres ? [["Boot space", `${number(car.boot_litres)} litres`] as [string, string]] : []),
    ["Colour", car.color],
    ...(car.year ? [["Model year", String(car.year)] as [string, string]] : []),
    ["Daily km limit", `${number(car.km_per_day)} km`],
    ["Extra kilometres", `${rupees(car.extra_km_rate)} per km`],
    ["Refundable deposit", rupees(car.deposit)],
    ["Shortest rental", `${car.min_days} ${car.min_days === 1 ? "day" : "days"}`],
  ];

  return (
    <div className="wrap page car-page">
      <p className="crumb"><Link href="/cars">All cars</Link></p>
      <div className="car-title">
        <div><h1>{name}</h1><p className="muted">{car.body_type}, {car.color.toLowerCase()}</p></div>
        <div className="car-price">
          <p className="price"><strong>{rupees(car.price_per_day)}</strong> a day{car.needs_review && <span className="muted"> (indicative)</span>}</p>
          <span className={`status ${a.free ? "good" : "wait"}`}>{a.free ? "Free today" : a.next ? `Next free ${formatDate(a.next, { day: "numeric", month: "short" })}` : "Fully booked"}</span>
        </div>
      </div>
      <Gallery photos={car.photos} name={name} />
      <p className="to-dates"><a className="btn primary" href="#book">Check dates and book</a></p>

      <div className="car-info">
        <div>
          {car.description && <p className="lead">{car.description}</p>}
          {car.features.length > 0 && <><h2>Outside</h2><ul className="ticks two">{car.features.map((f) => <li key={f}>{f}</li>)}</ul></>}
          {hasInterior && (
            <>
              <h2>Inside</h2>
              {car.interior_color && <p><strong>{car.interior_color}</strong></p>}
              {car.interior_summary && <p>{car.interior_summary}</p>}
              <ul className="ticks two">{car.interior_features.map((f) => <li key={f}>{f}</li>)}</ul>
            </>
          )}
        </div>
        <div>
          <h2>Details</h2>
          <dl className="specs">{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="hint">Mileage depends on traffic, load and how you drive.</p>
        </div>
      </div>

      <section id="book">
        <h2>Free dates and booking</h2>
        <Availability
          car={{ id: car.id, name, price_per_day: car.price_per_day, km_per_day: car.km_per_day, extra_km_rate: car.extra_km_rate, deposit: car.deposit, min_days: car.min_days, indicative: car.needs_review }}
          blocked={blocked}
          today={today}
          initial={{ start: typeof sp.start === "string" ? sp.start : undefined, end: typeof sp.end === "string" ? sp.end : undefined }}
        />
        {s.phone && <p className="muted">Prefer to talk? Call <a href={`tel:${s.phone}`}>{formatPhone(s.phone)}</a>{s.whatsapp && <> or <a href={whatsappLink(s.whatsapp, `Hello, is the ${name} available?`)}>message us on WhatsApp</a></>}.</p>}
      </section>
    </div>
  );
}
