import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const defaultDbPath = path.join(rootDir, 'data', 'dashboard.sqlite');
const dbPath = path.resolve(process.argv[2] || defaultDbPath);
const migrationsDir = path.join(rootDir, 'migrations');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
try {
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );
  `);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const isApplied = db.prepare('SELECT 1 FROM _migrations WHERE name = ?');
  const markApplied = db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)');

  let appliedCount = 0;
  for (const file of files) {
    if (isApplied.get(file)) {
      console.log(`skip   ${file} (already applied)`);
      continue;
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    db.exec('BEGIN;');
    try {
      db.exec(sql);
      markApplied.run(file, Date.now());
      db.exec('COMMIT;');
      appliedCount++;
      console.log(`apply  ${file}`);
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }

  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name;")
    .all()
    .map((r) => r.name);

  console.log(`\nSQLite DB ready: ${dbPath}`);
  console.log(`Applied migrations: ${appliedCount}`);
  console.log(`Tables (${tables.length}): ${tables.join(', ')}`);
} finally {
  db.close();
}
