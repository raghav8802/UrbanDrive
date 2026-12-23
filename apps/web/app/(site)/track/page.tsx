import type { Metadata } from "next";
import { ActionForm, Field } from "@/components/form";
import { track } from "@/lib/public-actions";

export const metadata: Metadata = { title: "My booking" };

export default function Track() {
  return (
    <div className="wrap narrow page">
      <h1>My booking</h1>
      <p>Enter your booking number and the mobile number you booked with.</p>
      <ActionForm action={track} submit="Show my booking" busy="Looking…" className="grid-form single">
        <Field name="ref" label="Booking number"><input name="ref" placeholder="UD123456" autoCapitalize="characters" autoComplete="off" /></Field>
        <Field name="phone" label="Mobile number"><input name="phone" type="tel" autoComplete="tel-national" /></Field>
      </ActionForm>
    </div>
  );
}
