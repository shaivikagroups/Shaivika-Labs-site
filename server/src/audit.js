import { newId, q } from './db.js';

export async function logAction(user, action, entity, entityId = null, meta = {}) {
  try {
    await q(
      'INSERT INTO audit_logs (id, user_id, action, entity, entity_id, meta) VALUES ($1,$2,$3,$4,$5,$6)',
      [newId(), user?.id ?? null, action, entity, entityId, JSON.stringify(meta)],
    );
  } catch (err) {
    console.warn('[audit] could not write log:', err.message);
  }
}
