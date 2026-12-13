// Creates every table from db/schema.sql.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

const here = path.dirname(fileURLToPath(import.meta.url));

try {
  const sql = await fs.readFile(path.join(here, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('[db] schema is ready.');
} catch (err) {
  console.error('[db] schema failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
