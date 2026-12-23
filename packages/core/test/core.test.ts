import assert from "node:assert/strict";
import test from "node:test";
import { addDays, checkRange, countDays, isDate, nextFreeDay, normalizePhone, overlaps, quote, todayInIndia, carSchema, settingsSchema } from "../src/index.ts";

test("rental days count both the pickup and return day", () => {
  assert.equal(countDays("2027-01-10", "2027-01-10"), 1);
  assert.equal(countDays("2027-01-30", "2027-02-02"), 4);
  assert.deepEqual(quote({ price_per_day: 7000, km_per_day: 250 }, "2027-01-10", "2027-01-12"), { days: 3, total: 21000, kmIncluded: 750 });
});

test("impossible dates are rejected", () => {
  assert.equal(isDate("2027-02-30"), false);
  assert.equal(isDate("2028-02-29"), true);
  assert.equal(isDate("10-01-2027"), false);
});

test("ranges sharing one day overlap; back-to-back ranges do not", () => {
  const a = { start: "2027-01-10", end: "2027-01-12" };
  assert.equal(overlaps(a, { start: "2027-01-12", end: "2027-01-14" }), true);
  assert.equal(overlaps(a, { start: "2027-01-13", end: "2027-01-14" }), false);
});

test("today follows the Indian calendar", () => {
  assert.equal(todayInIndia(new Date("2026-12-23T19:00:00Z")), "2026-12-24");
});

test("range rules", () => {
  const t = "2027-01-01";
  assert.equal(checkRange({ start: t, end: t }, t), null);
  assert.match(checkRange({ start: "2026-12-31", end: t }, t)!, /passed/);
  assert.match(checkRange({ start: "2027-01-05", end: "2027-01-04" }, t)!, /on or after/);
  assert.match(checkRange({ start: t, end: t }, t, 2)!, /at least 2/);
  assert.match(checkRange({ start: t, end: addDays(t, 30) }, t)!, /up to 30/);
});

test("next free day skips joined and unsorted blocks", () => {
  const blocks = [{ start: "2027-01-04", end: "2027-01-06" }, { start: "2027-01-01", end: "2027-01-03" }];
  assert.equal(nextFreeDay(blocks, "2027-01-01"), "2027-01-07");
  assert.equal(nextFreeDay([{ start: "2027-01-01", end: "2028-01-01" }], "2027-01-01"), null);
});

test("phone numbers are normalised", () => {
  for (const p of ["98765 43210", "+91 98765 43210", "098765-43210"]) assert.equal(normalizePhone(p), "+919876543210");
  assert.equal(normalizePhone("12345"), null);
});

test("optional numbers may be empty but not invalid", () => {
  const shape = carSchema.shape;
  assert.equal(shape.year.parse(""), null);
  assert.equal(shape.year.parse("2021"), 2021);
  assert.equal(shape.year.safeParse("abc").success, false);
  assert.equal(settingsSchema.shape.phone.parse(""), "");
  assert.equal(settingsSchema.shape.phone.parse("9876543210"), "+919876543210");
});
