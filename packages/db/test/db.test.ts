import assert from "node:assert/strict";
import test from "node:test";
import { addDays, type BookingInput } from "@urban/core";
import * as d from "../src/index.ts";

const T = "2027-01-01";
const input = (start: string, end: string, phone = "+919876543210"): BookingInput => ({
  start, end, phone, pickup_time: "10:00", customer_name: "Test Customer", email: "", message: "", agree: "on",
});
// TEST_DATABASE_URL runs the same tests on a real, empty Postgres.
const fresh = () => d.connect(process.env.TEST_DATABASE_URL || "memory://");
const db = await fresh();
const [jaguar, fortuner] = await d.listCars(db);

test("starts with the real fleet; the unidentified car is hidden", async () => {
  assert.deepEqual([jaguar!.slug, fortuner!.slug], ["jaguar-xjl-white", "toyota-fortuner-white"]);
  assert.equal((await d.listCars(db, { includeHidden: true })).length, 3);
  assert.ok(jaguar!.photos.some((p) => p.kind === "interior"));
  assert.deepEqual(jaguar!.features[0], "Panoramic glass roof");
});

test("booking blocks its dates and only its dates", async () => {
  const a = await d.createBooking(db, jaguar!.id, input("2027-01-10", "2027-01-12"), T);
  assert.ok(a.ok);
  const b = await d.bookingByToken(db, a.value.token);
  assert.equal(b!.total, jaguar!.price_per_day * 3);
  assert.equal(b!.start, "2027-01-10");
  assert.equal((await d.createBooking(db, jaguar!.id, input("2027-01-12", "2027-01-13"), T)).ok, false);
  assert.equal((await d.createBooking(db, jaguar!.id, input("2027-01-13", "2027-01-13"), T)).ok, true);
  assert.equal((await d.createBooking(db, fortuner!.id, input("2027-01-10", "2027-01-12"), T)).ok, true);
});

test("simultaneous requests for the same dates: exactly one wins", async () => {
  const tries = await Promise.all(
    Array.from({ length: 6 }, (_, i) => d.createBooking(db, jaguar!.id, input("2027-02-01", "2027-02-03", `+91987654320${i}`), T)),
  );
  assert.equal(tries.filter((r) => r.ok).length, 1);
});

test("holds block bookings, refuse to cover a booking, and free the dates when removed", async () => {
  const hold = (start: string, end: string) => d.createHold(db, { car_id: fortuner!.id, start, end, reason: "Service or repair", note: "" });
  assert.equal((await hold("2027-01-12", "2027-01-20")).ok, false);
  assert.equal((await hold("2027-03-01", "2027-03-05")).ok, true);
  const phone = "+919876500000";
  assert.equal((await d.createBooking(db, fortuner!.id, input("2027-03-05", "2027-03-06", phone), T)).ok, false);
  const [h] = await d.listHolds(db, "2027-03-01");
  await d.deleteHold(db, h!.id);
  assert.equal((await d.createBooking(db, fortuner!.id, input("2027-03-05", "2027-03-06", phone), T)).ok, true);
});

test("cancelling frees the dates and cannot be undone", async () => {
  const a = await d.createBooking(db, jaguar!.id, input("2027-04-01", "2027-04-02", "+919876511111"), T);
  assert.ok(a.ok);
  const { id } = (await d.bookingByToken(db, a.value.token))!;
  assert.equal(await d.setBookingStatus(db, id, "confirmed"), true);
  assert.equal(await d.setBookingStatus(db, id, "cancelled"), true);
  assert.equal(await d.setBookingStatus(db, id, "confirmed"), false);
  assert.equal((await d.createBooking(db, jaguar!.id, input("2027-04-01", "2027-04-02", "+919876511112"), T)).ok, true);
});

test("hidden cars and past dates cannot be booked", async () => {
  const hidden = (await d.listCars(db, { includeHidden: true })).find((c) => c.status === "hidden")!;
  assert.equal((await d.createBooking(db, hidden.id, input("2027-05-01", "2027-05-01"), T)).ok, false);
  assert.equal((await d.createBooking(db, jaguar!.id, input(addDays(T, -1), T), T)).ok, false);
});

test("uploaded photos come back byte for byte; cars with bookings are not deleted", async () => {
  const data = Buffer.from([0, 1, 2, 254, 255]);
  const p = await d.addPhoto(db, { carId: fortuner!.id, kind: "interior", alt: "", mime: "image/jpeg", data });
  assert.deepEqual(Buffer.from((await d.getPhotoData(db, p.id))!.data), data);
  await d.makeCover(db, p.id);
  assert.equal((await d.getCar(db, { id: fortuner!.id }))!.photos[0]!.id, p.id);
  assert.equal(await d.deleteCar(db, fortuner!.id), false);
});

test("saving a car clears its review flag", async () => {
  const { id, slug, needs_review, photos, ...car } = jaguar! as typeof jaguar & object;
  assert.equal(needs_review, true);
  await d.updateCar(db, id, { ...car, price_per_day: 12345 });
  const saved = (await d.getCar(db, { slug }))!;
  assert.equal(saved.needs_review, false);
  assert.equal(saved.price_per_day, 12345);
});

test("attempts are limited", async () => {
  const got = [];
  for (let i = 0; i < 4; i++) got.push(await d.allowAttempt(db, "k", 3, 15));
  assert.deepEqual(got, [true, true, true, false]);
});
