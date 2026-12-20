// Database connection. With DATABASE_URL it connects to PostgreSQL; without one
// it starts PGlite, the embedded PostgreSQL build, inside OPENRIVE_DATA_DIR — so
// `bun dev` needs no database server, and self-hosting uses a real one.
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dataDir as resolveDataDir, databaseTlsRequested, env } from '@openrive/shared/env';
import { sql } from 'drizzle-orm';
import { applyMigrations } from './migrate';
import * as schema from './schema';

export type Db = Awaited<ReturnType<typeof connect>>['db'];

export type Backend = 'postgres' | 'embedded';

interface Connection {
  db: Db;
  backend: Backend;
  close: () => Promise<void>;
  where: string;
}

// Stored globally so separately bundled route chunks in the same process share
// one connection (and one PGlite lock) instead of opening the database twice.
const globalDb = globalThis as typeof globalThis & { __openriveDbConnection?: Promise<Connection> | null };

function isProcessAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Takes an exclusive lock file for the embedded database, rejecting stale locks from dead processes. */
function acquireLock(lockFile: string, where: string): () => void {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(lockFile, 'wx');
      try {
        writeFileSync(fd, String(process.pid));
      } finally {
        closeSync(fd);
      }
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        process.removeListener('exit', release);
        try {
          if (readFileSync(lockFile, 'utf8').trim() === String(process.pid)) unlinkSync(lockFile);
        } catch {
          /* already gone */
        }
      };
      process.once('exit', release);
      return release;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      let pid = NaN;
      try {
        pid = Number(readFileSync(lockFile, 'utf8').trim());
      } catch {
        /* unreadable lock */
      }
      // our own PID can be a leftover lock after a container/process restart
      if (Number.isInteger(pid) && pid > 0 && pid !== process.pid && isProcessAlive(pid)) {
        throw new Error(
          `The embedded database at ${where} is already open in process ${pid}. Stop that process or set DATABASE_URL to use a shared PostgreSQL server.`,
        );
      }
      try {
        unlinkSync(lockFile);
      } catch {
        /* raced with the owner */
      }
    }
  }
  throw new Error(`Could not lock the embedded database at ${where}`);
}

/**
 * Errors that mean "the server is still starting", worth waiting out. Drivers
 * wrap the original error, so the whole cause chain is checked.
 */
export function isStarting(error: unknown): boolean {
  for (let current: unknown = error, depth = 0; current && depth < 5; current = (current as { cause?: unknown }).cause, depth++) {
    const code = String((current as { code?: string }).code ?? '');
    const message = String((current as Error).message ?? '');
    if (['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET', '57P03'].includes(code)) return true;
    if (/starting up|not yet accepting|connection refused|getaddrinfo|ECONNREFUSED/i.test(message)) return true;
  }
  return false;
}

async function connect() {
  const { DATABASE_URL, OPENRIVE_DB_SSL, OPENRIVE_DB_SSL_CA, OPENRIVE_DB_POOL, OPENRIVE_DB_WAIT_SECONDS } = env();
  if (DATABASE_URL) {
    const [{ drizzle }, pg] = await Promise.all([import('drizzle-orm/node-postgres'), import('pg')]);
    const sslRequested = databaseTlsRequested(DATABASE_URL, OPENRIVE_DB_SSL);
    const ssl = sslRequested
      ? {
          // Certificates are always verified. Private CAs must be supplied
          // explicitly instead of silently accepting any certificate.
          rejectUnauthorized: true,
          ...(OPENRIVE_DB_SSL_CA ? { ca: OPENRIVE_DB_SSL_CA } : {}),
        }
      : undefined;
    const pool = new pg.default.Pool({ connectionString: DATABASE_URL, ssl, max: OPENRIVE_DB_POOL });
    const db = drizzle(pool, { schema });
    // compose starts the app beside PostgreSQL, so the first connection often
    // lands before it accepts any: wait it out instead of failing the request
    const deadline = Date.now() + OPENRIVE_DB_WAIT_SECONDS * 1000;
    for (let attempt = 1; ; attempt++) {
      try {
        // the pool reports connection errors unwrapped, with their code
        await pool.query('select 1');
        break;
      } catch (e) {
        if (!isStarting(e) || Date.now() >= deadline) {
          await pool.end().catch(() => {});
          throw e;
        }
        if (attempt === 1) console.log('[db] waiting for PostgreSQL to accept connections…');
        await new Promise((resolve) => setTimeout(resolve, Math.min(2000, 250 * attempt)));
      }
    }
    // Session advisory locks are connection-scoped, so keep lock, migration
    // and unlock on one dedicated pooled client instead of arbitrary queries.
    const migrationClient = await pool.connect();
    try {
      await applyMigrations(drizzle(migrationClient, { schema }), { lock: true });
    } finally {
      migrationClient.release();
    }
    return {
      db,
      backend: 'postgres' as const,
      where: DATABASE_URL.replace(/\/\/([^:@/]+):[^@/]*@/, '//$1:***@'),
      close: () => pool.end(),
    };
  }
  const dataDir = resolveDataDir();
  const pgdata = path.join(dataDir, 'pgdata');
  mkdirSync(dataDir, { recursive: true });
  const release = acquireLock(path.join(dataDir, 'pgdata.lock'), pgdata);
  try {
    const [{ PGlite }, { drizzle }] = await Promise.all([import('@electric-sql/pglite'), import('drizzle-orm/pglite')]);
    mkdirSync(pgdata, { recursive: true }); // PGlite does not create parent folders
    const client = new PGlite(pgdata);
    const db = drizzle(client, { schema });
    await applyMigrations(db);
    return {
      db,
      backend: 'embedded' as const,
      where: pgdata,
      close: async () => {
        try {
          await client.close();
        } finally {
          release();
        }
      },
    };
  } catch (e) {
    release();
    throw e;
  }
}

/** The shared connection; the first call creates it and applies migrations. */
export function database(): Promise<Connection> {
  return (globalDb.__openriveDbConnection ??= connect().catch((e) => {
    globalDb.__openriveDbConnection = null;
    throw new Error(`Could not open the database: ${(e as Error).message}`);
  }));
}

export async function db(): Promise<Db> {
  return (await database()).db;
}

export async function closeDatabase() {
  const pending = globalDb.__openriveDbConnection;
  if (!pending) return;
  const current = await pending.catch(() => null);
  globalDb.__openriveDbConnection = null;
  await current?.close();
}

/** Backend name and location, for `openrive storage` and /api/health. */
export async function describeDatabase() {
  const { backend, where, db } = await database();
  await db.execute(sql`select 1`);
  return { backend, where };
}

export { schema };
