# แผนพัฒนาระบบ Backend — Medical Support Strategic Dashboard 2027

**Goal:** เปลี่ยนระบบติดตาม KPI และ Action Plan ฝ่ายสนับสนุนทางการแพทย์ จากการจัดเก็บใน `localStorage` ของเบราว์เซอร์ (และ sync เสริมผ่าน Google Apps Script) มาเป็นระบบ Backend ที่มีฐานข้อมูลกลาง, การยืนยันตัวตน, สิทธิ์ตามแผนก (RBAC), Audit Log และการสำรองข้อมูลที่เชื่อถือได้ โดยยังคงความสามารถของหน้าเว็บเดิมไว้ครบถ้วน

**Architecture (แนะนำ):** Static Frontend เดิม (`index.html`, `app.js`, `styles.css`, `lkm/`) ทำงานคู่กับ **Cloudflare Workers + D1 (SQLite)** ที่ให้บริการ REST API `/api/*` ภายใต้ origin เดียวกัน (ไม่มีปัญหา CORS) พร้อม **HttpOnly Session Cookie** และการเก็บ cache ใน `localStorage` เฉพาะกรณีเน็ตหลุด/โหลดเร็ว

**Tech Stack (แนะนำ):** Cloudflare Workers (TypeScript), Cloudflare D1 (SQLite), Hono (Router + Middleware), Zod (Validation), Vitest + Miniflare (API Tests)

---

## 1. สรุปสภาพปัจจุบัน (จากโค้ดจริง)

ปัจจุบันโปรเจกต์เป็น Pure Static Web App มีไฟล์หลักดังนี้:

- `index.html`, `app.js`, `styles.css`, `lkm/` (ยังไม่มี `package.json`, git repo, หรือ Backend server)
- ข้อมูลหลักเก็บใน `localStorage` ภายใต้คีย์ `med_support_dashboard_2027_v4` (`appData = { kpis: [], actionPlans: [] }`)
- ข้อมูลผู้ใช้เก็บใน `localStorage` ภายใต้คีย์ `med_support_profile_2027_v3` (`{ name, dept }`) — ยังไม่มี Login หรือการตรวจสิทธิ์จริง
- มีจุดแก้ไขข้อมูล (mutation sites) ที่เรียก `saveData()` และ `queueGSheet*` กระจายอยู่ใน `app.js` ได้แก่:
  - KPI: `saveKPIForm()`, `updateKPIMonth()`, `deleteKPI()`, `openClearMonthlyModal()`
  - Action Plan: `saveActionPlanForm()`, `quickUpdateAPStatus()`, `quickUpdateAPProgress()`, `deleteActionPlan()`
  - Timeline Log: `submitAPMonthlyLog()`, `deleteAPMonthlyLog()`
  - Bulk / Admin: `importAllJSON()`, `openResetModal()`
- Master Data ฝั่ง Frontend (`DEPARTMENTS`, `STRATEGIES`, `HOSPITAL_ALIGNMENT`) ยังเก็บเป็นค่าคงที่ใน `app.js`
- มีโค้ดเชื่อมต่อ Google Sheets (Apps Script `Code.gs`) อยู่ใน `app.js` บรรทัด ~4014–4870 (ซึ่งเพิ่งลบปุ่มสถานะ `gsheet-strip-badge` ออกจากแถบสถานะ)

---

## 2. ทางเลือก Stack Backend (กรุณายืนยันก่อนเริ่มพัฒนา)

| ทางเลือก                                                      | ข้อดี                                                                                                                        | ข้อจำกัด                                                                                        | เหมาะเมื่อ                                                                                                 |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **A. Cloudflare Workers + D1 (แนะนำ)**                     | Deploy หน้าเว็บ + API + DB ในที่เดียว, ไม่มี CORS, เร็ว, Free tier กว้าง, Schema SQL ชัดเจน | ต้องมีบัญชี Cloudflare; ข้อมูลอยู่นอกเครือข่ายภายใน รพ.         | ต้องการใช้งานออนไลน์หลายเครื่อง ดูแลรักษาง่าย ค่าใช้จ่ายต่ำ |
| **B. Node.js (Express/Hono) + PostgreSQL/SQLite**               | รันบน Server ภายในโรงพยาบาลได้ (On-Premise), คุมข้อมูลภายในองค์กร 100%                  | ต้องดูแลเครื่อง Server, HTTPS, Backup และ Restart เอง                              | นโยบาย รพ. ไม่อนุญาตให้เก็บข้อมูลบน Cloud ภายนอก                               |
| **C. Firebase (Firestore + Auth + Hosting)**                    | มีระบบ Auth สำเร็จรูป, Real-time listener ง่าย                                                                 | Query/Join แบบตารางซับซ้อนกว่า SQL, การตั้ง Security Rules ต้องระวัง | ต้องการ Real-time push และใช้งาน Auth สำเร็จรูป                                             |
| **D. Google Apps Script + Sheets (ต่อยอดของเดิม)** | ไม่ต้องมี Server เพิ่ม ผู้ใช้ดูตารางใน Sheet ได้ทันที                                        | ช้า, Lock/Concurrency จำกัด, ไม่มี RBAC จริงจัง, โดน CORS preflight              | ทีมมีแค่ไม่กี่คนและต้องการเก็บข้อมูลไว้ใน Google Sheets เป็นหลัก    |

> [!IMPORTANT]
> แผนด้านล่างอิงจาก **ทางเลือก A (Cloudflare Workers + D1)** เป็นหลัก แต่โครงสร้าง Database Schema และ REST API Contract สามารถนำไปใช้กับทางเลือก B (Node.js + SQLite/PostgreSQL) ได้แทบไม่ต้องเปลี่ยน

---

## 3. สถาปัตยกรรมระบบ

```mermaid
flowchart LR
    U["Browser (index.html + app.js + api.js)"] -->|"/api/* (HttpOnly Cookie)"| W["Cloudflare Worker (Hono API)"]
    U -->|"Static Assets"| A["Workers Static Assets"]
    W -->|"Validate (Zod) + RBAC"| S["Service Layer"]
    S -->|"Prepared SQL / Transaction"| D[("D1 Database (SQLite)")]
    S -->|"Audit Trail"| L[("activity_logs")]
    U -.->|"Read cache / offline fallback"| C["localStorage"]
    W -.->|"Optional Backup / Export"| G["Google Sheets / XLSX / JSON"]
```

### หลักการออกแบบสำคัญ

1. **Single Source of Truth:** ฐานข้อมูล D1 เป็นแหล่งข้อมูลหลักเพียงแห่งเดียว (`localStorage` ใช้เป็น cache เท่านั้น)
2. **Server-side Validation & Audit:** ทุกการแก้ไขต้องผ่าน Zod validation, ตรวจสิทธิ์ตามแผนก (`dept`), และบันทึก `activity_logs` ใน transaction เดียวกัน
3. **รักษา Data Contract เดิมของ Frontend:** API คืนค่า `monthly: (number | null)[12]` และโครงสร้าง `kpis` / `actionPlans` / `monthlyLogs` ตรงกับ `app.js` เดิม เพื่อลดความเสี่ยงตอนเชื่อมต่อ
4. **คง `evaluateKPI()` ให้ตรงกัน:** ใช้ค่าดิบ (`target`, `direction`, `agg`, `monthly`) จาก DB แล้วคำนวณ `ytd`/`status` ด้วยตรรกะเดียวกับ `evaluateKPI()` (รองรับ `higher`, `lower`, `zero` และ `sum`, `avg`, `latest`)

---

## 4. โครงสร้างฐานข้อมูล (Database Schema — SQLite / D1)

### 4.1 `users` (ผู้ใช้งานและสิทธิ์)

| คอลัมน์    | ชนิด                       | รายละเอียด                                                      |
| ----------------- | ------------------------------ | ------------------------------------------------------------------------- |
| `id`            | `TEXT PRIMARY KEY`           | เช่น `USR-...` (UUID)                                               |
| `username`      | `TEXT UNIQUE NOT NULL`       | ชื่อบัญชีเข้าสู่ระบบ                                  |
| `password_hash` | `TEXT NOT NULL`              | PBKDF2/scrypt hash + salt                                                 |
| `display_name`  | `TEXT NOT NULL`              | ชื่อที่แสดง (เช่น `ภก.ปริญญา เทพปัน`)      |
| `role`          | `TEXT NOT NULL`              | `admin` \| `dept_head` \| `viewer`                                  |
| `dept_code`     | `TEXT NOT NULL`              | `ALL` \| `DIV` \| `PHA` \| `LAB` \| `XRY` \| `PHT` \| `NUT` |
| `is_active`     | `INTEGER NOT NULL DEFAULT 1` | `1` เปิดใช้งาน / `0` ระงับ                             |
| `created_at`    | `INTEGER NOT NULL`           | Unix timestamp (ms)                                                       |
| `updated_at`    | `INTEGER NOT NULL`           | Unix timestamp (ms)                                                       |

### 4.2 `sessions`

| คอลัมน์ | ชนิด             | รายละเอียด                       |
| -------------- | -------------------- | ------------------------------------------ |
| `token_hash` | `TEXT PRIMARY KEY` | SHA-256 ของ opaque session token        |
| `user_id`    | `TEXT NOT NULL`    | FK → `users.id` (`ON DELETE CASCADE`) |
| `expires_at` | `INTEGER NOT NULL` | วันหมดอายุ (เช่น +7 วัน)  |
| `created_at` | `INTEGER NOT NULL` | Unix timestamp (ms)                        |

### 4.3 `kpis`

| คอลัมน์     | ชนิด                       | รายละเอียด                                                           |
| ------------------ | ------------------------------ | ------------------------------------------------------------------------------ |
| `id`             | `TEXT PRIMARY KEY`           | เช่น `KPI-173554...` หรือ `BSC-F1`                                 |
| `dept`           | `TEXT NOT NULL`              | `DIV` \| `PHA` \| `LAB` \| `XRY` \| `PHT` \| `NUT`                 |
| `bsc`            | `TEXT NOT NULL`              | `Financial` \| `Customer` \| `Internal Process` \| `Learning & Growth` |
| `name`           | `TEXT NOT NULL`              | ชื่อตัวชี้วัด                                                     |
| `target`         | `REAL NOT NULL DEFAULT 0`    | เป้าหมายประจำปี                                                 |
| `unit`           | `TEXT NOT NULL DEFAULT ''`   | หน่วยวัด                                                               |
| `direction`      | `TEXT NOT NULL`              | `higher` \| `lower` \| `zero`                                            |
| `agg`            | `TEXT NOT NULL`              | `avg` \| `sum` \| `latest`                                               |
| `weight`         | `REAL NOT NULL DEFAULT 0`    | น้ำหนักคะแนน                                                       |
| `baseline`       | `TEXT NOT NULL DEFAULT '-'`  | ปีฐาน 2569                                                                |
| `is_revenue`     | `INTEGER NOT NULL DEFAULT 0` | 0/1                                                                            |
| `is_cost_saving` | `INTEGER NOT NULL DEFAULT 0` | 0/1                                                                            |
| `sort_order`     | `INTEGER NOT NULL DEFAULT 0` | ลำดับการแสดงผล                                                   |
| `version`        | `INTEGER NOT NULL DEFAULT 1` | สำหรับ Optimistic Concurrency Control                                    |
| `created_at`     | `INTEGER NOT NULL`           | Unix timestamp (ms)                                                            |
| `updated_at`     | `INTEGER NOT NULL`           | Unix timestamp (ms)                                                            |

### 4.4 `kpi_monthly_values`

| คอลัมน์ | ชนิด                                     | รายละเอียด                                                                                       |
| -------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `kpi_id`     | `TEXT NOT NULL`                            | FK → `kpis.id` (`ON DELETE CASCADE`)                                                                  |
| `year_be`    | `INTEGER NOT NULL DEFAULT 2570`            | ปีงบประมาณ พ.ศ. (รองรับขยายปีถัดไป)                                           |
| `month_idx`  | `INTEGER NOT NULL`                         | `0..11` (ม.ค. – ธ.ค.)                                                                               |
| `value`      | `REAL`                                     | `NULL` = ยังไม่กรอก, `0` = กรอกศูนย์จริง (สำคัญกับ KPI แบบ `zero`) |
| `updated_by` | `TEXT`                                     | FK → `users.id`                                                                                         |
| `updated_at` | `INTEGER NOT NULL`                         | Unix timestamp (ms)                                                                                        |
| —             | `PRIMARY KEY (kpi_id, year_be, month_idx)` | ป้องกันข้อมูลเดือนซ้ำ                                                                 |

### 4.5 `action_plans`

| คอลัมน์ | ชนิด                                | รายละเอียด                                               |
| -------------- | --------------------------------------- | ------------------------------------------------------------------ |
| `id`         | `TEXT PRIMARY KEY`                    | เช่น `AP-173554...`                                          |
| `dept`       | `TEXT NOT NULL`                       | `DIV` \| `PHA` \| `LAB` \| `XRY` \| `PHT` \| `NUT`     |
| `strategy`   | `TEXT NOT NULL`                       | `S1`..`S6` (ตรงกับ `STRATEGIES`)                       |
| `title`      | `TEXT NOT NULL`                       | ชื่อโครงการ / Action Plan                               |
| `kr`         | `TEXT NOT NULL DEFAULT '-'`           | Key Result                                                         |
| `owner`      | `TEXT NOT NULL DEFAULT ''`            | ผู้รับผิดชอบ                                           |
| `quarter`    | `TEXT NOT NULL DEFAULT 'Q1-Q4'`       | ช่วงเวลา                                                   |
| `priority`   | `TEXT NOT NULL DEFAULT 'High'`        | `Critical` \| `High` \| `Medium` \| `Low`                  |
| `status`     | `TEXT NOT NULL DEFAULT 'Not Started'` | `Not Started` \| `In Progress` \| `At Risk` \| `Completed` |
| `progress`   | `INTEGER NOT NULL DEFAULT 0`          | `0..100`                                                         |
| `flagship`   | `INTEGER NOT NULL DEFAULT 0`          | 0/1                                                                |
| `is_it`      | `INTEGER NOT NULL DEFAULT 0`          | 0/1                                                                |
| `notes`      | `TEXT NOT NULL DEFAULT ''`            | หมายเหตุล่าสุด                                       |
| `year_be`    | `INTEGER NOT NULL DEFAULT 2570`       | ปีงบประมาณ พ.ศ.                                        |
| `version`    | `INTEGER NOT NULL DEFAULT 1`          | สำหรับ Optimistic Concurrency Control                        |
| `created_at` | `INTEGER NOT NULL`                    | Unix timestamp (ms)                                                |
| `updated_at` | `INTEGER NOT NULL`                    | Unix timestamp (ms)                                                |

### 4.6 `timeline_logs`

| คอลัมน์     | ชนิด             | รายละเอียด                              |
| ------------------ | -------------------- | ------------------------------------------------- |
| `id`             | `TEXT PRIMARY KEY` | เช่น `LOG-...`                              |
| `ap_id`          | `TEXT NOT NULL`    | FK → `action_plans.id` (`ON DELETE CASCADE`) |
| `month`          | `INTEGER NOT NULL` | `0..11`                                         |
| `log_date`       | `TEXT NOT NULL`    | รูปแบบ `YYYY-MM-DD`                       |
| `status`         | `TEXT NOT NULL`    | สถานะ ณ วันที่บันทึก            |
| `progress`       | `INTEGER NOT NULL` | `0..100`                                        |
| `author`         | `TEXT NOT NULL`    | ชื่อผู้บันทึก                        |
| `author_user_id` | `TEXT`             | FK → `users.id`                                |
| `note`           | `TEXT NOT NULL`    | รายละเอียดความคืบหน้า        |
| `created_at`     | `INTEGER NOT NULL` | Unix timestamp (ms)                               |
| `updated_at`     | `INTEGER NOT NULL` | Unix timestamp (ms)                               |

### 4.7 `activity_logs` (Audit Trail)

| คอลัมน์  | ชนิด                              | รายละเอียด                                                                                                                                                                                                               |
| --------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `INTEGER PRIMARY KEY AUTOINCREMENT` | ลำดับ                                                                                                                                                                                                                         |
| `user_id`     | `TEXT`                              | FK → `users.id`                                                                                                                                                                                                                 |
| `author_name` | `TEXT NOT NULL`                     | ชื่อผู้ดำเนินการ ณ เวลานั้น                                                                                                                                                                               |
| `action`      | `TEXT NOT NULL`                     | `ADD_KPI`, `UPDATE_KPI`, `UPDATE_KPI_MONTH`, `DELETE_KPI`, `CLEAR_MONTHLY`, `ADD_AP`, `UPDATE_AP`, `DELETE_AP`, `ADD_LOG`, `UPDATE_LOG`, `DELETE_LOG`, `IMPORT_JSON`, `RESET_ALL`, `LOGIN`, `LOGOUT` |
| `entity_type` | `TEXT NOT NULL`                     | `KPI` \| `ActionPlan` \| `TimelineLog` \| `System` \| `Auth`                                                                                                                                                             |
| `entity_id`   | `TEXT`                              | รหัสข้อมูล                                                                                                                                                                                                               |
| `detail`      | `TEXT`                              | รายละเอียดการเปลี่ยนแปลง                                                                                                                                                                                   |
| `created_at`  | `INTEGER NOT NULL`                  | Unix timestamp (ms)                                                                                                                                                                                                                |

> **Indexes ที่ต้องสร้าง:**
>
> - `idx_kpis_dept` ON `kpis(dept)`
> - `idx_kpi_monthly_year` ON `kpi_monthly_values(year_be, kpi_id)`
> - `idx_ap_dept_year` ON `action_plans(year_be, dept)`
> - `idx_tl_ap_month` ON `timeline_logs(ap_id, month, log_date)`
> - `idx_activity_created` ON `activity_logs(created_at DESC)`

---

## 5. สิทธิ์การใช้งาน (Authentication & RBAC)

| Role                                          | ดู Dashboard / KPI / AP                                      | เพิ่ม/แก้/ลบ KPI & AP             | กรอกตัวเลขรายเดือน & Timeline | จัดการผู้ใช้ / Import JSON / Reset ทั้งระบบ |
| --------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| `admin` (ระดับฝ่าย/ผู้ดูแล) | ทุกแผนก                                                 | ทุกแผนก                              | ทุกแผนก                                  | ได้                                                          |
| `dept_head` (หัวหน้าแผนก)        | ทุกแผนก (เพื่อเปรียบเทียบ/ภาพรวม) | เฉพาะ `dept_code` ของตัวเอง | เฉพาะ `dept_code` ของตัวเอง     | ไม่ได้                                                    |
| `viewer` (ผู้บริหาร/ผู้ชม)    | ทุกแผนก                                                 | ไม่ได้                                | ไม่ได้                                    | ไม่ได้                                                    |

### แนวทางความปลอดภัย

- รหัสผ่านเข้ารหัสด้วย `PBKDF2-SHA256` (Web Crypto API รองรับใน Cloudflare Workers โดยไม่ต้องพึ่ง native module) พร้อม random salt ต่อผู้ใช้
- Session token ส่งผ่าน cookie: `HttpOnly; Secure; SameSite=Lax; Path=/` (เก็บเฉพาะ `SHA-256` hash ใน DB)
- ตรวจสิทธิ์ฝั่ง Server ทุก endpoint ที่แก้ไขข้อมูล (ห้ามเชื่อ `dept` หรือ `author` จาก body อย่างเดียว)
- ตรวจ Origin/CSRF header สำหรับคำขอ `POST`/`PUT`/`PATCH`/`DELETE`
- Rate limit ขั้นพื้นฐานสำหรับ `POST /api/auth/login`

---

## 6. REST API Contract

ทุก response ใช้รูปแบบมาตรฐาน:

- สำเร็จ: `{ "ok": true, "data": ... }`
- ผิดพลาด: `{ "ok": false, "error": { "code": "STRING_CODE", "message": "ข้อความภาษาไทย" } }`

| Method & Path                                  | สิทธิ์              | หน้าที่ & Request/Response หลัก                                                                                       |
| ---------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`                            | Public                    | ตรวจสอบสถานะ Worker และ D1 connection                                                                             |
| `POST /api/auth/login`                       | Public                    | `{ username, password }` → ตั้ง cookie + คืน `{ user }`                                                              |
| `POST /api/auth/logout`                      | Auth                      | ลบ session ใน DB + เคลียร์ cookie                                                                                     |
| `GET /api/auth/me`                           | Auth                      | คืนข้อมูล `{ user: { id, username, displayName, role, deptCode } }`                                                   |
| `GET /api/bootstrap?year=2570`               | Auth                      | โหลด `{ year, kpis, actionPlans, updatedAt }` ครั้งเดียวตอนเปิดหน้าเว็บ                           |
| `GET /api/kpis?year=2570&dept=ALL`           | Auth                      | รายการ KPI พร้อม `monthly: (number\|null)[12]`                                                                       |
| `POST /api/kpis`                             | `admin`, `dept_head`* | สร้าง KPI ใหม่ (คืน KPI ที่บันทึก + `version: 1`)                                                         |
| `PUT /api/kpis/:id`                          | `admin`, `dept_head`* | แก้ไขคุณสมบัติ KPI (ตรวจ `version` ถ้าส่งมา; คืน `409` ถ้าชนกัน)                        |
| `DELETE /api/kpis/:id`                       | `admin`, `dept_head`* | ลบ KPI (cascade ลบ `kpi_monthly_values`)                                                                                   |
| `PUT /api/kpis/:id/monthly/:monthIdx`        | `admin`, `dept_head`* | `{ year, value: number \| null }` — บันทึกเฉพาะเซลล์เดียว (เร็วและไม่ทับเดือนอื่น)  |
| `POST /api/kpis/clear-monthly`               | `admin`, `dept_head`* | `{ year, dept }` — ล้างตัวเลข ม.ค.–ธ.ค. ของแผนก (ไม่ลบชื่อ KPI/เป้า)                       |
| `GET /api/action-plans?year=2570&dept=ALL`   | Auth                      | รายการ Action Plan พร้อม `monthlyLogs[]`                                                                            |
| `POST /api/action-plans`                     | `admin`, `dept_head`* | สร้าง Action Plan (+ log เริ่มต้นถ้ามี)                                                                        |
| `PUT /api/action-plans/:id`                  | `admin`, `dept_head`* | แก้ไข Action Plan (ตรวจ `version`)                                                                                    |
| `PATCH /api/action-plans/:id/status`         | `admin`, `dept_head`* | `{ status, progress }` — ตรงกับ `quickUpdateAPStatus()`                                                               |
| `PATCH /api/action-plans/:id/progress`       | `admin`, `dept_head`* | `{ progress, status }` — ตรงกับ `quickUpdateAPProgress()`                                                             |
| `DELETE /api/action-plans/:id`               | `admin`, `dept_head`* | ลบ Action Plan (cascade ลบ `timeline_logs`)                                                                                |
| `POST /api/action-plans/:apId/logs`          | `admin`, `dept_head`* | เพิ่ม Timeline Log + sync `status`/`progress`/`notes` ของ AP ใน transaction เดียว                           |
| `PUT /api/action-plans/:apId/logs/:logId`    | `admin`, `dept_head`* | แก้ไข Timeline Log + sync AP                                                                                                |
| `DELETE /api/action-plans/:apId/logs/:logId` | `admin`, `dept_head`* | ลบ Timeline Log + sync AP                                                                                                      |
| `POST /api/import/json`                      | `admin`                 | นำเข้า `{ year, kpis, actionPlans }` ทั้งชุดแบบ transaction (rollback ถ้าข้อมูลไม่ผ่าน schema) |
| `POST /api/reset`                            | `admin`                 | ล้างข้อมูลปีที่ระบุแบบ transaction + บันทึก `activity_logs`                                        |
| `GET /api/activity-logs?limit=50&cursor=...` | `admin`, `dept_head`  | ดูประวัติการแก้ไข (หัวหน้าแผนกเห็นเฉพาะแผนกตน)                                        |
| `GET /api/users`                             | `admin`                 | รายชื่อผู้ใช้ทั้งหมด (ไม่คืน `password_hash`)                                                        |
| `POST /api/users`                            | `admin`                 | สร้างผู้ใช้ใหม่                                                                                                   |
| `PATCH /api/users/:id`                       | `admin`                 | แก้ไขชื่อ, role, `dept_code`, รีเซ็ตรหัสผ่าน, เปิด/ปิดการใช้งาน                         |

`* dept_head` ทำได้เฉพาะข้อมูลที่ `dept === user.deptCode` เท่านั้น (นอกเหนือจากนี้คืน `403 FORBIDDEN`)

---

## 7. กรณีขอบและจุดเสี่ยงที่ต้องป้องกัน (Review Focus)

1. **`0` กับ `null` ต้องไม่สับสน:** KPI ประเภท `zero` (เช่น แพ้ยาซ้ำ 0 ครั้ง) ต้องบันทึก `0` เป็น "ผ่านเป้า (สีเขียว)" ส่วน `null` คือ "ยังไม่ได้กรอก (รอข้อมูล)" — ห้ามใช้ `val || null` เด็ดขาด
2. **การแก้ไขพร้อมกัน (Concurrent Edit):** เมื่อผู้ใช้ A และ B แก้ไข KPI เดียวกันคนละเดือน การใช้ `PUT /api/kpis/:id/monthly/:monthIdx` แบบเซลล์เดียวช่วยไม่ให้ค่าเดือนอื่นทับกัน; ส่วนการแก้คุณสมบัติ KPI/AP ใช้ `version` ตรวจชนและคืน `409 Conflict`
3. **ข้ามสิทธิ์แผนก (Cross-Dept Write):** ถ้า `dept_head` ของแผนก `PHA` ยิง API แก้ไข KPI ของ `LAB` (หรือส่ง `dept: "LAB"` ใน body ตอนสร้างใหม่) Backend ต้องคืน `403` เสมอ
4. **Import JSON / Reset แบบอะตอมมิก (Atomic Transaction):** หากไฟล์ JSON มี 1 รายการเสีย ฐานข้อมูลต้องไม่ถูกลบข้อมูลเก่าทิ้ง — ต้อง Validate ทั้งไฟล์ด้วย Zod ก่อน แล้วจึงรัน `db.batch()` ใน transaction เดียว
5. **Session หมดอายุระหว่างกรอกข้อมูล:** หาก API คืน `401` ระหว่างกรอก KPI ในตาราง หน้าเว็บต้องแจ้งเตือนชัดเจน เก็บค่าที่ผู้ใช้กำลังพิมพ์ไว้ใน buffer ชั่วคราว และเปิดหน้า Login โดยไม่ทำข้อมูลที่เพิ่งกรอกสูญหาย

---

## 8. โครงสร้างไฟล์เป้าหมาย

```text
medical-support-dashboard/
├── index.html                  # Frontend เดิม (+ Login modal, ปรับ header status badge)
├── styles.css                  # CSS เดิม
├── app.js                      # เปลี่ยนจุดบันทึก/โหลดให้เรียก window.API
├── api.js                      # API client กลาง (fetch, auth, retry/error handling)
├── lkm/                        # รูปภาพ/โลโก้เดิม
├── wrangler.jsonc              # Config Cloudflare Workers + D1 + Static Assets
├── package.json                # scripts: dev, build, test, db:migrate:*
├── tsconfig.json
├── migrations/
│   ├── 0001_initial_schema.sql # ตาราง + indexes ตามหัวข้อ 4
│   └── 0002_seed_admin.sql     # seed admin เริ่มต้น (เปลี่ยนรหัสผ่านทันทีหลังติดตั้ง)
├── src/
│   ├── index.ts                # Hono entrypoint + route mounting + error handler
│   ├── types.ts                # Env bindings, User, DTO types
│   ├── db/
│   │   ├── kpis.ts             # Queries สำหรับ kpis & kpi_monthly_values
│   │   ├── actionPlans.ts      # Queries สำหรับ action_plans & timeline_logs
│   │   ├── users.ts            # Queries สำหรับ users & sessions
│   │   └── activityLogs.ts     # Audit log helper
│   ├── lib/
│   │   ├── auth.ts             # PBKDF2 hashing, session token, cookie helpers
│   │   ├── rbac.ts             # assertRole / assertDeptAccess
│   │   ├── validation.ts       # Zod schemas สำหรับทุก request body
│   │   └── response.ts         # ok() / fail() helpers
│   └── routes/
│       ├── auth.ts
│       ├── bootstrap.ts
│       ├── kpis.ts
│       ├── actionPlans.ts
│       ├── admin.ts            # import, reset, activity-logs, users
│       └── health.ts
└── tests/
    ├── auth-rbac.test.ts
    ├── kpis.test.ts
    ├── actionPlans.test.ts
    └── import-reset.test.ts
```

---

## 9. ลำดับขั้นตอนการพัฒนา (Phased Tasks)

### Phase 1: Project Setup & Database Schema

- [ ] สร้าง `package.json`, `tsconfig.json`, `wrangler.jsonc` พร้อมติดตั้ง `hono`, `zod`, `vitest`, `@cloudflare/workers-types`
- [ ] สร้าง `migrations/0001_initial_schema.sql` ตาม Schema หัวข้อ 4 และทดสอบ migrate บน D1 local
- [ ] สร้าง `src/lib/response.ts`, `src/lib/validation.ts` และ `src/routes/health.ts`
- [ ] **ตรวจสอบ:** `npx wrangler d1 migrations apply DB --local` ผ่าน และ `GET /api/health` คืน `{ ok: true }`

### Phase 2: Authentication & RBAC

- [ ] สร้าง `src/lib/auth.ts` (PBKDF2 password hash/verify + session token hashing + HttpOnly cookie)
- [ ] สร้าง `src/lib/rbac.ts` (`requireAuth`, `requireRole`, `requireDeptWrite`)
- [ ] สร้าง `src/routes/auth.ts` (`login`, `logout`, `me`) และ `src/routes/admin.ts` (จัดการ `users`)
- [ ] เขียนสคริปต์/คำสั่งสร้าง Admin คนแรก (ไม่ commit รหัสผ่านจริงลง repo)
- [ ] เขียนและรัน `tests/auth-rbac.test.ts` (login สำเร็จ/รหัสผิด/401 ไม่มี cookie/403 ข้ามแผนก)

### Phase 3: KPI API & Monthly Values

- [ ] สร้าง `src/db/kpis.ts` และ `src/routes/kpis.ts` (`GET`, `POST`, `PUT`, `DELETE`, `PUT monthly/:monthIdx`, `POST clear-monthly`)
- [ ] บันทึก `activity_logs` ทุก mutation ใน `db.batch()`
- [ ] เขียนและรัน `tests/kpis.test.ts` (ครอบคลุม `0` vs `null`, `409` version conflict, `403` ข้ามแผนก, `clear-monthly` ไม่ลบชื่อ KPI)

### Phase 4: Action Plan & Timeline Log API

- [ ] สร้าง `src/db/actionPlans.ts` และ `src/routes/actionPlans.ts` (`GET`, `POST`, `PUT`, `PATCH status/progress`, `DELETE`, และ CRUD `logs`)
- [ ] ทำ server-side sync สถานะ/ความคืบหน้าล่าสุดของ Action Plan จาก `timeline_logs` (ให้ผลตรงกับ `syncActionPlanFromLogs()` ใน `app.js`)
- [ ] เขียนและรัน `tests/actionPlans.test.ts` (cascade delete, log sync, RBAC ตามแผนก)

### Phase 5: Bootstrap, Import/Reset & Activity Logs

- [ ] สร้าง `src/routes/bootstrap.ts` (`GET /api/bootstrap?year=2570`)
- [ ] เพิ่ม `POST /api/import/json`, `POST /api/reset` (atomic transaction) และ `GET /api/activity-logs`
- [ ] เขียนและรัน `tests/import-reset.test.ts` (พิสูจน์ว่าถ้าไฟล์ JSON เสีย 1 รายการ ข้อมูลเดิมใน DB จะไม่ถูกลบ)

### Phase 6: เชื่อมต่อ Frontend (`api.js` + `app.js` + `index.html`)

- [ ] สร้าง `api.js` ห่อ `fetch` จัดการ `401` (แจ้งเตือน + เปิด Login modal), `409` (แจ้งเตือนให้โหลดใหม่), `403` (แจ้งไม่มีสิทธิ์)
- [ ] เพิ่ม Login modal และปรับ modal โปรไฟล์ผู้ใช้ให้แสดงข้อมูลจาก `/api/auth/me` (พร้อมปุ่มออกจากระบบ)
- [ ] เปลี่ยนจุดเรียก `saveData()` + `queueGSheet*` ใน `app.js` (บรรทัด ~3013, 3079, 3085, 3098, 3119, 3584, 3598, 3635, 3655, 3763, 3776, 3981, 4002) ให้บันทึกผ่าน `api.js` พร้อม debounce เฉพาะช่องกรอกตัวเลขรายเดือน/slider
- [ ] ปรับแถบสถานะ `save-status-text` ให้แสดงสถานะจริงของ Backend (กำลังบันทึก / บันทึกขึ้นเซิร์ฟเวอร์แล้ว / ออฟไลน์)
- [ ] เพิ่มตัวเลือก: **ย้าย Google Sheets** เป็นแค่ปุ่ม "Export ไปยัง Google Sheets / Excel" หรือเก็บไว้เป็น backup ตามการตัดสินใจด้านล่าง
- [ ] ทดสอบ End-to-End ในเบราว์เซอร์ (Login, เพิ่ม/แก้/ลบ KPI & AP, กรอก `0` และล้างค่า, Refresh หน้าแล้วข้อมูลยังอยู่, ทดสอบบัญชี `dept_head` ข้ามแผนก)

### Phase 7: Deployment & Backup

- [ ] ตั้งค่า `wrangler.jsonc` สำหรับ production, สร้าง D1 production DB และรัน migrations
- [ ] ตั้งค่า `SESSION_SECRET` / secret ผ่าน Wrangler secrets
- [ ] ตั้งเวลา Backup อัตโนมัติ (เช่น `wrangler d1 export` หรือส่งออก JSON รายสัปดาห์)
- [ ] เตรียมคู่มือผู้ดูแลระบบ (เพิ่ม/ปิดบัญชีผู้ใช้, รีเซ็ตรหัสผ่าน, กู้คืนข้อมูลจาก backup)

---

## 10. ข้อคำถามที่ต้องยืนยันก่อนเริ่มเขียนโค้ด

1. **เลือก Stack:** ยืนยันใช้ **Cloudflare Workers + D1** หรือต้องการรันบน **Server ภายใน รพ. (Node.js + SQLite/PostgreSQL)** หรือ **Firebase**?
2. **ระบบ Login & สิทธิ์:** ต้องการใช้บัญชีแยกตามผู้ใช้ + บทบาท (`admin`, `dept_head`, `viewer`) ตั้งแต่เฟสแรกเลยหรือไม่? (หรือเริ่มจากรหัสผ่านกลางฝ่ายก่อน?)
3. **Google Sheets (`Code.gs` / `modal-gsheet-sync`):** ต้องการ **ถอดออกทั้งหมด** (เหลือแค่ Export `.xlsx`/`.json`), หรือ **คงไว้เป็นระบบสำรอง/ส่งออกทางเดียว**?
4. **ข้อมูลตั้งต้น:** ต้องการให้ Backend เริ่มจาก **ฐานข้อมูลว่างเปล่า** (เหมือน `getDefaultData()` ปัจจุบัน) หรือมีไฟล์ JSON/Excel ที่ต้องการนำเข้าตอน seed?
5. **การรองรับหลายปีงบประมาณ:** ต้องการเผื่อตัวกรองปี พ.ศ. (เช่น `2570`, `2571`) ในหน้าเว็บด้วย หรือล็อกไว้ที่ `2570` ก่อน?
