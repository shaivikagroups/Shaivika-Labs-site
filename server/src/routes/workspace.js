import { Router } from 'express';
import { many, newId, one, q, tx } from '../db.js';
import { canManageLab, isLabMember, optionalAuth, requireAuth, requireRole } from '../auth.js';
import { bad, forbidden, notFound, pick, str } from '../helpers.js';
import { logAction } from '../audit.js';

const router = Router();
router.use(optionalAuth, requireAuth);

const LAB_ROLES = ['MANAGER', 'MEMBER', 'MENTOR'];
const STAGES = ['PLANNING', 'RESEARCH', 'PROTOTYPE', 'PILOT', 'COMPLETED'];
const PROJECT_STATUS = ['ACTIVE', 'ON_HOLD', 'COMPLETED'];
const TASK_STATUS = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
const RESOURCE_TYPES = ['EQUIPMENT', 'SOFTWARE', 'BUDGET', 'SPACE', 'SERVICE'];
const ALLOCATION_STATUS = ['REQUESTED', 'APPROVED', 'REJECTED', 'RETURNED'];

const parseDate = (value, field) => {
  if (value === undefined || value === null || value === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) bad(`${field} must use YYYY-MM-DD.`);
  return value;
};

/* ---------------------------------- labs ---------------------------------- */

router.get('/labs', async (req, res, next) => {
  try {
    const onlyMine = req.query.mine === 'true' && req.user.role !== 'ADMIN';
    const rows = await many(
      `SELECT l.*,
              (SELECT count(*)::int FROM projects p WHERE p.lab_id = l.id) AS project_count,
              (SELECT count(*)::int FROM lab_members m WHERE m.lab_id = l.id) AS member_count,
              (SELECT m.role FROM lab_members m WHERE m.lab_id = l.id AND m.user_id = $1) AS my_role
         FROM labs l
        WHERE l.status <> 'ARCHIVED'
          AND ($2 = false OR EXISTS (
                SELECT 1 FROM lab_members m WHERE m.lab_id = l.id AND m.user_id = $1))
        ORDER BY l.created_at ASC`,
      [req.user.id, onlyMine],
    );
    res.json({ labs: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/labs', requireRole('ADMIN', 'RESEARCHER'), async (req, res, next) => {
  try {
    const name = str(req.body.name, 'Lab name', { max: 140 });
    const slug =
      str(req.body.slug, 'Slug', { max: 140, required: false }) ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const lab = await tx(async (client) => {
      const inserted = await one(
        `INSERT INTO labs (id, name, slug, domain, description, mission, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [
          newId(),
          name,
          slug,
          str(req.body.domain, 'Domain', { max: 80 }),
          str(req.body.description, 'Description', { max: 2000, required: false }),
          str(req.body.mission, 'Mission', { max: 500, required: false }),
          req.user.id,
        ],
      );
      await client.query(
        `INSERT INTO lab_members (lab_id, user_id, role) VALUES ($1,$2,'MANAGER')`,
        [inserted.id, req.user.id],
      );
      return inserted;
    });
    await logAction(req.user, 'lab.create', 'lab', lab.id, { name: lab.name });
    res.status(201).json({ lab });
  } catch (err) {
    if (err.code === '23505') return next(Object.assign(new Error('That lab slug is already used.'), { status: 400 }));
    next(err);
  }
});

router.get('/labs/:id', async (req, res, next) => {
  try {
    const lab = await one('SELECT * FROM labs WHERE id = $1', [req.params.id]);
    if (!lab) notFound('Lab not found.');
    if (!(await isLabMember(req.user, lab.id))) {
      forbidden('This lab workspace is private. Join the lab to see it.');
    }
    const [members, projects, resources] = await Promise.all([
      many(
        `SELECT u.id, u.name, u.email, u.role, u.headline, m.role AS lab_role, m.joined_at
           FROM lab_members m JOIN users u ON u.id = m.user_id
          WHERE m.lab_id = $1 ORDER BY m.joined_at`,
        [lab.id],
      ),
      many(
        `SELECT p.*, u.name AS owner_name,
                (SELECT count(*)::int FROM tasks t WHERE t.project_id = p.id) AS task_count,
                (SELECT count(*)::int FROM tasks t WHERE t.project_id = p.id AND t.status = 'DONE') AS done_count
           FROM projects p LEFT JOIN users u ON u.id = p.owner_id
          WHERE p.lab_id = $1 ORDER BY p.created_at DESC`,
        [lab.id],
      ),
      many('SELECT * FROM resources WHERE lab_id = $1 ORDER BY name', [lab.id]),
    ]);
    res.json({ lab, members, projects, resources });
  } catch (err) {
    next(err);
  }
});

router.patch('/labs/:id', async (req, res, next) => {
  try {
    if (!(await canManageLab(req.user, req.params.id))) forbidden('Only a lab manager can edit the lab.');
    const lab = await one(
      `UPDATE labs SET
         name = COALESCE($2, name),
         description = COALESCE($3, description),
         mission = COALESCE($4, mission),
         domain = COALESCE($5, domain),
         status = COALESCE($6, status)
       WHERE id = $1 RETURNING *`,
      [
        req.params.id,
        str(req.body.name, 'Name', { max: 140, required: false }),
        str(req.body.description, 'Description', { max: 2000, required: false }),
        str(req.body.mission, 'Mission', { max: 500, required: false }),
        str(req.body.domain, 'Domain', { max: 80, required: false }),
        req.body.status ? pick(req.body.status, ['PLANNING', 'ACTIVE', 'PAUSED'], 'ACTIVE') : null,
      ],
    );
    await logAction(req.user, 'lab.update', 'lab', lab?.id);
    res.json({ lab });
  } catch (err) {
    next(err);
  }
});

router.post('/labs/:id/members', async (req, res, next) => {
  try {
    if (!(await canManageLab(req.user, req.params.id))) forbidden('Only a lab manager can add members.');
    const email = str(req.body.email, 'Member email', { max: 200 }).toLowerCase();
    const member = await one('SELECT id, name, email FROM users WHERE email = $1', [email]);
    if (!member) notFound('No user with that email. Ask them to create an account first.');
    const role = pick(req.body.role, LAB_ROLES, 'MEMBER');
    await q(
      `INSERT INTO lab_members (lab_id, user_id, role) VALUES ($1,$2,$3)
       ON CONFLICT (lab_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
      [req.params.id, member.id, role],
    );
    await q(
      `INSERT INTO audit_logs (id, user_id, action, entity, entity_id, meta)
       VALUES ($1,$2,'lab.member.add','lab',$3,$4)`,
      [newId(), req.user.id, req.params.id, JSON.stringify({ member: member.email, role })],
    );
    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
});

router.delete('/labs/:id/members/:userId', async (req, res, next) => {
  try {
    if (!(await canManageLab(req.user, req.params.id))) forbidden('Only a lab manager can remove members.');
    await q('DELETE FROM lab_members WHERE lab_id = $1 AND user_id = $2', [
      req.params.id,
      req.params.userId,
    ]);
    await logAction(req.user, 'lab.member.remove', 'lab', req.params.id, { user_id: req.params.userId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------- projects -------------------------------- */

router.get('/projects', async (req, res, next) => {
  try {
    const params = [];
    const where = ["p.status <> 'ARCHIVED'"];

    if (req.query.lab_id) {
      params.push(req.query.lab_id);
      where.push(`p.lab_id = $${params.length}`);
    }
    if (req.query.stage) {
      params.push(req.query.stage);
      where.push(`p.stage = $${params.length}`);
    }
    if (req.query.mine === 'true') {
      params.push(req.user.id);
      where.push(`(p.owner_id = $${params.length} OR EXISTS (
        SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = $${params.length}))`);
    }
    if (req.query.q) {
      params.push(`%${req.query.q}%`);
      where.push(`(p.title ILIKE $${params.length} OR coalesce(p.summary,'') ILIKE $${params.length})`);
    }

    const rows = await many(
      `SELECT p.*, l.name AS lab_name, u.name AS owner_name,
              (SELECT count(*)::int FROM tasks t WHERE t.project_id = p.id) AS task_count,
              (SELECT count(*)::int FROM tasks t WHERE t.project_id = p.id AND t.status = 'DONE') AS done_count,
              (SELECT count(*)::int FROM project_members pm WHERE pm.project_id = p.id) AS member_count
         FROM projects p
         LEFT JOIN labs l ON l.id = p.lab_id
         LEFT JOIN users u ON u.id = p.owner_id
        WHERE ${where.join(' AND ')}
        ORDER BY p.updated_at DESC
        LIMIT 100`,
      params,
    );
    res.json({ projects: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/projects', async (req, res, next) => {
  try {
    const labId = str(req.body.lab_id, 'Lab', { max: 80, required: false });
    if (req.user.role !== 'ADMIN' && req.user.role !== 'RESEARCHER') {
      if (!labId || !(await canManageLab(req.user, labId))) {
        forbidden('Only a lab manager or researcher can create a project.');
      }
    }
    const project = await tx(async (client) => {
      const inserted = await one(
        `INSERT INTO projects (id, lab_id, title, summary, domain, stage, owner_id, start_date, due_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          newId(),
          labId,
          str(req.body.title, 'Title', { max: 200 }),
          str(req.body.summary, 'Summary', { max: 2000, required: false }),
          str(req.body.domain, 'Domain', { max: 80, required: false }) || 'General',
          pick(req.body.stage, STAGES, 'PLANNING'),
          req.user.id,
          parseDate(req.body.start_date, 'Start date'),
          parseDate(req.body.due_date, 'Due date'),
        ],
      );
      await client.query(
        `INSERT INTO project_members (project_id, user_id, role) VALUES ($1,$2,'LEAD')`,
        [inserted.id, req.user.id],
      );
      return inserted;
    });
    await logAction(req.user, 'project.create', 'project', project.id, { title: project.title });
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

router.get('/projects/:id', async (req, res, next) => {
  try {
    const project = await one(
      `SELECT p.*, l.name AS lab_name, u.name AS owner_name
         FROM projects p LEFT JOIN labs l ON l.id = p.lab_id
         LEFT JOIN users u ON u.id = p.owner_id WHERE p.id = $1`,
      [req.params.id],
    );
    if (!project) notFound('Project not found.');

    const [members, tasks, updates, allocations] = await Promise.all([
      many(
        `SELECT u.id, u.name, u.email, u.role AS account_role, u.headline, pm.role AS project_role
           FROM project_members pm JOIN users u ON u.id = pm.user_id
          WHERE pm.project_id = $1 ORDER BY pm.role, u.name`,
        [project.id],
      ),
      many(
        `SELECT t.*, u.name AS assignee_name
           FROM tasks t LEFT JOIN users u ON u.id = t.assignee_id
          WHERE t.project_id = $1
          ORDER BY CASE t.status WHEN 'IN_PROGRESS' THEN 0 WHEN 'TODO' THEN 1 WHEN 'REVIEW' THEN 2 ELSE 3 END,
                   CASE t.priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END,
                   t.created_at`,
        [project.id],
      ),
      many(
        `SELECT p.*, u.name AS user_name FROM progress_updates p
           LEFT JOIN users u ON u.id = p.user_id
          WHERE p.project_id = $1 ORDER BY p.created_at DESC LIMIT 50`,
        [project.id],
      ),
      many(
        `SELECT a.*, r.name AS resource_name, r.type, u.name AS user_name
           FROM allocations a JOIN resources r ON r.id = a.resource_id
           LEFT JOIN users u ON u.id = a.user_id
          WHERE a.project_id = $1 ORDER BY a.created_at DESC`,
        [project.id],
      ),
    ]);
    res.json({ project, members, tasks, updates, allocations });
  } catch (err) {
    next(err);
  }
});

router.patch('/projects/:id', async (req, res, next) => {
  try {
    const current = await one('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (!current) notFound('Project not found.');
    const allowed =
      req.user.role === 'ADMIN' ||
      current.owner_id === req.user.id ||
      (current.lab_id && (await canManageLab(req.user, current.lab_id)));
    if (!allowed) forbidden('Only the project lead or a lab manager can edit this project.');

    const progress =
      req.body.progress === undefined ? null : Math.max(0, Math.min(100, Number(req.body.progress) || 0));

    const project = await one(
      `UPDATE projects SET
         title = COALESCE($2, title),
         summary = COALESCE($3, summary),
         stage = COALESCE($4, stage),
         status = COALESCE($5, status),
         progress = COALESCE($6, progress),
         due_date = COALESCE($7, due_date),
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [
        current.id,
        str(req.body.title, 'Title', { max: 200, required: false }),
        str(req.body.summary, 'Summary', { max: 2000, required: false }),
        req.body.stage ? pick(req.body.stage, STAGES, current.stage) : null,
        req.body.status ? pick(req.body.status, PROJECT_STATUS, current.status) : null,
        progress,
        parseDate(req.body.due_date, 'Due date'),
      ],
    );
    await logAction(req.user, 'project.update', 'project', project.id, {
      stage: project.stage,
      progress: project.progress,
    });
    res.json({ project });
  } catch (err) {
    next(err);
  }
});

router.post('/projects/:id/members', async (req, res, next) => {
  try {
    const project = await one('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (!project) notFound('Project not found.');
    const allowed =
      req.user.role === 'ADMIN' || project.owner_id === req.user.id ||
      (project.lab_id && (await canManageLab(req.user, project.lab_id)));
    if (!allowed) forbidden('Only the project lead can add members.');

    const email = str(req.body.email, 'Member email', { max: 200 }).toLowerCase();
    const member = await one('SELECT id, name, email FROM users WHERE email = $1', [email]);
    if (!member) notFound('No user with that email.');
    await q(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1,$2,$3)
       ON CONFLICT (project_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
      [project.id, member.id, str(req.body.role, 'Role', { max: 40, required: false }) || 'CONTRIBUTOR'],
    );
    await logAction(req.user, 'project.member.add', 'project', project.id, { email });
    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
});

router.delete('/projects/:id/members/:userId', async (req, res, next) => {
  try {
    const project = await one('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (!project) notFound('Project not found.');
    const allowed =
      req.user.role === 'ADMIN' ||
      project.owner_id === req.user.id ||
      (project.lab_id && (await canManageLab(req.user, project.lab_id)));
    if (!allowed) forbidden('Only the project lead can remove members.');
    if (project.owner_id === req.params.userId) bad('The project lead cannot be removed.');
    await q('DELETE FROM project_members WHERE project_id = $1 AND user_id = $2', [
      req.params.id,
      req.params.userId,
    ]);
    await logAction(req.user, 'project.member.remove', 'project', req.params.id, {
      user_id: req.params.userId,
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* --------------------------------- tasks ---------------------------------- */

router.post('/projects/:id/tasks', async (req, res, next) => {
  try {
    const project = await one('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (!project) notFound('Project not found.');

    let assigneeId = null;
    if (req.body.assignee_email) {
      const assignee = await one('SELECT id FROM users WHERE email = $1', [
        String(req.body.assignee_email).toLowerCase(),
      ]);
      if (!assignee) notFound('No user with the assignee email.');
      assigneeId = assignee.id;
    }

    const task = await one(
      `INSERT INTO tasks (id, project_id, title, description, status, priority, assignee_id, due_date, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        newId(),
        project.id,
        str(req.body.title, 'Title', { max: 200 }),
        str(req.body.description, 'Description', { max: 2000, required: false }),
        pick(req.body.status, TASK_STATUS, 'TODO'),
        pick(req.body.priority, PRIORITIES, 'MEDIUM'),
        assigneeId,
        parseDate(req.body.due_date, 'Due date'),
        req.user.id,
      ],
    );
    await q('UPDATE projects SET updated_at = now() WHERE id = $1', [project.id]);
    await logAction(req.user, 'task.create', 'task', task.id, { project: project.id });
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

router.patch('/tasks/:id', async (req, res, next) => {
  try {
    const current = await one('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
    if (!current) notFound('Task not found.');

    const task = await one(
      `UPDATE tasks SET
         title = COALESCE($2, title),
         description = COALESCE($3, description),
         status = COALESCE($4, status),
         priority = COALESCE($5, priority),
         due_date = COALESCE($6, due_date),
         assignee_id = COALESCE($7, assignee_id),
         updated_at = now()
       WHERE id = $1 RETURNING *`,
      [
        current.id,
        str(req.body.title, 'Title', { max: 200, required: false }),
        str(req.body.description, 'Description', { max: 2000, required: false }),
        req.body.status ? pick(req.body.status, TASK_STATUS, current.status) : null,
        req.body.priority ? pick(req.body.priority, PRIORITIES, current.priority) : null,
        parseDate(req.body.due_date, 'Due date'),
        req.body.assignee_id === undefined ? null : req.body.assignee_id || null,
      ],
    );

    // Keep project progress in step with finished tasks.
    const [stats] = await many(
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'DONE')::int AS done
         FROM tasks WHERE project_id = $1`,
      [current.project_id],
    );
    if (stats.total > 0) {
      const pct = Math.round((stats.done / stats.total) * 100);
      await q('UPDATE projects SET progress = $2, updated_at = now() WHERE id = $1', [
        current.project_id,
        pct,
      ]);
    }
    await logAction(req.user, 'task.update', 'task', task.id, { status: task.status });
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

router.delete('/tasks/:id', async (req, res, next) => {
  try {
    const task = await one('DELETE FROM tasks WHERE id = $1 RETURNING *', [req.params.id]);
    if (!task) notFound('Task not found.');
    await logAction(req.user, 'task.delete', 'task', task.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------- progress --------------------------------- */

router.post('/projects/:id/updates', async (req, res, next) => {
  try {
    const project = await one('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (!project) notFound('Project not found.');
    const progress =
      req.body.progress === undefined ? project.progress : Math.max(0, Math.min(100, Number(req.body.progress) || 0));

    const update = await one(
      `INSERT INTO progress_updates (id, project_id, user_id, summary, progress)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [newId(), project.id, req.user.id, str(req.body.summary, 'Summary', { max: 2000 }), progress],
    );
    if (req.body.progress !== undefined) {
      await q('UPDATE projects SET progress = $2, updated_at = now() WHERE id = $1', [
        project.id,
        progress,
      ]);
    }
    await logAction(req.user, 'project.progress', 'project', project.id, { progress });
    res.status(201).json({ update });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------- resources -------------------------------- */

router.get('/resources', async (req, res, next) => {
  try {
    const params = [];
    let where = '1=1';
    if (req.query.lab_id) {
      params.push(req.query.lab_id);
      where = `r.lab_id = $${params.length}`;
    }
    const resources = await many(
      `SELECT r.*, l.name AS lab_name,
              coalesce(sum(a.quantity) FILTER (WHERE a.status = 'APPROVED'), 0)::int AS allocated
         FROM resources r
         LEFT JOIN labs l ON l.id = r.lab_id
         LEFT JOIN allocations a ON a.resource_id = r.id
        WHERE ${where}
        GROUP BY r.id, l.name
        ORDER BY r.name`,
      params,
    );
    res.json({ resources });
  } catch (err) {
    next(err);
  }
});

router.post('/resources', requireRole('ADMIN', 'RESEARCHER'), async (req, res, next) => {
  try {
    const labId = str(req.body.lab_id, 'Lab', { max: 80, required: false });
    if (labId && !(await canManageLab(req.user, labId))) {
      forbidden('Only a lab manager can add resources to this lab.');
    }
    const resource = await one(
      `INSERT INTO resources (id, lab_id, name, type, quantity, unit, location, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        newId(),
        labId,
        str(req.body.name, 'Name', { max: 160 }),
        pick(req.body.type, RESOURCE_TYPES, 'EQUIPMENT'),
        Math.max(1, Number(req.body.quantity) || 1),
        str(req.body.unit, 'Unit', { max: 30, required: false }) || 'unit',
        str(req.body.location, 'Location', { max: 120, required: false }),
        str(req.body.notes, 'Notes', { max: 1000, required: false }),
      ],
    );
    await logAction(req.user, 'resource.create', 'resource', resource.id, { name: resource.name });
    res.status(201).json({ resource });
  } catch (err) {
    next(err);
  }
});

router.post('/allocations', async (req, res, next) => {
  try {
    const resource = await one('SELECT * FROM resources WHERE id = $1', [
      str(req.body.resource_id, 'Resource', { max: 80 }),
    ]);
    if (!resource) notFound('Resource not found.');
    const allocation = await one(
      `INSERT INTO allocations (id, resource_id, project_id, user_id, quantity, note)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        newId(),
        resource.id,
        str(req.body.project_id, 'Project', { max: 80, required: false }),
        req.user.id,
        Math.max(1, Number(req.body.quantity) || 1),
        str(req.body.note, 'Note', { max: 500, required: false }),
      ],
    );
    await logAction(req.user, 'allocation.request', 'allocation', allocation.id, {
      resource: resource.name,
    });
    res.status(201).json({ allocation });
  } catch (err) {
    next(err);
  }
});

router.patch('/allocations/:id', async (req, res, next) => {
  try {
    const current = await one(
      `SELECT a.*, r.lab_id FROM allocations a JOIN resources r ON r.id = a.resource_id WHERE a.id = $1`,
      [req.params.id],
    );
    if (!current) notFound('Allocation not found.');
    if (current.lab_id && !(await canManageLab(req.user, current.lab_id)) && req.user.role !== 'ADMIN') {
      forbidden('Only a lab manager can change an allocation.');
    }
    const allocation = await one(
      `UPDATE allocations SET status = $2, note = COALESCE($3, note) WHERE id = $1 RETURNING *`,
      [
        current.id,
        pick(req.body.status, ALLOCATION_STATUS, current.status),
        str(req.body.note, 'Note', { max: 500, required: false }),
      ],
    );
    await logAction(req.user, 'allocation.update', 'allocation', allocation.id, {
      status: allocation.status,
    });
    res.json({ allocation });
  } catch (err) {
    next(err);
  }
});

/* --------------------------------- audit ---------------------------------- */

router.get('/audit', async (req, res, next) => {
  try {
    if (!['ADMIN', 'RESEARCHER'].includes(req.user.role)) {
      forbidden('Audit logs are for managers and researchers.');
    }
    const logs = await many(
      `SELECT a.*, u.name AS user_name, u.email AS user_email
         FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
        ORDER BY a.created_at DESC LIMIT 60`,
    );
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.get('/dashboard', async (req, res, next) => {
  try {
    const [stats] = await many(
      `SELECT
         (SELECT count(*)::int FROM projects WHERE status = 'ACTIVE') AS active_projects,
         (SELECT count(*)::int FROM tasks WHERE status <> 'DONE') AS open_tasks,
         (SELECT count(*)::int FROM tasks WHERE assignee_id = $1 AND status <> 'DONE') AS my_tasks,
         (SELECT count(*)::int FROM ideas) AS ideas,
         (SELECT count(*)::int FROM allocations WHERE status = 'REQUESTED') AS requests,
         (SELECT count(*)::int FROM lab_members) AS lab_members,
         (SELECT count(*)::int FROM contact_messages WHERE handled = false) AS unread_messages`,
      [req.user.id],
    );
    const [byStage, byDomain, upcoming] = await Promise.all([
      many(`SELECT stage, count(*)::int AS total FROM ideas GROUP BY stage
             ORDER BY array_position(ARRAY['IDEA','PROTOTYPE','PILOT','SHOWCASE'], stage)`),
      many(`SELECT domain, count(*)::int AS total FROM projects GROUP BY domain ORDER BY total DESC LIMIT 6`),
      many(
        `SELECT t.id, t.title, t.status, t.priority, t.due_date, p.title AS project_title
           FROM tasks t JOIN projects p ON p.id = t.project_id
          WHERE t.status <> 'DONE' AND t.due_date IS NOT NULL AND t.due_date <= (current_date + 14)
          ORDER BY t.due_date LIMIT 8`,
      ),
    ]);
    res.json({ stats, byStage, byDomain, upcoming });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------- messages -------------------------------- */

router.get('/messages', requireRole('ADMIN', 'RESEARCHER'), async (_req, res, next) => {
  try {
    const messages = await many(
      `SELECT * FROM contact_messages ORDER BY handled ASC, created_at DESC LIMIT 100`,
    );
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id', requireRole('ADMIN', 'RESEARCHER'), async (req, res, next) => {
  try {
    const message = await one(
      `UPDATE contact_messages SET handled = COALESCE($2, handled) WHERE id = $1 RETURNING *`,
      [req.params.id, typeof req.body.handled === 'boolean' ? req.body.handled : null],
    );
    if (!message) notFound('Message not found.');
    res.json({ message });
  } catch (err) {
    next(err);
  }
});

export default router;
