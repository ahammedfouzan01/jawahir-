import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * The connection string is read lazily so that `next build` (and static
 * prerendering such as /_not-found) never crashes when DATABASE_URL is not
 * present in the build environment. Queries still fail at request time, and
 * every data helper degrades to an empty state instead of erroring.
 */
const PLACEHOLDER_URL =
  "postgresql://postgres:postgres@127.0.0.1:5432/app_db";

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL?.trim() || PLACEHOLDER_URL;
}

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: getDatabaseUrl(),
    // Fail fast instead of hanging a server render when the database is
    // unreachable (e.g. wrong credentials on a fresh deployment).
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 30000,
    max: 5,
  });

pool.on("error", () => {
  /* Swallow idle-client errors so they never crash the server process. */
});

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
