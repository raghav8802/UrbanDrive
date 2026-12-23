import { carName, formatDate, rupees, type Car } from "@urban/core";
import Link from "next/link";

export type CardAvailability = { free: boolean; next: string | null; today: string };

export function CarCard({ car, availability: a, query = "" }: { car: Car; availability: CardAvailability; query?: string }) {
  const cover = car.photos[0];
  const status = a.free
    ? query ? "Free on your dates" : "Free today"
    : a.next ? `${query ? "Taken on your dates. " : ""}Next free ${formatDate(a.next, { day: "numeric", month: "short" })}` : "Fully booked";
  return (
    <article className="card">
      <div className="card-photo">{cover ? <img src={cover.url} alt={cover.alt || carName(car)} loading="lazy" /> : <span>Photos coming soon</span>}</div>
      <div className="card-body">
        <div className="card-head">
          <h3><Link href={`/cars/${car.slug}${query}`}>{carName(car)}</Link></h3>
          <p className="price"><strong>{rupees(car.price_per_day)}</strong> a day</p>
        </div>
        <p className="muted">{[car.body_type, car.fuel, car.transmission, `${car.seats} seats`].join(", ")}</p>
        <div className="card-foot">
          <span className={`status ${a.free ? "good" : "wait"}`}>{status}</span>
          <span className="muted">{car.mileage_min} to {car.mileage_max} km/l</span>
        </div>
      </div>
    </article>
  );
}
