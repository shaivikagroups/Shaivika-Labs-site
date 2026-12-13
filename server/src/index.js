import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import workspaceRoutes from './routes/workspace.js';
import ideaRoutes from './routes/ideas.js';
import uploadRoutes from './routes/uploads.js';
import { UPLOAD_DIR, driver } from './storage.js';
import { pool } from './db.js';

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));

// Behind a host proxy (Render, Railway) the real client IP comes in X-Forwarded-For.
// The rate limit needs that IP, so trust one proxy hop.
app.set('trust proxy', 1);

const origin = process.env.CORS_ORIGIN || 'http://localhost:3000';
app.use(cors({ origin: origin.split(',').map((s) => s.trim()), credentials: true }));
app.use(express.json({ limit: '2mb' }));

// Local storage serves files from here. With S3 the URL points at the bucket.
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

app.get('/api/health', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT now() AS time');
    res.json({ ok: true, storage: driver, db: 'up', time: rows[0].time });
  } catch (err) {
    res.status(503).json({ ok: false, db: 'down', error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/workspace', workspaceRoutes);
app.use('/api/ideas', ideaRoutes);
app.use('/api/uploads', uploadRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
});

// One error handler for every route.
app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  if (status >= 500) console.error('[api] error:', err);
  res.status(status).json({
    error:
      err.code === 'LIMIT_FILE_SIZE'
        ? 'The file is larger than 10 MB.'
        : err.message || 'Something went wrong.',
  });
});

// Say out loud when a production deploy is missing a value the site needs.
if (process.env.NODE_ENV === 'production') {
  if (!process.env.CORS_ORIGIN) {
    console.warn('[api] CORS_ORIGIN is not set. The live site will get CORS errors.');
  }
  if (!process.env.DATABASE_URL) {
    console.warn('[api] DATABASE_URL is not set. The API will use a local database.');
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('[api] Supabase keys are not set. Uploads will use the local disk.');
  }
  const weakSecret =
    !process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-only-change-me-shaivika-labs';
  if (weakSecret && (process.env.AUTH_PROVIDER || 'local').toLowerCase() !== 'supabase') {
    console.warn('[api] JWT_SECRET is not set. Set a long random value before local auth goes live.');
  }
}

const port = Number(process.env.API_PORT) || Number(process.env.PORT) || 4100;
// Hosts such as Render, Railway and Fly need the server to listen on all interfaces.
// Locally we stay on 127.0.0.1. Set API_HOST to override.
const host = process.env.API_HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const server = app.listen(port, host, () => {
  console.log(`SHAIVIKA API on http://${host}:${port}`);
  console.log(`Storage driver: ${driver}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}

export default app;
