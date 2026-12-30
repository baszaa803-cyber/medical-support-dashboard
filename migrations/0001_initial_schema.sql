-- =========================================================================
-- Medical Support Strategic Dashboard 2027 — Initial SQLite Schema
-- Compatible with local SQLite 3 (WAL + FK) and Cloudflare D1
-- =========================================================================

PRAGMA foreign_keys = ON;

-- 1. ผู้ใช้งานและสิทธิ์ (Users & RBAC)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'dept_head', 'viewer')),
  dept_code TEXT NOT NULL CHECK (dept_code IN ('ALL', 'DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 2. เซสชันการเข้าสู่ระบบ (Sessions — เก็บเฉพาะ SHA-256 hash ของ token)
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. ตัวชี้วัด KPI หลัก
CREATE TABLE IF NOT EXISTS kpis (
  id TEXT PRIMARY KEY,
  dept TEXT NOT NULL CHECK (dept IN ('DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT')),
  bsc TEXT NOT NULL CHECK (bsc IN ('Financial', 'Customer', 'Internal Process', 'Learning & Growth')),
  name TEXT NOT NULL,
  target REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT '',
  direction TEXT NOT NULL DEFAULT 'higher' CHECK (direction IN ('higher', 'lower', 'zero')),
  agg TEXT NOT NULL DEFAULT 'avg' CHECK (agg IN ('avg', 'sum', 'latest')),
  weight REAL NOT NULL DEFAULT 0,
  baseline TEXT NOT NULL DEFAULT '-',
  is_revenue INTEGER NOT NULL DEFAULT 0 CHECK (is_revenue IN (0, 1)),
  is_cost_saving INTEGER NOT NULL DEFAULT 0 CHECK (is_cost_saving IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 4. ตัวเลข KPI รายเดือน (แยก NULL = ยังไม่กรอก ออกจาก 0 = กรอกศูนย์จริง)
CREATE TABLE IF NOT EXISTS kpi_monthly_values (
  kpi_id TEXT NOT NULL,
  year_be INTEGER NOT NULL DEFAULT 2570,
  month_idx INTEGER NOT NULL CHECK (month_idx BETWEEN 0 AND 11),
  value REAL,
  updated_by TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (kpi_id, year_be, month_idx),
  FOREIGN KEY (kpi_id) REFERENCES kpis(id) ON DELETE CASCADE,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 5. แผนงาน (Action Plans)
CREATE TABLE IF NOT EXISTS action_plans (
  id TEXT PRIMARY KEY,
  dept TEXT NOT NULL CHECK (dept IN ('DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT')),
  strategy TEXT NOT NULL DEFAULT 'S1' CHECK (strategy IN ('S1', 'S2', 'S3', 'S4', 'S5', 'S6')),
  title TEXT NOT NULL,
  kr TEXT NOT NULL DEFAULT '-',
  owner TEXT NOT NULL DEFAULT '',
  quarter TEXT NOT NULL DEFAULT 'Q1-Q4',
  priority TEXT NOT NULL DEFAULT 'High' CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  status TEXT NOT NULL DEFAULT 'Not Started' CHECK (status IN ('Not Started', 'In Progress', 'At Risk', 'Completed')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  flagship INTEGER NOT NULL DEFAULT 0 CHECK (flagship IN (0, 1)),
  is_it INTEGER NOT NULL DEFAULT 0 CHECK (is_it IN (0, 1)),
  notes TEXT NOT NULL DEFAULT '',
  year_be INTEGER NOT NULL DEFAULT 2570,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 6. ประวัติความคืบหน้ารายเดือน (Timeline Logs)
CREATE TABLE IF NOT EXISTS timeline_logs (
  id TEXT PRIMARY KEY,
  ap_id TEXT NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 0 AND 11),
  log_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Not Started', 'In Progress', 'At Risk', 'Completed')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  author TEXT NOT NULL DEFAULT '',
  author_user_id TEXT,
  note TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (ap_id) REFERENCES action_plans(id) ON DELETE CASCADE,
  FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 7. ประวัติการทำงานของระบบ (Audit / Activity Logs)
CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  author_name TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN (
    'ADD_KPI', 'UPDATE_KPI', 'UPDATE_KPI_MONTH', 'DELETE_KPI', 'CLEAR_MONTHLY',
    'ADD_AP', 'UPDATE_AP', 'DELETE_AP',
    'ADD_LOG', 'UPDATE_LOG', 'DELETE_LOG',
    'IMPORT_JSON', 'RESET_ALL',
    'LOGIN', 'LOGOUT', 'USER_CREATE', 'USER_UPDATE'
  )),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('KPI', 'ActionPlan', 'TimelineLog', 'System', 'Auth', 'User')),
  entity_id TEXT,
  detail TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Indexes สำหรับการค้นหาและกรองที่ใช้งานบ่อย
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_kpis_dept ON kpis(dept);
CREATE INDEX IF NOT EXISTS idx_kpi_monthly_year ON kpi_monthly_values(year_be, kpi_id);
CREATE INDEX IF NOT EXISTS idx_ap_dept_year ON action_plans(year_be, dept);
CREATE INDEX IF NOT EXISTS idx_tl_ap_month ON timeline_logs(ap_id, month, log_date);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
