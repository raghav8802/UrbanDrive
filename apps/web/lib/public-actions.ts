"use server";

import { bookingSchema, fieldErrors, normalizePhone } from "@urban/core";
import { allowAttempt, createBooking, findBooking, getDb } from "@urban/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "./form-state";
import { clientIp } from "./request";

export async function book(carId: string, _prev: FormState, data: FormData): Promise<FormState> {
  if (data.get("website")) return { error: "We could not send this request. Please call us." }; // filled in only by bots
  const parsed = bookingSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Check the highlighted details.", errors: fieldErrors(parsed.error) };

  const db = await getDb();
  if (!(await allowAttempt(db, `book:${await clientIp()}`, 10, 60))) return { error: "Too many requests from this connection. Try again in an hour, or call us." };
  const result = await createBooking(db, carId, parsed.data);
  if (!result.ok) {
    revalidatePath("/cars/[slug]", "page"); // refresh the calendar so the newly taken dates show
    return { error: result.error };
  }
  redirect(`/booking/${result.value.token}`);
}

export async function track(_prev: FormState, data: FormData): Promise<FormState> {
  const ref = String(data.get("ref") ?? "").toUpperCase().replace(/\s/g, "");
  const phone = normalizePhone(String(data.get("phone") ?? ""));
  if (!ref) return { errors: { ref: "Enter your booking number." } };
  if (!phone) return { errors: { phone: "Enter the 10-digit mobile number you booked with." } };
  const db = await getDb();
  if (!(await allowAttempt(db, `track:${await clientIp()}`, 20, 15))) return { error: "Too many tries. Wait 15 minutes, or call us." };
  const booking = await findBooking(db, ref, phone);
  if (!booking) return { error: "No booking matches that number and mobile. Check both and try again." };
  redirect(`/booking/${booking.token}`);
}
