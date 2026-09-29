import "server-only";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

type GlobalWithDb = typeof globalThis & { __slzDb?: Promise<DB> };
const g = globalThis as GlobalWithDb;

export const databaseUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

/** true when running on the embedded PGlite database (no DATABASE_URL configured) */
export const isEmbeddedDb = () => !databaseUrl();

async function connect(): Promise<DB> {
  const url = databaseUrl();
  if (url) {
    // Real Postgres (Neon / Vercel Postgres / Supabase ...). Schema + seed are applied at build time
    // by `scripts/db-setup.ts`, so runtime just connects.
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const client = postgres(url, { prepare: false, max: Number(process.env.DB_POOL_MAX) || 5, idle_timeout: 20 });
    return drizzle(client, { schema }) as unknown as DB;
  }

  // Embedded PGlite: persisted to ./.data locally, in-memory on serverless.
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dataDir = process.env.VERCEL ? undefined : path.join(process.cwd(), ".data", "pglite");
  if (dataDir) (await import("node:fs")).mkdirSync(path.dirname(dataDir), { recursive: true });
  const client = await PGlite.create(dataDir ? { dataDir } : {});
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  const { seedIfEmpty } = await import("./seed");
  await seedIfEmpty(db as unknown as DB);
  return db as unknown as DB;
}

export function getDb(): Promise<DB> {
  if (!g.__slzDb) {
    g.__slzDb = connect().catch((err) => {
      g.__slzDb = undefined;
      throw err;
    });
  }
  return g.__slzDb;
}

export { schema };
