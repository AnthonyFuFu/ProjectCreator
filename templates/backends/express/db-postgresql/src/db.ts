import pg from 'pg';

let pool: pg.Pool | undefined;

/**
 * Lazily created PostgreSQL connection pool. The connection string comes only
 * from the DATABASE_URL environment variable (see .env.example); nothing
 * connects until the first query.
 */
export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    pool = new pg.Pool({ connectionString });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
