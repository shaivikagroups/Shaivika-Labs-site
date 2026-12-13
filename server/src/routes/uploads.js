import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { many, newId, one, q } from '../db.js';
import { optionalAuth, requireAuth } from '../auth.js';
import { driver, fileUrl, removeFile, saveFile } from '../storage.js';
import { bad, forbidden, notFound } from '../helpers.js';
import { logAction } from '../audit.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.use(optionalAuth, requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const byProject = Boolean(req.query.project_id);
    const params = [byProject ? String(req.query.project_id) : req.user.id];
    const where = byProject ? 'f.project_id = $1' : 'f.uploaded_by = $1';
    const rows = await many(
      `SELECT f.*, u.name AS uploaded_by_name FROM files f
         LEFT JOIN users u ON u.id = f.uploaded_by
        WHERE ${where} ORDER BY f.created_at DESC LIMIT 50`,
      params,
    );
    const files = await Promise.all(rows.map(async (row) => ({ ...row, url: await fileUrl(row.key) })));
    res.json({ files, driver });
  } catch (err) {
    next(err);
  }
});

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) bad('Choose a file to upload.');
    const projectId = req.body?.project_id ? String(req.body.project_id) : null;
    if (projectId) {
      const project = await one('SELECT id FROM projects WHERE id = $1', [projectId]);
      if (!project) notFound('Project not found.');
    }
    const safeName = path.basename(req.file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${new Date().toISOString().slice(0, 10)}/${newId()}-${safeName}`;
    const stored = await saveFile({
      buffer: req.file.buffer,
      filename: safeName,
      mimetype: req.file.mimetype,
      key,
    });
    const file = await one(
      `INSERT INTO files (id, key, filename, mime, size, url, uploaded_by, project_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        newId(),
        stored.key,
        safeName,
        req.file.mimetype,
        req.file.size,
        stored.url,
        req.user.id,
        projectId,
      ],
    );
    file.url = (await fileUrl(stored.key)) || stored.url;
    if (projectId) await logAction(req.user, 'project.file.add', 'project', projectId, { name: safeName });
    res.status(201).json({ file, driver });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const file = await one('SELECT * FROM files WHERE id = $1', [req.params.id]);
    if (!file) notFound('File not found.');
    if (file.uploaded_by !== req.user.id && req.user.role !== 'ADMIN') {
      forbidden('Only the uploader or an admin can delete this file.');
    }
    await removeFile(file.key);
    await q('DELETE FROM files WHERE id = $1', [file.id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
