import fs from 'node:fs';
import path from 'node:path';

export const ALLOWED_ACTIONS = new Set([
  'ADD_KPI', 'UPDATE_KPI', 'UPDATE_KPI_MONTH', 'DELETE_KPI', 'CLEAR_MONTHLY',
  'ADD_AP', 'UPDATE_AP', 'DELETE_AP',
  'ADD_LOG', 'UPDATE_LOG', 'DELETE_LOG',
  'IMPORT_JSON', 'RESET_ALL',
  'LOGIN', 'LOGOUT', 'USER_CREATE', 'USER_UPDATE'
]);

export const ALLOWED_ENTITY_TYPES = new Set([
  'KPI', 'ActionPlan', 'TimelineLog', 'System', 'Auth', 'User'
]);

function formatBangkokDateKey(ts) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(ts));
}

function formatBangkokIso(ts) {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date(ts));
  return `${parts.replace(' ', 'T')}+07:00`;
}

function sanitizeText(value, maxLen) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

/**
 * Validate incoming activity log entry against SQLite CHECK constraints.
 * Returns { ok: true, value } or { ok: false, error }.
 */
export function validateActivityEntry(input) {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'รูปแบบข้อมูล log ไม่ถูกต้อง' };
  }

  const action = sanitizeText(input.action, 40);
  if (!ALLOWED_ACTIONS.has(action)) {
    return { ok: false, error: `action ไม่ถูกต้อง: ${action || '(ว่าง)'}` };
  }

  const entityType = sanitizeText(input.entityType ?? input.entity_type, 30);
  if (!ALLOWED_ENTITY_TYPES.has(entityType)) {
    return { ok: false, error: `entityType ไม่ถูกต้อง: ${entityType || '(ว่าง)'}` };
  }

  const authorName = sanitizeText(input.authorName ?? input.author_name ?? input.author, 120) || 'ผู้ใช้งาน';
  const entityIdRaw = sanitizeText(input.entityId ?? input.entity_id, 120);
  const detailRaw = sanitizeText(input.detail, 1000);
  const userIdRaw = sanitizeText(input.userId ?? input.user_id, 120);

  return {
    ok: true,
    value: {
      userId: userIdRaw || null,
      authorName,
      action,
      entityType,
      entityId: entityIdRaw || null,
      detail: detailRaw || null
    }
  };
}

function appendJsonl(logsDir, record) {
  if (!logsDir) return;
  fs.mkdirSync(logsDir, { recursive: true });
  const dateKey = formatBangkokDateKey(record.created_at);
  const filePath = path.join(logsDir, `activity-${dateKey}.jsonl`);
  const line = JSON.stringify({
    id: record.id,
    timestamp: formatBangkokIso(record.created_at),
    created_at: record.created_at,
    user_id: record.user_id,
    author_name: record.author_name,
    action: record.action,
    entity_type: record.entity_type,
    entity_id: record.entity_id,
    detail: record.detail
  });
  fs.appendFileSync(filePath, `${line}\n`, 'utf8');
}

/**
 * Record an activity log entry into SQLite `activity_logs` and mirror it
 * to a daily JSONL file under `logsDir` (when provided).
 */
export function recordActivityLog(db, entry, options = {}) {
  const validated = validateActivityEntry(entry);
  if (!validated.ok) {
    const err = new Error(validated.error);
    err.statusCode = 400;
    throw err;
  }

  const { userId, authorName, action, entityType, entityId, detail } = validated.value;
  const createdAt = Number.isFinite(entry.createdAt) ? Math.floor(entry.createdAt) : Date.now();

  const stmt = db.prepare(`
    INSERT INTO activity_logs (user_id, author_name, action, entity_type, entity_id, detail, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(userId, authorName, action, entityType, entityId, detail, createdAt);

  const record = {
    id: Number(result.lastInsertRowid),
    user_id: userId,
    author_name: authorName,
    action,
    entity_type: entityType,
    entity_id: entityId,
    detail,
    created_at: createdAt
  };

  if (options.logsDir) {
    try {
      appendJsonl(options.logsDir, record);
    } catch (fileErr) {
      console.error('Failed to mirror activity log to file:', fileErr);
    }
  }

  return record;
}

/**
 * Query paginated activity logs from SQLite `activity_logs`.
 */
export function listActivityLogs(db, filters = {}) {
  const limitRaw = Number.parseInt(filters.limit, 10);
  const offsetRaw = Number.parseInt(filters.offset, 10);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 200) : 50;
  const offset = Number.isFinite(offsetRaw) ? Math.max(offsetRaw, 0) : 0;

  const where = [];
  const params = [];

  if (filters.action && ALLOWED_ACTIONS.has(filters.action)) {
    where.push('action = ?');
    params.push(filters.action);
  }
  if (filters.entityType && ALLOWED_ENTITY_TYPES.has(filters.entityType)) {
    where.push('entity_type = ?');
    params.push(filters.entityType);
  }
  if (filters.author) {
    where.push('author_name LIKE ?');
    params.push(`%${String(filters.author).trim()}%`);
  }
  if (filters.search) {
    const q = `%${String(filters.search).trim()}%`;
    where.push('(author_name LIKE ? OR entity_id LIKE ? OR detail LIKE ? OR action LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS count FROM activity_logs ${whereSql}`).get(...params).count;
  const items = db
    .prepare(`
      SELECT id, user_id, author_name, action, entity_type, entity_id, detail, created_at
      FROM activity_logs
      ${whereSql}
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `)
    .all(...params, limit, offset);

  return { items, total, limit, offset };
}
