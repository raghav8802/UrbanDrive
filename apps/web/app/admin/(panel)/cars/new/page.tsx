import { CarForm } from "@/components/car-form";
import { requireAdmin } from "@/lib/auth";

export default async function NewCar() {
  await requireAdmin();
  return <><h1>Add a car</h1><div className="panel"><CarForm /></div></>;
}
