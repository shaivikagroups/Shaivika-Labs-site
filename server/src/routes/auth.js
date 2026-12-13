import { Router } from 'express';
import { newId, one, q } from '../db.js';
import {
  AUTH_PROVIDER,
  checkPassword,
  hashPassword,
  optionalAuth,
  publicUser,
  requireAuth,
  ROLES,
  signToken,
} from '../auth.js';
import { bad, str } from '../helpers.js';
import { logAction } from '../audit.js';
import { rateLimit } from '../rateLimit.js';

const router = Router();

// Stops password guessing. 10 tries per 15 minutes for one IP.
const authLimit = rateLimit({
  name: 'auth',
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

const SELF_SIGNUP_ROLES = ['RESEARCHER', 'STUDENT', 'COMMUNITY'];

const supabaseOnly = (res) =>
  res.status(400).json({
    error:
      'This app uses Supabase Auth. Create the account on the website; Supabase sends the confirmation email.',
  });

router.post('/register', authLimit, async (req, res, next) => {
  if (AUTH_PROVIDER === 'supabase') return supabaseOnly(res);
  try {
    const name = str(req.body.name, 'Name', { max: 120 });
    const email = str(req.body.email, 'Email', { max: 200 }).toLowerCase();
    const password = str(req.body.password, 'Password', { max: 200 });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) bad('Enter a valid email address.');
    if (password.length < 8) bad('Password must have at least 8 characters.');
    const role = SELF_SIGNUP_ROLES.includes(req.body.role) ? req.body.role : 'COMMUNITY';

    const existing = await one('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) bad('An account with this email already exists.');

    const user = await one(
      `INSERT INTO users (id, name, email, password_hash, role, headline, bio)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        newId(),
        name,
        email,
        await hashPassword(password),
        role,
        str(req.body.headline, 'Headline', { max: 160, required: false }),
        str(req.body.bio, 'Bio', { max: 800, required: false }),
      ],
    );

    await logAction(user, 'user.register', 'user', user.id, { role });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimit, async (req, res, next) => {
  if (AUTH_PROVIDER === 'supabase') return supabaseOnly(res);
  try {
    const email = str(req.body.email, 'Email', { max: 200 }).toLowerCase();
    const password = str(req.body.password, 'Password', { max: 200 });
    const user = await one('SELECT * FROM users WHERE email = $1', [email]);
    if (!user || !(await checkPassword(password, user.password_hash))) {
      bad('Email or password is not correct.');
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', optionalAuth, requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch('/me', optionalAuth, requireAuth, async (req, res, next) => {
  try {
    const user = await one(
      `UPDATE users SET
         name = COALESCE($2, name),
         headline = COALESCE($3, headline),
         bio = COALESCE($4, bio),
         avatar_url = COALESCE($5, avatar_url)
       WHERE id = $1 RETURNING *`,
      [
        req.user.id,
        str(req.body.name, 'Name', { max: 120, required: false }),
        str(req.body.headline, 'Headline', { max: 160, required: false }),
        str(req.body.bio, 'Bio', { max: 800, required: false }),
        str(req.body.avatar_url, 'Avatar URL', { max: 500, required: false }),
      ],
    );
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/roles', (_req, res) => res.json({ roles: ROLES }));

export default router;
