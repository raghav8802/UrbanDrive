import type { Db } from "./client.ts";
import { seed } from "./seed.ts";

const VERSION = 1;

const TABLES = [
  `CREATE TABLE cars (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text UNIQUE NOT NULL,
    brand text NOT NULL, model text NOT NULL, year int,
    body_type text NOT NULL, color text NOT NULL, registration text NOT NULL DEFAULT '',
    fuel text NOT NULL, transmission text NOT NULL, seats int NOT NULL,
    boot_litres int, tank_litres int,
    mileage_min float8 NOT NULL, mileage_max float8 NOT NULL,
    km_per_day int NOT NULL, extra_km_rate int NOT NULL,
    price_per_day int NOT NULL, deposit int NOT NULL, min_days int NOT NULL DEFAULT 1,
    description text NOT NULL DEFAULT '',
    interior_color text NOT NULL DEFAULT '', interior_summary text NOT NULL DEFAULT '',
    interior_features jsonb NOT NULL DEFAULT '[]', features jsonb NOT NULL DEFAULT '[]',
    status text NOT NULL DEFAULT 'hidden' CHECK (status IN ('live','hidden')),
    needs_review boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE photos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    kind text NOT NULL CHECK (kind IN ('exterior','interior')),
    alt text NOT NULL DEFAULT '', sort int NOT NULL DEFAULT 0,
    path text, mime text, data bytea,
    CHECK (path IS NOT NULL OR data IS NOT NULL)
  )`,
  `CREATE INDEX photos_car ON photos(car_id, sort)`,
  `CREATE TABLE bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ref text UNIQUE NOT NULL, token text UNIQUE NOT NULL,
    car_id uuid NOT NULL REFERENCES cars(id),
    start_date date NOT NULL, end_date date NOT NULL, pickup_time text NOT NULL,
    days int NOT NULL, price_per_day int NOT NULL, total int NOT NULL, deposit int NOT NULL,
    km_included int NOT NULL, extra_km_rate int NOT NULL,
    customer_name text NOT NULL, phone text NOT NULL, email text NOT NULL DEFAULT '', message text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled')),
    admin_note text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (end_date >= start_date)
  )`,
  `CREATE INDEX bookings_car ON bookings(car_id, start_date)`,
  `CREATE TABLE holds (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    start_date date NOT NULL, end_date date NOT NULL,
    reason text NOT NULL, note text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (end_date >= start_date)
  )`,
  `CREATE INDEX holds_car ON holds(car_id, start_date)`,
  `CREATE TABLE settings (id int PRIMARY KEY CHECK (id = 1), data jsonb NOT NULL)`,
  `CREATE TABLE attempts (key text NOT NULL, at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX attempts_key ON attempts(key, at)`,
];

/** Runs on the first request after a deploy. Creates the tables once and adds the starting fleet. */
export async function createSchema(db: Db) {
  await db.tx(async (q) => {
    await q("SELECT pg_advisory_xact_lock(727201)"); // two servers starting together must not both seed
    await q("CREATE TABLE IF NOT EXISTS schema_version (version int NOT NULL)");
    const [row] = await q<{ version: number }>("SELECT version FROM schema_version");
    if (row) {
      if (row.version !== VERSION) throw new Error(`Database is at version ${row.version}, the code expects ${VERSION}.`);
      return;
    }
    for (const sql of TABLES) await q(sql);
    await seed(q);
    await q("INSERT INTO schema_version VALUES ($1)", [VERSION]);
  });
}
