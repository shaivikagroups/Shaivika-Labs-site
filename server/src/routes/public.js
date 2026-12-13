import { Router } from 'express';
import { many, newId, one, q } from '../db.js';
import { logAction } from '../audit.js';
import { str } from '../helpers.js';
import { rateLimit } from '../rateLimit.js';

const router = Router();

// Stops contact-form spam. 5 messages per 10 minutes for one IP.
const contactLimit = rateLimit({
  name: 'contact',
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: 'You sent many messages. Please wait 10 minutes and try again.',
});

// Public counters for the marketing site.
router.get('/stats', async (_req, res, next) => {
  try {
    const [counts] = await many(`
      SELECT
        (SELECT count(*)::int FROM labs WHERE status = 'ACTIVE') AS labs,
        (SELECT count(*)::int FROM projects WHERE status <> 'ARCHIVED') AS projects,
        (SELECT count(*)::int FROM ideas) AS ideas,
        (SELECT count(*)::int FROM users) AS members,
        (SELECT count(*)::int FROM showcases) AS showcases
    `);
    res.json(counts);
  } catch (err) {
    next(err);
  }
});

// Domains are derived from real lab + project data.
router.get('/domains', async (_req, res, next) => {
  try {
    const rows = await many(`
      SELECT l.domain,
             count(DISTINCT l.id)::int AS labs,
             count(DISTINCT p.id)::int AS projects,
             coalesce(array_agg(DISTINCT l.name) FILTER (WHERE l.name IS NOT NULL), '{}') AS lab_names
      FROM labs l
      LEFT JOIN projects p ON p.lab_id = l.id
      GROUP BY l.domain
      ORDER BY projects DESC, l.domain
    `);
    res.json({ domains: rows });
  } catch (err) {
    next(err);
  }
});

// Public experiment/project list. No private notes or task detail.
router.get('/experiments', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 50);
    const rows = await many(
      `SELECT p.id, p.title, p.summary, p.domain, p.stage, p.progress, p.start_date,
              l.name AS lab_name, u.name AS owner_name
         FROM projects p
         LEFT JOIN labs l ON l.id = p.lab_id
         LEFT JOIN users u ON u.id = p.owner_id
        WHERE p.status <> 'ARCHIVED'
        ORDER BY p.updated_at DESC
        LIMIT $1`,
      [limit],
    );
    res.json({ experiments: rows });
  } catch (err) {
    next(err);
  }
});

// Public detail for one experiment. Same fields as the list, plus progress updates.
router.get('/experiments/:id', async (req, res, next) => {
  try {
    const project = await one(
      `SELECT p.id, p.title, p.summary, p.domain, p.stage, p.status, p.progress,
              p.start_date, p.due_date, p.updated_at,
              l.id AS lab_id, l.name AS lab_name, l.domain AS lab_domain,
              u.name AS owner_name,
              (SELECT count(*)::int FROM tasks t WHERE t.project_id = p.id) AS task_count,
              (SELECT count(*)::int FROM tasks t WHERE t.project_id = p.id AND t.status = 'DONE') AS done_count,
              (SELECT count(*)::int FROM project_members pm WHERE pm.project_id = p.id) AS member_count
         FROM projects p
         LEFT JOIN labs l ON l.id = p.lab_id
         LEFT JOIN users u ON u.id = p.owner_id
        WHERE p.id = $1 AND p.status <> 'ARCHIVED'`,
      [req.params.id],
    );
    if (!project) return next(Object.assign(new Error('Experiment not found.'), { status: 404 }));

    const updates = await many(
      `SELECT p.summary, p.progress, p.created_at, u.name AS user_name
         FROM progress_updates p LEFT JOIN users u ON u.id = p.user_id
        WHERE p.project_id = $1 ORDER BY p.created_at DESC LIMIT 10`,
      [project.id],
    );
    res.json({ project, updates });
  } catch (err) {
    next(err);
  }
});

// Public detail for one lab: mission, team names and its projects.
router.get('/labs/:id', async (req, res, next) => {
  try {
    const lab = await one(
      `SELECT l.id, l.name, l.slug, l.domain, l.description, l.mission, l.status, l.created_at
         FROM labs l WHERE l.id = $1 AND l.status <> 'ARCHIVED'`,
      [req.params.id],
    );
    if (!lab) return next(Object.assign(new Error('Lab not found.'), { status: 404 }));

    const [members, projects] = await Promise.all([
      many(
        `SELECT u.id, u.name, u.headline, m.role AS lab_role
           FROM lab_members m JOIN users u ON u.id = m.user_id
          WHERE m.lab_id = $1 ORDER BY m.joined_at`,
        [lab.id],
      ),
      many(
        `SELECT p.id, p.title, p.summary, p.domain, p.stage, p.progress, p.updated_at
           FROM projects p WHERE p.lab_id = $1 AND p.status <> 'ARCHIVED'
          ORDER BY p.updated_at DESC`,
        [lab.id],
      ),
    ]);
    res.json({ lab, members, projects });
  } catch (err) {
    next(err);
  }
});

router.get('/labs', async (_req, res, next) => {
  try {
    const rows = await many(`
      SELECT l.*, count(DISTINCT p.id)::int AS project_count,
             count(DISTINCT m.user_id)::int AS member_count
        FROM labs l
        LEFT JOIN projects p ON p.lab_id = l.id
        LEFT JOIN lab_members m ON m.lab_id = l.id
       WHERE l.status <> 'ARCHIVED'
       GROUP BY l.id
       ORDER BY l.created_at ASC
    `);
    res.json({ labs: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/showcase', async (_req, res, next) => {
  try {
    const rows = await many(`
      SELECT s.*, i.domain, u.name AS author_name
        FROM showcases s
        JOIN ideas i ON i.id = s.idea_id
        LEFT JOIN users u ON u.id = i.author_id
       WHERE s.status = 'PUBLISHED'
       ORDER BY s.created_at DESC
    `);
    res.json({ showcases: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/contact', contactLimit, async (req, res, next) => {
  try {
    const name = str(req.body.name, 'Name', { max: 120 });
    const email = str(req.body.email, 'Email', { max: 200 });
    const message = str(req.body.message, 'Message', { max: 4000 });
    const row = await one(
      `INSERT INTO contact_messages (id, name, email, subject, message)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, created_at`,
      [newId(), name, email.toLowerCase(), str(req.body.subject, 'Subject', { max: 200, required: false }), message],
    );
    res.status(201).json({ ok: true, message: 'Thank you. The team will reply soon.', id: row.id });
  } catch (err) {
    next(err);
  }
});

export default router;
