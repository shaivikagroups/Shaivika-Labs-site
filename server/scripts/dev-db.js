// Local PostgreSQL-compatible server for development.
// Uses PGlite (PostgreSQL in WASM) and speaks the normal pg wire protocol,
// so the app connects with the same DATABASE_URL as a real PostgreSQL.
// For production use a real PostgreSQL (Supabase, Neon, RDS, Docker).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { createServer } from 'pglite-server';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.PGLITE_DIR || path.join(here, '..', '.pglite');
const port = Number(process.env.PGLITE_PORT || 5432);

const db = await PGlite.create(dataDir);
const server = createServer(db, { logLevel: 1 });

server.on('error', (err) => {
  console.error('[dev-db]', err.message);
  process.exit(1);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[dev-db] PGlite PostgreSQL on 127.0.0.1:${port} (data: ${dataDir})`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await db.close();
    process.exit(0);
  });
}
