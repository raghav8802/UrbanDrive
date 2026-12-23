import type { Settings } from "@urban/core";
import type { Db } from "./client.ts";

export async function getSettings(db: Db): Promise<Settings> {
  return (await db.query<{ data: Settings }>("SELECT data FROM settings WHERE id = 1"))[0]!.data;
}

export async function saveSettings(db: Db, s: Settings) {
  await db.query("UPDATE settings SET data = $1::jsonb WHERE id = 1", [JSON.stringify(s)]);
}

/** Records one attempt and says whether the caller is still within the limit. Shared by all servers. */
export async function allowAttempt(db: Db, key: string, max: number, minutes: number): Promise<boolean> {
  await db.query("DELETE FROM attempts WHERE at < now() - interval '1 day'");
  await db.query("INSERT INTO attempts (key) VALUES ($1)", [key]);
  const [row] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM attempts WHERE key = $1 AND at > now() - make_interval(mins => $2::int)", [key, minutes]);
  return row!.n <= max;
}
