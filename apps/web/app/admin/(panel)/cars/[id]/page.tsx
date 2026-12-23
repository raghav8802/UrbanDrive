import { carName } from "@urban/core";
import { getCar, getDb } from "@urban/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, PhotoManager } from "@/components/admin-client";
import { CarForm } from "@/components/car-form";
import { removeCar } from "@/lib/admin-actions";
import { requireAdmin } from "@/lib/auth";

export default async function EditCar({ params, searchParams }: PageProps<"/admin/cars/[id]">) {
  await requireAdmin();
  const car = await getCar(await getDb(), { id: (await params).id });
  if (!car) notFound();
  const sp = await searchParams;
  return (
    <>
      <div className="row-head">
        <h1>{carName(car)}</h1>
        <div className="actions" style={{ margin: 0 }}>
          <Link className="btn small" href={`/admin/calendar?car=${car.id}`}>Hold dates</Link>
          {car.status === "live" && <a className="btn small" href={`/cars/${car.slug}`} target="_blank">View on website</a>}
        </div>
      </div>
      {sp.new && <p className="notice good">Car saved. Now add its photos.{car.status === "hidden" && " It stays hidden until you set it to Live below."}</p>}
      {sp.blocked && <p className="notice bad">This car has bookings on record, so it cannot be deleted. Set it to Hidden instead.</p>}
      {car.needs_review && <p className="notice wait">The price, deposit, km limit, fuel, gearbox and mileage below are estimates. Correct them and save to clear this message.</p>}
      <section className="panel" id="photos"><h2>Photos</h2><PhotoManager carId={car.id} photos={car.photos} /></section>
      <section className="panel"><h2>Details</h2><CarForm car={car} /></section>
      <section className="panel">
        <h2>Delete this car</h2>
        <p>To take it off the website for a while, set it to Hidden instead.</p>
        <div className="actions"><ActionButton className="btn small danger" confirm={`Delete ${carName(car)} with its photos and holds? This cannot be undone.`} action={removeCar.bind(null, car.id)}>Delete car</ActionButton></div>
      </section>
    </>
  );
}
