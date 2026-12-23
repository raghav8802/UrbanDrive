import type { Car, CarInput, Photo, PhotoKind } from "@urban/core";
import type { Db, Query } from "./client.ts";

const FIELDS = [
  "brand", "model", "year", "body_type", "color", "registration", "fuel", "transmission", "seats", "boot_litres", "tank_litres",
  "mileage_min", "mileage_max", "km_per_day", "extra_km_rate", "price_per_day", "deposit", "min_days", "description",
  "interior_color", "interior_summary", "interior_features", "features", "status",
] as const satisfies readonly (keyof CarInput)[];

const values = (c: CarInput) => FIELDS.map((f) => (Array.isArray(c[f]) ? JSON.stringify(c[f]) : c[f]));
const slot = (f: string, i: number) => `$${i + 1}${f === "features" || f === "interior_features" ? "::jsonb" : ""}`;

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "car";

const PHOTO_COLUMNS = `id, car_id, kind, alt, sort, COALESCE(path, '/photos/' || id) AS url`;

export async function insertCar(q: Query, car: CarInput, needsReview = false): Promise<string> {
  const base = slugify(`${car.brand} ${car.model} ${car.color.split(" ")[0]}`);
  const taken = new Set((await q<{ slug: string }>("SELECT slug FROM cars")).map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  const n = FIELDS.length;
  const [row] = await q<{ id: string }>(
    `INSERT INTO cars (${FIELDS.join(", ")}, slug, needs_review) VALUES (${FIELDS.map(slot).join(", ")}, $${n + 1}, $${n + 2}) RETURNING id`,
    [...values(car), slug, needsReview],
  );
  return row!.id;
}

/** Saving a car in the admin section also counts as reviewing it. */
export async function updateCar(db: Db, id: string, car: CarInput) {
  await db.query(
    `UPDATE cars SET ${FIELDS.map((f, i) => `${f} = ${slot(f, i)}`).join(", ")}, needs_review = false WHERE id = $${FIELDS.length + 1}`,
    [...values(car), id],
  );
}

async function withPhotos(db: Db, cars: Omit<Car, "photos">[]): Promise<Car[]> {
  const photos = await db.query<Photo>(`SELECT ${PHOTO_COLUMNS} FROM photos ORDER BY sort, id`);
  return cars.map((c) => ({ ...c, photos: photos.filter((p) => p.car_id === c.id) }));
}

export async function listCars(db: Db, { includeHidden = false } = {}) {
  return withPhotos(db, await db.query(`SELECT * FROM cars ${includeHidden ? "" : "WHERE status = 'live'"} ORDER BY created_at, price_per_day DESC`));
}

export async function getCar(db: Db, by: { id: string } | { slug: string }): Promise<Car | null> {
  const [column, value] = "id" in by ? ["id::text", by.id] : ["slug", by.slug];
  const rows = await db.query<Omit<Car, "photos">>(`SELECT * FROM cars WHERE ${column} = $1`, [value]);
  if (!rows[0]) return null;
  const photos = await db.query<Photo>(`SELECT ${PHOTO_COLUMNS} FROM photos WHERE car_id = $1 ORDER BY sort, id`, [rows[0].id]);
  return { ...rows[0], photos };
}

/** Cars with any booking on record can only be hidden, so past bookings keep their car. */
export async function deleteCar(db: Db, id: string): Promise<boolean> {
  const rows = await db.query(
    "DELETE FROM cars WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM bookings WHERE car_id = $1) RETURNING id",
    [id],
  );
  return rows.length > 0;
}

export async function addPhoto(db: Db, p: { carId: string; kind: PhotoKind; alt: string; mime: string; data: Uint8Array }): Promise<Photo> {
  const rows = await db.query<Photo>(
    `INSERT INTO photos (car_id, kind, alt, mime, data, sort)
     VALUES ($1, $2, $3, $4, $5, (SELECT COALESCE(MAX(sort), -1) + 1 FROM photos WHERE car_id = $1)) RETURNING ${PHOTO_COLUMNS}`,
    [p.carId, p.kind, p.alt, p.mime, p.data],
  );
  return rows[0]!;
}

export async function getPhotoData(db: Db, id: string) {
  const rows = await db.query<{ mime: string; data: Uint8Array }>("SELECT mime, data FROM photos WHERE id::text = $1 AND data IS NOT NULL", [id]);
  return rows[0] ?? null;
}

export async function deletePhoto(db: Db, id: string) {
  await db.query("DELETE FROM photos WHERE id = $1", [id]);
}

export async function setPhotoKind(db: Db, id: string, kind: PhotoKind) {
  await db.query("UPDATE photos SET kind = $2 WHERE id = $1", [id, kind]);
}

/** Puts a photo first, which makes it the cover. */
export async function makeCover(db: Db, id: string) {
  await db.query("UPDATE photos SET sort = (SELECT MIN(p.sort) - 1 FROM photos p WHERE p.car_id = photos.car_id) WHERE id = $1", [id]);
}
