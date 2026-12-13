import 'dotenv/config';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { newId, one } from './db.js';

export const AUTH_PROVIDER = (process.env.AUTH_PROVIDER || 'local').toLowerCase();

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me-shaivika-labs';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_JWT_SECRET = process.env.SUPABASE_JWT_SECRET || '';

export const ROLES = ['ADMIN', 'RESEARCHER', 'STUDENT', 'COMMUNITY'];
export const SELF_SIGNUP_ROLES = ['RESEARCHER', 'STUDENT', 'COMMUNITY'];

export const hashPassword = (plain) => bcrypt.hash(plain, 10);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN },
  );
}

export const publicUser = (u) =>
  u && {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    headline: u.headline,
    bio: u.bio,
    avatar_url: u.avatar_url,
    created_at: u.created_at,
  };

/*
 * Supabase Auth
 * -------------
 * The web app signs in with Supabase and sends the Supabase access token.
 * We accept it here and keep one profile row per Supabase user in `users`.
 */

const identityCache = new Map();

async function supabaseIdentity(token) {
  if (SUPABASE_JWT_SECRET) {
    const payload = jwt.verify(token, SUPABASE_JWT_SECRET, {
      algorithms: ['HS256'],
      audience: 'authenticated',
    });
    return { id: payload.sub, email: payload.email, meta: payload.user_metadata || {} };
  }

  // Projects that use the newer signing keys: ask Supabase who this token belongs to.
  const cached = identityCache.get(token);
  if (cached && cached.expires > Date.now()) return cached.identity;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase is not configured.');
  }

  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Invalid Supabase session.');

  const user = await res.json();
  const identity = { id: user.id, email: user.email, meta: user.user_metadata || {} };
  if (identityCache.size > 500) identityCache.clear();
  identityCache.set(token, { identity, expires: Date.now() + 60_000 });
  return identity;
}

async function ensureProfile(identity) {
  const existing = await one('SELECT * FROM users WHERE id = $1', [identity.id]);
  if (existing) return existing;

  // A local account with the same email exists: free the email and start a
  // Supabase-linked profile so the token subject always matches a profile id.
  if (identity.email) {
    const byEmail = await one('SELECT * FROM users WHERE lower(email) = lower($1)', [identity.email]);
    if (byEmail) {
      await one('UPDATE users SET email = $2 WHERE id = $1 RETURNING id', [
        byEmail.id,
        `${byEmail.id}@migrated.local`,
      ]);
    }
  }

  const role = SELF_SIGNUP_ROLES.includes(identity.meta.role) ? identity.meta.role : 'COMMUNITY';
  const name =
    (identity.meta.name || identity.meta.full_name || '').trim() ||
    (identity.email ? identity.email.split('@')[0] : 'Member');

  const created = await one(
    `INSERT INTO users (id, name, email, password_hash, role, headline)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (id) DO NOTHING
     RETURNING *`,
    [
      identity.id,
      name,
      identity.email || `${identity.id}@supabase.local`,
      'supabase-auth',
      role,
      (identity.meta.headline || '').trim() || null,
    ],
  );

  return created || one('SELECT * FROM users WHERE id = $1', [identity.id]);
}

// Attaches req.user when a valid token is present. Never throws.
export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();

  try {
    if (AUTH_PROVIDER === 'supabase') {
      const identity = await supabaseIdentity(token);
      req.user = await ensureProfile(identity);
    } else {
      const payload = jwt.verify(token, JWT_SECRET);
      const user = await one('SELECT * FROM users WHERE id = $1', [payload.sub]);
      if (user) req.user = user;
    }
  } catch {
    /* invalid or expired token: stay anonymous */
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'You must sign in to do this.' });
  }
  next();
}

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'You must sign in to do this.' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Your role cannot do this action.' });
    }
    next();
  };

// Members of a lab and admins can manage it. Mentors can too.
export async function canManageLab(user, labId) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  const membership = await one(
    'SELECT role FROM lab_members WHERE lab_id = $1 AND user_id = $2',
    [labId, user.id],
  );
  return membership?.role === 'MANAGER' || membership?.role === 'MENTOR';
}

export async function isLabMember(user, labId) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  const row = await one('SELECT 1 FROM lab_members WHERE lab_id = $1 AND user_id = $2', [
    labId,
    user.id,
  ]);
  return Boolean(row);
}

export { newId };
