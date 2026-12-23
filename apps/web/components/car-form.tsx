import { BODY_TYPES, FUELS, TRANSMISSIONS, type Car } from "@urban/core";
import { saveCar } from "@/lib/admin-actions";
import { ActionForm, Field } from "./form";

export function CarForm({ car }: { car?: Car }) {
  const v = (k: keyof Car, fallback = "") => String(car?.[k] ?? fallback);
  const text = (name: keyof Car, label: string, hint?: string, fallback = "") => <Field name={name} label={label} hint={hint}><input name={name} defaultValue={v(name, fallback)} /></Field>;
  const num = (name: keyof Car, label: string, hint?: string, fallback = "") => <Field name={name} label={label} hint={hint}><input name={name} inputMode="decimal" defaultValue={v(name, fallback)} /></Field>;
  const choose = (name: keyof Car, label: string, options: readonly string[]) => (
    <Field name={name} label={label}><select name={name} defaultValue={v(name, options[0])}>{options.map((o) => <option key={o}>{o}</option>)}</select></Field>
  );
  const area = (name: "features" | "interior_features", label: string) => (
    <Field name={name} label={label} hint="One per line" wide><textarea name={name} rows={6} defaultValue={car?.[name].join("\n")} /></Field>
  );
  return (
    <ActionForm action={saveCar.bind(null, car?.id ?? null)} submit={car ? "Save car" : "Save and add photos"} className="grid-form">
      <Field name="status" label="On the website" hint="Customers see and book only live cars">
        <select name="status" defaultValue={v("status", "hidden")}><option value="live">Live</option><option value="hidden">Hidden</option></select>
      </Field>
      {text("brand", "Brand", "For example, Toyota")}
      {text("model", "Model", "For example, Fortuner")}
      {num("year", "Model year (optional)")}
      {choose("body_type", "Type", BODY_TYPES)}
      {text("color", "Colour")}
      {text("registration", "Registration number", "Only shown here, not on the website")}

      <h2>Price and limits</h2>
      {num("price_per_day", "Price per day (₹)")}
      {num("deposit", "Refundable deposit (₹)")}
      {num("km_per_day", "Km included per day")}
      {num("extra_km_rate", "Extra km rate (₹ per km)")}
      {num("min_days", "Shortest rental (days)", undefined, "1")}

      <h2>Mileage and specifications</h2>
      {num("mileage_min", "Mileage from (km per litre)")}
      {num("mileage_max", "Mileage to (km per litre)")}
      {num("tank_litres", "Fuel tank (litres, optional)")}
      {choose("fuel", "Fuel", FUELS)}
      {choose("transmission", "Gearbox", TRANSMISSIONS)}
      {num("seats", "Seats", undefined, "5")}
      {num("boot_litres", "Boot space (litres, optional)")}

      <h2>Description</h2>
      <Field name="description" label="About this car" wide><textarea name="description" rows={3} defaultValue={v("description")} /></Field>
      {area("features", "Outside features")}

      <h2>Interior</h2>
      <Field name="interior_color" label="Seat colour and material" hint="For example, tan leather" wide><input name="interior_color" defaultValue={v("interior_color")} /></Field>
      <Field name="interior_summary" label="About the interior" wide><textarea name="interior_summary" rows={3} defaultValue={v("interior_summary")} /></Field>
      {area("interior_features", "Inside features")}
    </ActionForm>
  );
}
