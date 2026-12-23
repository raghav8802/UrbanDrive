import { createSchema } from "./schema.ts";

export type Row = Record<string, unknown>;
export type Query = <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
export type Db = {
  query: Query;
  /** Everything inside succeeds together or not at all. */
  tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>;
};

const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

/** On Vercel a hosted database is required: the built-in one cannot save anything there. */
export const isDatabaseConfigured = () => Boolean(url()) || !process.env.VERCEL;

async function connectPostgres(connectionString: string): Promise<Db> {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 });
  // An idle connection closed by the host must not crash the process.
  pool.on("error", (e) => console.error("Idle database connection closed:", e.message));
  return {
    query: async <T>(sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows as T[],
    tx: async (fn) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn(async <T>(sql: string, params: unknown[] = []) => (await client.query(sql, params)).rows as T[]);
        await client.query("COMMIT");
        return result;
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function connectLocal(dataDir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (!dataDir.startsWith("memory://")) {
    const { mkdir } = await import("node:fs/promises");
    await mkdir(dataDir, { recursive: true });
  }
  const lite = await PGlite.create(dataDir);
  return {
    query: async <T>(sql: string, params: unknown[] = []) => (await lite.query<T>(sql, params)).rows,
    tx: async (fn) =>
      lite.transaction((t) => fn(async <T>(sql: string, params: unknown[] = []) => (await t.query<T>(sql, params)).rows)),
  };
}

export async function connect(target = url() || process.env.LOCAL_DATA_DIR || ".data/db"): Promise<Db> {
  const db = /^postgres(ql)?:/.test(target) ? await connectPostgres(target) : await connectLocal(target);
  await createSchema(db);
  return db;
}

const store = globalThis as unknown as { __urbanDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!isDatabaseConfigured()) return Promise.reject(new Error("DATABASE_URL is not set."));
  store.__urbanDb ??= connect().catch((e) => {
    store.__urbanDb = undefined; // let the next request try again
    throw e;
  });
  return store.__urbanDb;
}
