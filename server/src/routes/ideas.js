import { Router } from 'express';
import { many, newId, one, q } from '../db.js';
import { optionalAuth, requireAuth } from '../auth.js';
import { forbidden, notFound, pick, str } from '../helpers.js';
import { logAction } from '../audit.js';

const router = Router();

const STAGES = ['IDEA', 'PROTOTYPE', 'PILOT', 'SHOWCASE'];
const STATUSES = ['OPEN', 'IN_REVIEW', 'APPROVED', 'ARCHIVED'];

const ideaSelect = `
  SELECT i.*,
         u.name AS author_name,
         l.name AS lab_name,
         (SELECT count(*)::int FROM idea_votes v WHERE v.idea_id = i.id) AS votes,
         (SELECT count(*)::int FROM comments c WHERE c.idea_id = i.id) AS comment_count,
         EXISTS (SELECT 1 FROM idea_votes v WHERE v.idea_id = i.id AND v.user_id = $1) AS voted
    FROM ideas i
    LEFT JOIN users u ON u.id = i.author_id
    LEFT JOIN labs l ON l.id = i.lab_id`;

// Public list of ideas. `voted` uses an optional viewer id.
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const viewer = req.user?.id ?? '00000000-0000-0000-0000-000000000000';
    const params = [viewer];
    const where = ["i.status <> 'ARCHIVED'"];
    if (req.query.stage) {
      params.push(req.query.stage);
      where.push(`i.stage = $${params.length}`);
    }
    if (req.query.domain) {
      params.push(req.query.domain);
      where.push(`i.domain = $${params.length}`);
    }
    if (req.query.q) {
      params.push(`%${req.query.q}%`);
      where.push(`(i.title ILIKE $${params.length} OR coalesce(i.summary,'') ILIKE $${params.length})`);
    }
    const order =
      req.query.sort === 'votes'
        ? 'votes DESC, i.created_at DESC'
        : 'i.created_at DESC';

    const ideas = await many(
      `${ideaSelect} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT 100`,
      params,
    );
    const [pipeline] = await many(
      `SELECT json_object_agg(stage, total) AS stages FROM (
         SELECT stage, count(*)::int AS total FROM ideas GROUP BY stage) s`,
    );
    res.json({ ideas, pipeline: pipeline?.stages ?? {} });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const viewer = req.user?.id ?? '00000000-0000-0000-0000-000000000000';
    const idea = await one(`${ideaSelect} WHERE i.id = $2`, [viewer, req.params.id]);
    if (!idea) notFound('Idea not found.');
    const [comments, showcase] = await Promise.all([
      many(
        `SELECT c.*, u.name AS user_name, u.role AS user_role
           FROM comments c LEFT JOIN users u ON u.id = c.user_id
          WHERE c.idea_id = $1 ORDER BY c.created_at`,
        [idea.id],
      ),
      one('SELECT * FROM showcases WHERE idea_id = $1', [idea.id]),
    ]);
    res.json({ idea, comments, showcase });
  } catch (err) {
    next(err);
  }
});

router.post('/', optionalAuth, requireAuth, async (req, res, next) => {
  try {
    const idea = await one(
      `INSERT INTO ideas (id, title, summary, problem, solution, domain, author_id, lab_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        newId(),
        str(req.body.title, 'Title', { max: 200 }),
        str(req.body.summary, 'Summary', { max: 1000 }),
        str(req.body.problem, 'Problem', { max: 3000, required: false }),
        str(req.body.solution, 'Solution', { max: 3000, required: false }),
        str(req.body.domain, 'Domain', { max: 80, required: false }) || 'General',
        req.user.id,
        str(req.body.lab_id, 'Lab', { max: 80, required: false }),
      ],
    );
    await logAction(req.user, 'idea.create', 'idea', idea.id, { title: idea.title });
    res.status(201).json({ idea });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', optionalAuth, requireAuth, async (req, res, next) => {
  try {
    const current = await one('SELECT * FROM ideas WHERE id = $1', [req.params.id]);
    if (!current) notFound('Idea not found.');
    if (req.user.role !== 'ADMIN' && current.author_id !== req.user.id) {
      forbidden('Only the author or an admin can change this idea.');
    }
    const idea = await one(
      `UPDATE ideas SET
         title = COALESCE($2, title),
         summary = COALESCE($3, summary),
         domain = COALESCE($4, domain),
         stage = COALESCE($5, stage),
         status = COALESCE($6, status),
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [
        current.id,
        str(req.body.title, 'Title', { max: 200, required: false }),
        str(req.body.summary, 'Summary', { max: 1000, required: false }),
        str(req.body.domain, 'Domain', { max: 80, required: false }),
        req.body.stage ? pick(req.body.stage, STAGES, current.stage) : null,
        req.body.status ? pick(req.body.status, STATUSES, current.status) : null,
      ],
    );
    await logAction(req.user, 'idea.update', 'idea', idea.id, {
      stage: idea.stage,
      status: idea.status,
    });
    res.json({ idea });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/vote', optionalAuth, requireAuth, async (req, res, next) => {
  try {
    const idea = await one('SELECT id FROM ideas WHERE id = $1', [req.params.id]);
    if (!idea) notFound('Idea not found.');
    const existing = await one('SELECT 1 FROM idea_votes WHERE idea_id = $1 AND user_id = $2', [
      idea.id,
      req.user.id,
    ]);
    if (existing) {
      await q('DELETE FROM idea_votes WHERE idea_id = $1 AND user_id = $2', [idea.id, req.user.id]);
    } else {
      await q('INSERT INTO idea_votes (idea_id, user_id) VALUES ($1,$2)', [idea.id, req.user.id]);
    }
    const [counts] = await many(
      'SELECT count(*)::int AS votes FROM idea_votes WHERE idea_id = $1',
      [idea.id],
    );
    res.json({ voted: !existing, votes: counts.votes });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/comments', optionalAuth, requireAuth, async (req, res, next) => {
  try {
    const idea = await one('SELECT id FROM ideas WHERE id = $1', [req.params.id]);
    if (!idea) notFound('Idea not found.');
    const comment = await one(
      `INSERT INTO comments (id, idea_id, user_id, body) VALUES ($1,$2,$3,$4) RETURNING *`,
      [newId(), idea.id, req.user.id, str(req.body.body, 'Comment', { max: 2000 })],
    );
    await logAction(req.user, 'idea.comment', 'idea', idea.id);
    res.status(201).json({ comment: { ...comment, user_name: req.user.name, user_role: req.user.role } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/showcase', optionalAuth, requireAuth, async (req, res, next) => {
  try {
    const idea = await one('SELECT * FROM ideas WHERE id = $1', [req.params.id]);
    if (!idea) notFound('Idea not found.');
    if (req.user.role !== 'ADMIN' && idea.author_id !== req.user.id) {
      forbidden('Only the author or an admin can publish a showcase.');
    }
    const showcase = await one(
      `INSERT INTO showcases (id, idea_id, title, description, demo_url)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (idea_id) DO UPDATE
         SET title = EXCLUDED.title, description = EXCLUDED.description, demo_url = EXCLUDED.demo_url
       RETURNING *`,
      [
        newId(),
        idea.id,
        str(req.body.title, 'Title', { max: 200 }) || idea.title,
        str(req.body.description, 'Description', { max: 2000, required: false }),
        str(req.body.demo_url, 'Demo URL', { max: 500, required: false }),
      ],
    );
    await q(`UPDATE ideas SET stage = 'SHOWCASE', status = 'APPROVED', updated_at = now() WHERE id = $1`, [
      idea.id,
    ]);
    await logAction(req.user, 'idea.showcase', 'idea', idea.id);
    res.status(201).json({ showcase });
  } catch (err) {
    next(err);
  }
});

// Analytics for the innovation workspace.
router.get('/meta/analytics', optionalAuth, requireAuth, async (_req, res, next) => {
  try {
    const [stages, domains, engagement, conversions] = await Promise.all([
      many(`SELECT stage, count(*)::int AS total FROM ideas GROUP BY stage`),
      many(
        `SELECT domain, count(*)::int AS ideas, coalesce(sum(votes),0)::int AS votes
           FROM (SELECT i.domain, (SELECT count(*) FROM idea_votes v WHERE v.idea_id = i.id) AS votes
                   FROM ideas i) t
          GROUP BY domain ORDER BY ideas DESC`,
      ),
      many(
        `SELECT date_trunc('month', created_at)::date AS month, count(*)::int AS ideas
           FROM ideas GROUP BY 1 ORDER BY 1`,
      ),
      many(`
        SELECT
          (SELECT count(*)::int FROM ideas) AS submitted,
          (SELECT count(*)::int FROM ideas WHERE stage IN ('PROTOTYPE','PILOT','SHOWCASE')) AS in_build,
          (SELECT count(*)::int FROM ideas WHERE stage IN ('PILOT','SHOWCASE')) AS piloted,
          (SELECT count(*)::int FROM showcases) AS showcased,
          (SELECT count(*)::int FROM idea_votes) AS votes,
          (SELECT count(*)::int FROM comments) AS comments
      `),
    ]);
    res.json({ stages, domains, engagement, conversions: conversions[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
