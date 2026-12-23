"use server";

import { carSchema, fieldErrors, holdSchema, settingsSchema, type BookingStatus, type PhotoKind } from "@urban/core";
import * as db from "@urban/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "./auth";
import type { FormState } from "./form-state";
import { clientIp } from "./request";

const refresh = () => revalidatePath("/", "layout");
const invalid = { error: "Check the highlighted details." };

export async function login(_prev: FormState, data: FormData): Promise<FormState> {
  const d = await db.getDb();
  if (!(await db.allowAttempt(d, `login:${await clientIp()}`, 10, 15))) return { error: "Too many tries. Wait 15 minutes, then try again." };
  if (!checkPassword(String(data.get("password") ?? ""))) return { errors: { password: "That password is not right." } };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function saveCar(id: string | null, _prev: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = carSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { ...invalid, errors: fieldErrors(parsed.error) };
  const d = await db.getDb();
  if (id) {
    await db.updateCar(d, id, parsed.data);
    refresh();
    return { ok: "Saved. The website now shows these details." };
  }
  const created = await d.tx((q) => db.insertCar(q, parsed.data));
  refresh();
  redirect(`/admin/cars/${created}?new=1#photos`);
}

export async function removeCar(id: string) {
  await requireAdmin();
  const done = await db.deleteCar(await db.getDb(), id);
  refresh();
  redirect(done ? "/admin/cars" : `/admin/cars/${id}?blocked=1`);
}

export async function removePhoto(id: string) {
  await requireAdmin();
  await db.deletePhoto(await db.getDb(), id);
  refresh();
}
export async function coverPhoto(id: string) {
  await requireAdmin();
  await db.makeCover(await db.getDb(), id);
  refresh();
}
export async function changePhotoKind(id: string, kind: PhotoKind) {
  await requireAdmin();
  await db.setPhotoKind(await db.getDb(), id, kind === "interior" ? "interior" : "exterior");
  refresh();
}

export async function addHold(_prev: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = holdSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { ...invalid, errors: fieldErrors(parsed.error) };
  const result = await db.createHold(await db.getDb(), parsed.data);
  if (!result.ok) return { error: result.error };
  refresh();
  return { ok: "The car is on hold. Customers now see these dates as booked." };
}
export async function removeHold(id: string) {
  await requireAdmin();
  await db.deleteHold(await db.getDb(), id);
  refresh();
}

export async function changeStatus(id: string, status: BookingStatus) {
  await requireAdmin();
  await db.setBookingStatus(await db.getDb(), id, status);
  refresh();
}
export async function saveNote(id: string, data: FormData) {
  await requireAdmin();
  await db.setBookingNote(await db.getDb(), id, String(data.get("note") ?? "").trim().slice(0, 500));
  refresh();
}

export async function saveSettings(_prev: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { ...invalid, errors: fieldErrors(parsed.error) };
  await db.saveSettings(await db.getDb(), parsed.data);
  refresh();
  return { ok: "Settings saved." };
}
