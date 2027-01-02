import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { recordActivityLog, listActivityLogs } from './server/logger.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '127.0.0.1';
const DB_PATH = path.resolve(process.env.DB_PATH || path.join(__dirname, 'data', 'dashboard.sqlite'));
const LOGS_DIR = path.resolve(process.env.LOGS_DIR || path.join(__dirname, 'logs'));
const SCHEMA_PATH = path.join(__dirname, 'migrations', '0001_initial_schema.sql');
const MAX_BODY_BYTES = 64 * 1024;

const ALLOWED_STATIC_FILES = new Set([
  '/index.html',
  '/app.js',
  '/kpi-core.js',
  '/kpi-entry.html',
  '/styles.css'
]);
const ALLOWED_STATIC_PREFIXES = ['/lkm/'];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8'
};

function openDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  const hasLogsTable = db
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'activity_logs'")
    .get();
  if (!hasLogsTable && fs.existsSync(SCHEMA_PATH)) {
    db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  }
  return db;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error('Payload ใหญ่เกินกำหนด');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        const err = new Error('JSON ไม่ถูกต้อง');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function isAllowedStaticPath(pathname) {
  if (ALLOWED_STATIC_FILES.has(pathname)) return true;
  if (ALLOWED_STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    const resolved = path.resolve(__dirname, `.${pathname}`);
    const prefixDir = path.resolve(__dirname, 'lkm') + path.sep;
    return resolved.startsWith(prefixDir);
  }
  return false;
}

const STATIC_ALIASES = {
  '/': '/index.html',
  '/kpi-entry': '/kpi-entry.html',
  '/favicon.ico': '/lkm/favicon.ico'
};

function serveStaticFile(req, res, pathname) {
  const targetPath = Object.hasOwn(STATIC_ALIASES, pathname) ? STATIC_ALIASES[pathname] : pathname;
  if (!isAllowedStaticPath(targetPath)) {
    sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'ไม่พบทรัพยากรที่ร้องขอ' } });
    return;
  }

  const absPath = path.resolve(__dirname, `.${targetPath}`);
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'ไม่พบไฟล์ที่ร้องขอ' } });
    return;
  }

  const ext = path.extname(absPath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(absPath).pipe(res);
}

export function createServer({ dbPath = DB_PATH, logsDir = LOGS_DIR } = {}) {
  const db = openDatabase(dbPath);
  fs.mkdirSync(logsDir, { recursive: true });

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(url.pathname);

      if (pathname === '/api/health' && req.method === 'GET') {
        const logCount = db.prepare('SELECT COUNT(*) AS count FROM activity_logs').get().count;
        sendJson(res, 200, { ok: true, data: { db: 'sqlite', logCount } });
        return;
      }

      if (pathname === '/api/activity-logs' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const record = recordActivityLog(db, body, { logsDir });
        sendJson(res, 201, { ok: true, data: record });
        return;
      }

      if (pathname === '/api/activity-logs' && req.method === 'GET') {
        const result = listActivityLogs(db, {
          limit: url.searchParams.get('limit'),
          offset: url.searchParams.get('offset'),
          action: url.searchParams.get('action'),
          entityType: url.searchParams.get('entityType'),
          author: url.searchParams.get('author'),
          search: url.searchParams.get('search')
        });
        sendJson(res, 200, { ok: true, data: result });
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ API endpoint ที่ร้องขอ' } });
        return;
      }

      if (req.method === 'GET' || req.method === 'HEAD') {
        if (pathname === '/kpi-entry/') {
          res.writeHead(301, {
            Location: `/kpi-entry${url.search}`,
            'Cache-Control': 'no-cache'
          });
          res.end();
          return;
        }
        serveStaticFile(req, res, pathname);
        return;
      }

      sendJson(res, 405, { ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'ไม่อนุญาต HTTP method นี้' } });
    } catch (err) {
      const status = err.statusCode || 500;
      if (status >= 500) console.error('Server error:', err);
      sendJson(res, status, {
        ok: false,
        error: {
          code: status === 400 ? 'BAD_REQUEST' : status === 413 ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR',
          message: err.message || 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์'
        }
      });
    }
  });

  server.on('close', () => {
    try { db.close(); } catch {}
  });

  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const server = createServer();
  server.listen(PORT, HOST, () => {
    console.log(`Medical Support Dashboard server listening on http://${HOST}:${PORT}`);
    console.log(`SQLite DB: ${DB_PATH}`);
    console.log(`Activity logs dir: ${LOGS_DIR}`);
  });
}
