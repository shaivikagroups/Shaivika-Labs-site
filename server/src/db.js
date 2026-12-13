import 'dotenv/config';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

const { Pool, types } = pg;

// Return DATE columns as plain YYYY-MM-DD strings, not timezone-shifted dates.
types.setTypeParser(1082, (value) => value);

const rawConnectionString =
  process.env.DATABASE_URL || 'postgres://postgres:postgres@127.0.0.1:5432/postgres';

// DATABASE_SSL=true forces TLS with a self-signed-friendly setting.
// DATABASE_SSL=false turns TLS off. When unset, the connection string decides
// (Supabase and Neon need sslmode=require).
const sslSetting = process.env.DATABASE_SSL;
const ssl =
  sslSetting === 'true'
    ? { rejectUnauthorized: false }
    : sslSetting === 'false'
      ? false
      : undefined;

// pg-connection-string treats ?sslmode=require as verify-full and overrides
// ssl.rejectUnauthorized=false, so strip sslmode when DATABASE_SSL=true.
let connectionString = rawConnectionString;
if (sslSetting === 'true') {
  try {
    const parsed = new URL(rawConnectionString);
    if (parsed.searchParams.has('sslmode')) {
      parsed.searchParams.delete('sslmode');
      connectionString = parsed.toString();
    }
  } catch {
    /* keep raw string if not a standard URL */
  }
}

export const pool = new Pool({
  connectionString,
  ssl,
  max: Number(process.env.PG_POOL_MAX || 10),
});

pool.on('error', (err) => {
  console.error('[db] idle client error:', err.message);
});

export const q = (text, params) => pool.query(text, params);
export const many = async (text, params) => (await pool.query(text, params)).rows;
export const one = async (text, params) => (await pool.query(text, params)).rows[0] ?? null;

export const newId = () => randomUUID();

export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
