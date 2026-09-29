/**
 * Database setup: apply migrations and seed demo data if the DB is empty.
 *
 *   npm run db:setup            migrate + seed-if-empty
 *   npm run db:reset            wipe everything, migrate, seed
 *   tsx scripts/db-setup.ts --build   (used by `npm run build`; no-op without DATABASE_URL)
 */
import fs from "node:fs";
import path from "node:path";
import * as schema from "../src/server/db/schema";
import { seed, seedIfEmpty } from "../src/server/db/seed";
import type { DB } from "../src/server/db/index";

const args = new Set(process.argv.slice(2));
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const migrationsFolder = path.join(process.cwd(), "drizzle");

async function main() {
  if (!url) {
    if (args.has("--build")) {
      console.log("[db-setup] DATABASE_URL not set → embedded PGlite will self-initialise at runtime (demo mode).");
      return;
    }
    const dataDir = path.join(process.cwd(), ".data", "pglite");
    if (args.has("--reset")) fs.rmSync(dataDir, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(dataDir), { recursive: true });
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const client = await PGlite.create({ dataDir });
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder });
    const seeded = await seedIfEmpty(db as unknown as DB);
    console.log(`[db-setup] PGlite ready at ${dataDir}${seeded ? " (seeded)" : ""}`);
    await client.close();
    return;
  }

  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const client = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  const db = drizzle(client, { schema });
  if (args.has("--reset")) {
    console.log("[db-setup] resetting schema …");
    await client.unsafe("drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;");
  }
  await migrate(db, { migrationsFolder });
  if (args.has("--reset")) {
    await seed(db as unknown as DB);
    console.log("[db-setup] seeded");
  } else {
    const seeded = await seedIfEmpty(db as unknown as DB);
    console.log(`[db-setup] migrations applied${seeded ? ", demo data seeded" : ""}`);
  }
  await client.end();
}

main().catch((err) => {
  console.error("[db-setup] failed:", err);
  process.exit(1);
});
