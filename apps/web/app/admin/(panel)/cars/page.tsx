import { carName, rupees } from "@urban/core";
import { getDb, listCars } from "@urban/db";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function AdminCars() {
  await requireAdmin();
  const cars = await listCars(await getDb(), { includeHidden: true });
  return (
    <>
      <div className="row-head"><h1>Cars</h1><Link className="btn primary" href="/admin/cars/new">Add a car</Link></div>
      <div className="rows">
        {cars.map((c) => (
          <article key={c.id} className="row car-row">
            {c.photos[0] ? <img src={c.photos[0].url} alt="" /> : <span className="no-photo" />}
            <div>
              <h3>{carName(c)}</h3>
              <p className="muted">{[c.color, c.registration, `${rupees(c.price_per_day)} a day`].filter(Boolean).join(", ")}</p>
              <p><span className={`status ${c.status === "live" ? "good" : "off"}`}>{c.status === "live" ? "Live" : "Hidden"}</span> {c.needs_review && <span className="status wait">Check details</span>}</p>
            </div>
            <div className="actions">
              <Link className="btn small" href={`/admin/calendar?car=${c.id}`}>Hold dates</Link>
              <Link className="btn small" href={`/admin/cars/${c.id}`}>Edit</Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
