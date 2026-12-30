'use strict';

/* =========================================================================
   ส่วนกลางที่ index.html (app.js) และ kpi-entry.html ใช้ร่วมกัน
   ข้อมูลตั้งต้น การอ่านข้อมูล การตรวจค่าผิดปกติ และการคำนวณผล KPI
   ต้องโหลดก่อน app.js เสมอ
========================================================================= */
const STORAGE_KEY = 'med_support_dashboard_2027_v4';
const SEED_KEY = 'med_support_kpi_seed_2570_v1';
const LEGACY_ENTRY_KEY = 'med_support_kpi_entry_2570_v1';       // ข้อมูลของ kpi-entry.html รุ่นเดิม (อ่านอย่างเดียว ไม่ลบ)
const LEGACY_MERGED_KEY = 'med_support_kpi_entry_merged_v1';
const GSHEET_CONFIG_KEY = 'med_support_gsheet_config_v1';
const GSHEET_DIRTY_KEY = 'med_support_gsheet_unsynced_v1';      // มีการแก้ไขในเครื่องที่ยังไม่ขึ้น Google Sheet
const PLAN_YEAR = 2027;
const DEPT_CODES = ['DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT'];

/* KPI ตั้งต้นปี 2570 จำนวน 47 รายการ */
const SEED_KPIS = [
  {"id": "BSC-F1", "dept": "DIV", "bsc": "Financial", "name": "ลดต้นทุนที่ควบคุมได้ตามแผน (ระดับฝ่าย)", "target": 100, "unit": "%", "direction": "higher", "agg": "avg", "weight": 12, "baseline": "เริ่มวัดผล", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-F2", "dept": "DIV", "bsc": "Financial", "name": "รายได้จาก 9 โครงการบริการตามแผน", "target": 4000000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 10, "baseline": "2,323,660 (4 แผนก)", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-F3", "dept": "DIV", "bsc": "Financial", "name": "ลดของหมดอายุตามแผน (แผนกที่เกี่ยวข้อง)", "target": 100, "unit": "%", "direction": "higher", "agg": "avg", "weight": 8, "baseline": "ยา 67,058 บ.", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-C1", "dept": "DIV", "bsc": "Customer", "name": "ความพึงพอใจผู้รับบริการภายนอก", "target": 95, "unit": "%", "direction": "higher", "agg": "avg", "weight": 8, "baseline": ">90% (รพ.)", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-C2", "dept": "DIV", "bsc": "Customer", "name": "ความพึงพอใจหน่วยงานภายใน", "target": 90, "unit": "%", "direction": "higher", "agg": "avg", "weight": 5, "baseline": "88%", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-C3", "dept": "DIV", "bsc": "Customer", "name": "จัดการข้อร้องเรียนภายในเวลาที่กำหนด", "target": 100, "unit": "%", "direction": "higher", "agg": "avg", "weight": 7, "baseline": "100%", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-I1", "dept": "DIV", "bsc": "Internal Process", "name": "เหตุรุนแรงที่ป้องกันได้ (Zero Incident)", "target": 0, "unit": "ครั้ง", "direction": "zero", "agg": "sum", "weight": 5, "baseline": "1 ครั้ง (อาหาร)", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-I2", "dept": "DIV", "bsc": "Internal Process", "name": "SLA Achievement (บรรลุมาตรฐานเวลาบริการ)", "target": 95, "unit": "%", "direction": "higher", "agg": "avg", "weight": 5, "baseline": "91%", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-I3", "dept": "DIV", "bsc": "Internal Process", "name": "Action Plan Achievement (ความสำเร็จแผนงาน)", "target": 90, "unit": "%", "direction": "higher", "agg": "latest", "weight": 10, "baseline": "เริ่มปี 2570", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-I4", "dept": "DIV", "bsc": "Internal Process", "name": "ISO LAB Achievement (ความก้าวหน้าตามแผน)", "target": 100, "unit": "%", "direction": "higher", "agg": "latest", "weight": 10, "baseline": "Gap Analysis", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-L1", "dept": "DIV", "bsc": "Learning & Growth", "name": "Department KPI Achievement (ผ่านเป้า ≥80%)", "target": 80, "unit": "%", "direction": "higher", "agg": "latest", "weight": 5, "baseline": "78%", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-L2", "dept": "DIV", "bsc": "Learning & Growth", "name": "Employee Engagement (ความผูกพันบุคลากร)", "target": 85, "unit": "%", "direction": "higher", "agg": "latest", "weight": 5, "baseline": ">80% (รพ.)", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-L3", "dept": "DIV", "bsc": "Learning & Growth", "name": "Competency Development (ผ่านเกณฑ์สมรรถนะ)", "target": 80, "unit": "%", "direction": "higher", "agg": "latest", "weight": 5, "baseline": "72%", "isRevenue": false, "isCostSaving": false},
  {"id": "BSC-L4", "dept": "DIV", "bsc": "Learning & Growth", "name": "CQI / Innovation (เรื่องต่อแผนก)", "target": 5, "unit": "เรื่อง", "direction": "higher", "agg": "latest", "weight": 5, "baseline": "0 เรื่อง", "isRevenue": false, "isCostSaving": false},
  {"id": "PHA-R1", "dept": "PHA", "bsc": "Financial", "name": "รายได้โครงการ Vaccine Day", "target": 600000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ฐานรวม 400,000 บ.", "isRevenue": true, "isCostSaving": false},
  {"id": "PHA-R2", "dept": "PHA", "bsc": "Financial", "name": "รายได้คลินิกอาหารเสริมและส่งเสริมสุขภาพ", "target": 200000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "บริการขยายใหม่", "isRevenue": true, "isCostSaving": false},
  {"id": "PHA-C1", "dept": "PHA", "bsc": "Financial", "name": "ผลประหยัดจากการลดต้นทุนยาต่อหน่วย (10%)", "target": 459249.4, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ABC-VEN Review", "isRevenue": false, "isCostSaving": true},
  {"id": "PHA-C2", "dept": "PHA", "bsc": "Financial", "name": "ผลประหยัดจากการลดยาหมดอายุ (30%)", "target": 20117.4, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "หมดอายุ 67,058 บ.", "isRevenue": false, "isCostSaving": true},
  {"id": "PHA-T1", "dept": "PHA", "bsc": "Customer", "name": "ระยะเวลารอรับยา SSO Fast Track", "target": 15, "unit": "นาที", "direction": "lower", "agg": "avg", "weight": 0, "baseline": "20 นาที", "isRevenue": false, "isCostSaving": false},
  {"id": "PHA-Q1", "dept": "PHA", "bsc": "Internal Process", "name": "อุบัติการณ์แพ้ยาซ้ำ (Medication Safety)", "target": 0, "unit": "ครั้ง", "direction": "zero", "agg": "sum", "weight": 0, "baseline": "0 ครั้ง", "isRevenue": false, "isCostSaving": false},
  {"id": "PHA-Q2", "dept": "PHA", "bsc": "Internal Process", "name": "อัตราติดตามผู้ป่วยเข้าเกณฑ์ MALA", "target": 95, "unit": "%", "direction": "higher", "agg": "avg", "weight": 0, "baseline": "เริ่มระบบ Q1", "isRevenue": false, "isCostSaving": false},
  {"id": "LAB-R1", "dept": "LAB", "bsc": "Financial", "name": "รายได้การตรวจ Thyroid & Vitamin D", "target": 200000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ฐานยังไม่ครบ", "isRevenue": true, "isCostSaving": false},
  {"id": "LAB-R2", "dept": "LAB", "bsc": "Financial", "name": "รายได้การตรวจ Stool Culture", "target": 100000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ฐานยังไม่ครบ", "isRevenue": true, "isCostSaving": false},
  {"id": "LAB-C1", "dept": "LAB", "bsc": "Financial", "name": "ผลประหยัดต้นทุน LAB ภายใน (>10%)", "target": 109847.31, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ทบทวนน้ำยา", "isRevenue": false, "isCostSaving": true},
  {"id": "LAB-C2", "dept": "LAB", "bsc": "Financial", "name": "ผลประหยัดต้นทุน LAB Outsource (>10%)", "target": 199644.67, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "เจรจาคู่สัญญา", "isRevenue": false, "isCostSaving": true},
  {"id": "LAB-C3", "dept": "LAB", "bsc": "Financial", "name": "ผลประหยัดลดเลือดหมดอายุ (30%)", "target": 1800, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "คลังเลือดเดิม", "isRevenue": false, "isCostSaving": true},
  {"id": "LAB-Q1", "dept": "LAB", "bsc": "Internal Process", "name": "อัตราการปฏิเสธสิ่งส่งตรวจ (Specimen Rejection)", "target": 0.1, "unit": "%", "direction": "lower", "agg": "avg", "weight": 0, "baseline": "0.12%", "isRevenue": false, "isCostSaving": false},
  {"id": "LAB-Q2", "dept": "LAB", "bsc": "Internal Process", "name": "รายงานผลตรวจผิดพลาด (Result Error)", "target": 0, "unit": "ครั้ง", "direction": "zero", "agg": "sum", "weight": 0, "baseline": "0 ครั้ง", "isRevenue": false, "isCostSaving": false},
  {"id": "LAB-Q3", "dept": "LAB", "bsc": "Internal Process", "name": "ความพร้อมการรับรอง ISO 15189 & 15190", "target": 100, "unit": "%", "direction": "higher", "agg": "latest", "weight": 0, "baseline": "เป้า พ.ค. 2570", "isRevenue": false, "isCostSaving": false},
  {"id": "XRY-R1", "dept": "XRY", "bsc": "Financial", "name": "รายได้บริการ CT Scan", "target": 2180000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ฐานรวม 1,577,000 บ.", "isRevenue": true, "isCostSaving": false},
  {"id": "XRY-R2", "dept": "XRY", "bsc": "Financial", "name": "รายได้บริการ Mobile X-ray Check Up", "target": 100000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ตรวจเชิงรุก", "isRevenue": true, "isCostSaving": false},
  {"id": "XRY-O1", "dept": "XRY", "bsc": "Internal Process", "name": "CT Utilization Rate (อัตราการใช้เครื่อง)", "target": 75, "unit": "%", "direction": "higher", "agg": "avg", "weight": 0, "baseline": "58%", "isRevenue": false, "isCostSaving": false},
  {"id": "XRY-O2", "dept": "XRY", "bsc": "Customer", "name": "อัตรายกเลิกนัดตรวจ CT Scan", "target": 5, "unit": "%", "direction": "lower", "agg": "avg", "weight": 0, "baseline": "9%", "isRevenue": false, "isCostSaving": false},
  {"id": "XRY-Q1", "dept": "XRY", "bsc": "Internal Process", "name": "การคัดกรอง Contrast Media Safety ครบถ้วน", "target": 100, "unit": "%", "direction": "higher", "agg": "avg", "weight": 0, "baseline": "96%", "isRevenue": false, "isCostSaving": false},
  {"id": "XRY-Q2", "dept": "XRY", "bsc": "Internal Process", "name": "ความผิดพลาดระบุตัวตน ผิดคน/ข้าง/ส่วน", "target": 0, "unit": "ครั้ง", "direction": "zero", "agg": "sum", "weight": 0, "baseline": "0 ครั้ง", "isRevenue": false, "isCostSaving": false},
  {"id": "XRY-C1", "dept": "XRY", "bsc": "Financial", "name": "ลดการใช้วัสดุสิ้นเปลืองตามแผน", "target": 10, "unit": "%", "direction": "higher", "agg": "avg", "weight": 0, "baseline": "0%", "isRevenue": false, "isCostSaving": false},
  {"id": "PHT-R1", "dept": "PHT", "bsc": "Financial", "name": "รายได้บริการ Shockwave & PMS", "target": 400000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ฐานรวม 257,110 บ.", "isRevenue": true, "isCostSaving": false},
  {"id": "PHT-R2", "dept": "PHT", "bsc": "Financial", "name": "รายได้ Corporate Physical Therapy", "target": 120000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "ขยายลูกค้าองค์กร", "isRevenue": true, "isCostSaving": false},
  {"id": "PHT-T1", "dept": "PHT", "bsc": "Customer", "name": "ระยะเวลารอคอยกายภาพบำบัด (Fast & Friendly)", "target": 12, "unit": "นาที", "direction": "lower", "agg": "avg", "weight": 0, "baseline": "15 นาที", "isRevenue": false, "isCostSaving": false},
  {"id": "PHT-D1", "dept": "PHT", "bsc": "Learning & Growth", "name": "ปริมาณการใช้กระดาษเวชระเบียนต่อเดือน", "target": 750, "unit": "แผ่น", "direction": "lower", "agg": "avg", "weight": 0, "baseline": "1,500 แผ่น", "isRevenue": false, "isCostSaving": false},
  {"id": "PHT-Q1", "dept": "PHT", "bsc": "Internal Process", "name": "คัดกรองความปลอดภัย (Digital Screening)", "target": 100, "unit": "%", "direction": "higher", "agg": "avg", "weight": 0, "baseline": "94%", "isRevenue": false, "isCostSaving": false},
  {"id": "PHT-C1", "dept": "PHT", "bsc": "Customer", "name": "ความพึงพอใจผู้รับบริการกายภาพบำบัด", "target": 95, "unit": "%", "direction": "higher", "agg": "avg", "weight": 0, "baseline": "92%", "isRevenue": false, "isCostSaving": false},
  {"id": "NUT-R1", "dept": "NUT", "bsc": "Financial", "name": "รายได้บริการอาหารตามสั่ง (Menu Development)", "target": 100000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "89,550 บ.", "isRevenue": true, "isCostSaving": false},
  {"id": "NUT-C1", "dept": "NUT", "bsc": "Financial", "name": "ผลประหยัดต้นทุนอาหารต่อมื้อ (50→45 บ.)", "target": 45000, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "50 บ./มื้อ", "isRevenue": false, "isCostSaving": true},
  {"id": "NUT-C2", "dept": "NUT", "bsc": "Financial", "name": "ผลประหยัดลดวัตถุดิบหมดอายุ (10%)", "target": 65, "unit": "บาท", "direction": "higher", "agg": "sum", "weight": 0, "baseline": "650 บ./ปี", "isRevenue": false, "isCostSaving": true},
  {"id": "NUT-T1", "dept": "NUT", "bsc": "Customer", "name": "ระยะเวลารออาหารตามสั่ง", "target": 25, "unit": "นาที", "direction": "lower", "agg": "avg", "weight": 0, "baseline": "35 นาที", "isRevenue": false, "isCostSaving": false},
  {"id": "NUT-Q1", "dept": "NUT", "bsc": "Internal Process", "name": "อุบัติการณ์ส่งอาหารผู้ป่วยผิดพลาด", "target": 0, "unit": "ครั้ง", "direction": "zero", "agg": "sum", "weight": 0, "baseline": "1 ครั้ง", "isRevenue": false, "isCostSaving": false}
];

/* ตัวเลขตัวอย่าง ม.ค.–มี.ค. ที่ kpi-entry.html รุ่นเดิมใส่มาให้ ใช้แยกออกจากตัวเลขที่ผู้ใช้กรอกจริงตอนรวมข้อมูล */
const SEED_SAMPLE = {
  "BSC-F1": [96, 98, 100], "BSC-F2": [312000, 341000, 368500], "BSC-F3": [95, 100, 100], "BSC-C1": [94.8, 95.6, 96.2],
  "BSC-C2": [90.5, 91.2, 92.4], "BSC-C3": [100, 100, 100], "BSC-I1": [0, 0, 0], "BSC-I2": [93.8, 95.1, 96],
  "BSC-I3": [22, 34, 46], "BSC-I4": [35, 55, 72], "BSC-L1": [80, 82, 85], "BSC-L2": [84, 85, 86.5],
  "BSC-L3": [76, 80, 84], "BSC-L4": [1, 2, 4], "PHA-R1": [42000, 51000, 58000], "PHA-R2": [14500, 17800, 19200],
  "PHA-C1": [38500, 41200, 42800], "PHA-C2": [1700, 1850, 2100], "PHA-T1": [15.8, 14.5, 13.8], "PHA-Q1": [0, 0, 0],
  "PHA-Q2": [93, 95.5, 96.8], "LAB-R1": [16500, 18200, 20400], "LAB-R2": [7200, 8900, 9800], "LAB-C1": [8900, 9400, 10200],
  "LAB-C2": [16200, 17500, 18400], "LAB-C3": [150, 200, 180], "LAB-Q1": [0.11, 0.09, 0.08], "LAB-Q2": [0, 0, 0],
  "LAB-Q3": [35, 55, 72], "XRY-R1": [176000, 188500, 201000], "XRY-R2": [6500, 9200, 11500], "XRY-O1": [64, 70, 74],
  "XRY-O2": [6.2, 5.1, 4.4], "XRY-Q1": [100, 100, 100], "XRY-Q2": [0, 0, 0], "XRY-C1": [8.5, 9.8, 10.6],
  "PHT-R1": [32400, 36800, 38900], "PHT-R2": [8500, 10200, 12000], "PHT-T1": [13.2, 12.1, 11.4], "PHT-D1": [1100, 820, 680],
  "PHT-Q1": [98, 99.5, 100], "PHT-C1": [94.5, 95.8, 96.4], "NUT-R1": [8400, 9100, 9700], "NUT-C1": [3800, 4100, 4250],
  "NUT-C2": [6, 6, 7], "NUT-T1": [28, 25.5, 24], "NUT-Q1": [0, 0, 0],
};

/* ---------- อ่านข้อมูล ---------- */
function getDefaultData() {
  return { kpis: [], actionPlans: [] };
}

function loadStoredData() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.kpis) && Array.isArray(parsed.actionPlans)) return parsed;
      throw new Error('invalid data');
    }
  } catch (err) {
    console.warn('Could not load saved data:', err);
    // เก็บข้อมูลเดิมที่อ่านไม่ได้ไว้ก่อน ไม่ให้การบันทึกครั้งต่อไปเขียนทับจนกู้ไม่ได้
    try { if (raw) localStorage.setItem(`${STORAGE_KEY}_unreadable_${Date.now()}`, raw); } catch (_) {}
  }
  return getDefaultData();
}

/* เติม KPI ตั้งต้นครั้งเดียวต่อเบราว์เซอร์ รายการที่ผู้ใช้ลบหรือล้างภายหลังจะไม่กลับมาอีก */
function seedKPIsOnce(data) {
  try {
    if (localStorage.getItem(SEED_KEY)) return data;
    const key = k => `${k.dept}|${String(k.name || '').trim()}`;
    const ids = new Set(data.kpis.map(k => k.id));
    const names = new Set(data.kpis.map(key));
    const missing = SEED_KPIS
      .filter(k => !ids.has(k.id) && !names.has(key(k)))
      .map(k => ({ ...k, monthly: Array(12).fill(null) }));
    const seeded = { ...data, kpis: [...data.kpis, ...missing] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    localStorage.setItem(SEED_KEY, '1');
    return seeded;
  } catch (err) {
    console.warn('Could not seed KPIs:', err);
    return data;
  }
}

/* รวมตัวเลขที่เคยกรอกใน kpi-entry.html รุ่นเดิม (คนละ key) ครั้งเดียว
   เติมเฉพาะช่องที่ข้อมูลหลักยังว่าง ไม่ทับของเดิม และไม่นำตัวเลขตัวอย่างเข้ามา */
let legacyMergedCells = 0;
function mergeLegacyEntryOnce(data) {
  try {
    const raw = localStorage.getItem(LEGACY_ENTRY_KEY);
    if (!raw || localStorage.getItem(LEGACY_MERGED_KEY)) return data;
    const old = JSON.parse(raw);
    if (!old || !Array.isArray(old.kpis)) return data;
    const isSampleRow = k => (SEED_SAMPLE[k.id] || []).some(v => v !== 0) && SEED_SAMPLE[k.id].every((v, i) => k.monthly?.[i] === v);
    const sampleDepts = new Set([...(old.sample || []), ...old.kpis.filter(isSampleRow).map(k => k.dept)]);
    const fields = ['name', 'dept', 'bsc', 'target', 'unit', 'direction', 'agg', 'weight', 'baseline', 'isRevenue', 'isCostSaving'];
    const kpis = data.kpis.map(k => ({ ...k }));
    let cells = 0;
    normalizeData({ kpis: old.kpis, actionPlans: [] }).kpis.forEach(o => {
      const months = o.monthly.map((v, i) => (sampleDepts.has(o.dept) && v === (SEED_SAMPLE[o.id] || [])[i]) ? null : v);
      const seed = SEED_KPIS.find(s => s.id === o.id);
      const cur = kpis.find(k => k.id === o.id);
      if (!cur) {
        // รายการที่ผู้ใช้เพิ่มเอง หรือรายการตั้งต้นที่มีตัวเลขจริง (รายการที่ลบจากข้อมูลหลักและไม่มีตัวเลขจะไม่กลับมา)
        if (seed && months.every(v => v === null)) return;
        kpis.push({ ...o, monthly: months });
        cells += months.filter(v => v !== null).length;
        return;
      }
      if (seed) fields.forEach(f => { if (o[f] !== undefined && o[f] !== seed[f] && cur[f] === seed[f]) cur[f] = o[f]; });
      cur.monthly = Array.from({ length: 12 }, (_, i) => {
        const now = cur.monthly?.[i] ?? null;
        if (now !== null || months[i] === null) return now;
        cells++;
        return months[i];
      });
    });
    const merged = { ...data, kpis };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    localStorage.setItem(LEGACY_MERGED_KEY, '1');
    if (cells) markGSheetUnsynced();
    legacyMergedCells = cells;
    return merged;
  } catch (err) {
    console.warn('Could not merge legacy entry data:', err);
    return data;
  }
}

function loadSharedData() {
  return mergeLegacyEntryOnce(seedKPIsOnce(loadStoredData()));
}

function markGSheetUnsynced() {
  try { if (localStorage.getItem(GSHEET_CONFIG_KEY)) localStorage.setItem(GSHEET_DIRTY_KEY, '1'); } catch (_) {}
}

/* ปรับข้อมูลจากภายนอก (ไฟล์ JSON / Google Sheet) ให้อยู่ในรูปแบบที่หน้าเว็บใช้ได้อย่างปลอดภัย */
function normalizeData(src) {
  const safeId = (v, fallback) => String(v || fallback).replace(/[^\w\u0E00-\u0E7F.-]/g, '_');
  const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v))) ? null : Number(v);
  const oneOf = (v, list, fallback) => list.includes(v) ? v : fallback;
  const isObj = x => x && typeof x === 'object';
  return {
    kpis: src.kpis.filter(isObj).map((k, i) => ({
      ...k,
      id: safeId(k.id, `KPI-${Date.now()}-${i}`),
      dept: oneOf(k.dept, DEPT_CODES, 'DIV'),
      bsc: oneOf(k.bsc, ['Financial', 'Customer', 'Internal Process', 'Learning & Growth'], 'Financial'),
      name: String(k.name ?? ''),
      unit: String(k.unit ?? ''),
      baseline: String(k.baseline ?? ''),
      target: num(k.target) ?? 0,
      weight: num(k.weight) ?? 0,
      direction: oneOf(k.direction, ['higher', 'lower', 'zero'], 'higher'),
      agg: oneOf(k.agg, ['sum', 'avg', 'latest'], 'avg'),
      monthly: Array.from({ length: 12 }, (_, m) => num(k.monthly?.[m]))
    })),
    actionPlans: src.actionPlans.filter(isObj).map((a, i) => ({
      ...a,
      id: safeId(a.id, `AP-${Date.now()}-${i}`),
      dept: oneOf(a.dept, DEPT_CODES, 'DIV'),
      strategy: oneOf(a.strategy, ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'], 'S1'),
      title: String(a.title ?? ''),
      progress: Math.max(0, Math.min(100, num(a.progress) ?? 0)),
      status: oneOf(a.status, ['Not Started', 'In Progress', 'At Risk', 'Completed'], 'Not Started'),
      monthlyLogs: (Array.isArray(a.monthlyLogs) ? a.monthlyLogs : []).filter(isObj)
        .map((l, j) => ({ ...l, id: safeId(l.id, `LOG-${i}-${j}`), month: Math.max(0, Math.min(11, num(l.month) ?? 0)), progress: num(l.progress) ?? 0 }))
    }))
  };
}

/* ---------- ช่วงเวลา ---------- */
function getMonthIndicesForPeriod(period) {
  if (Array.isArray(period)) return period;
  if (period === 'Q1') return [0, 1, 2];
  if (period === 'Q2') return [3, 4, 5];
  if (period === 'Q3') return [6, 7, 8];
  if (period === 'Q4') return [9, 10, 11];
  const idx = parseInt(period, 10);
  return (!isNaN(idx) && idx >= 0 && idx <= 11) ? [idx] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
}

/* เดือนปัจจุบันตามปีแผน (ก่อนปีแผน = ม.ค., หลังปีแผน = ธ.ค.) */
function planMonthOf(time = Date.now()) {
  const d = new Date(time);
  if (d.getFullYear() < PLAN_YEAR) return 0;
  return d.getFullYear() > PLAN_YEAR ? 11 : d.getMonth();
}

/* ---------- ตรวจค่าผิดปกติ ----------
   block = ไม่นับคะแนนจนกว่าจะยืนยัน, warn = ถามยืนยันตอนกรอกและแสดงสีเตือน แต่ยังนับคะแนน */
function checkKPIValue(kpi, v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  const t = Number(kpi.target) || 0;
  const f = x => x.toLocaleString('th-TH', { maximumFractionDigits: 2 });
  if (n < 0) return { level: 'block', message: 'ค่าติดลบ' };
  if (kpi.direction === 'zero') {
    if (!Number.isInteger(n)) return { level: 'warn', message: 'จำนวนครั้งควรเป็นเลขจำนวนเต็ม' };
    return n > 20 ? { level: 'warn', message: 'จำนวนครั้งสูงผิดปกติ' } : null;
  }
  if (t > 0 && kpi.agg === 'sum') {
    if (n > t) return { level: 'block', message: `ค่าเดือนเดียวสูงกว่าเป้าทั้งปี (${f(t)} ${kpi.unit || ''})` };
    if (n > t / 4) return { level: 'warn', message: `ค่าเดือนเดียวสูงกว่า 3 เท่าของเป้าเฉลี่ยต่อเดือน (${f(t / 12)} ${kpi.unit || ''})` };
  } else if (t > 0 && kpi.direction === 'lower') {
    if (n > t * 10) return { level: 'warn', message: 'ค่าสูงกว่าเป้ามากกว่า 10 เท่า' };
    if (n > 0 && n * 10 < t) return { level: 'warn', message: 'ค่าต่ำกว่าเป้ามากกว่า 10 เท่า' };
  } else if (t > 0 && n >= t * 3) {
    return { level: 'block', message: `ค่าสูงกว่าเป้าตั้งแต่ 3 เท่าขึ้นไป (เป้า ${f(t)} ${kpi.unit || ''})` };
  }
  if (kpi.unit === '%' && n > 100) return { level: 'warn', message: 'เปอร์เซ็นต์เกิน 100' };
  return null;
}

/* ค่าผิดปกติที่ผู้ใช้ยังไม่ยืนยัน (การยืนยันผูกกับค่านั้น ถ้าแก้ตัวเลขต้องยืนยันใหม่) */
function getUnconfirmedIssue(kpi, m) {
  const v = kpi.monthly?.[m];
  const issue = checkKPIValue(kpi, v);
  return issue && Number(kpi.confirmedMonths?.[m] ?? NaN) !== Number(v) ? issue : null;
}

/* ---------- KPI ระดับฝ่ายที่คำนวณจาก KPI แผนกและ Action Plan ---------- */
let kpiDataSource = getDefaultData; // แต่ละหน้ากำหนดให้คืนข้อมูลปัจจุบันของตัวเอง

const cleanFloat = x => Number(x.toPrecision(12));
const round2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
const isFilled = v => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));

function deptValuesAt(data, m, test) {
  return data.kpis
    .filter(k => k.dept !== 'DIV' && test(k))
    .map(k => ({ k, v: getScoredMonthly(k)[m] }))
    .filter(x => isFilled(x.v))
    .map(x => ({ k: x.k, v: Number(x.v) }));
}
const sumAt = test => (data, m) => {
  const list = deptValuesAt(data, m, test);
  return list.length ? cleanFloat(list.reduce((s, x) => s + x.v, 0)) : null;
};
/* % เทียบเป้าเฉลี่ยต่อเดือน เฉพาะมาตรการที่กรอกเดือนนั้นแล้ว */
const planPctAt = test => (data, m) => {
  const list = deptValuesAt(data, m, k => test(k) && Number(k.target) > 0);
  if (!list.length) return null;
  const target = list.reduce((s, x) => s + Number(x.k.target) / (x.k.agg === 'sum' ? 12 : 1), 0);
  return round2(list.reduce((s, x) => s + x.v, 0) / target * 100);
};

const DERIVED_KPIS = {
  'BSC-F1': { source: 'ผลประหยัดของ KPI แผนกที่ติดป้าย "ลดต้นทุน" เทียบเป้าเฉลี่ยต่อเดือน', at: planPctAt(k => k.isCostSaving) },
  'BSC-F2': { source: 'ผลรวม KPI แผนกที่ติดป้าย "รายได้"', at: sumAt(k => k.isRevenue) },
  'BSC-F3': { source: 'ผลประหยัดจากของหมดอายุ (PHA-C2, LAB-C3, NUT-C2) เทียบเป้าเฉลี่ยต่อเดือน', at: planPctAt(k => ['PHA-C2', 'LAB-C3', 'NUT-C2'].includes(k.id)) },
  'BSC-I1': { source: 'ผลรวมอุบัติการณ์ของ KPI แผนกที่ต้องเป็นศูนย์', at: sumAt(k => k.direction === 'zero') },
  'BSC-I2': {
    source: 'ค่าเฉลี่ย % บรรลุเป้าของ KPI ระยะเวลารอคอย (นาที) ของแผนก ตัวละไม่เกิน 100%',
    at: (data, m) => {
      const list = deptValuesAt(data, m, k => k.direction === 'lower' && k.unit === 'นาที' && Number(k.target) > 0);
      return list.length ? round2(list.reduce((s, x) => s + (x.v <= 0 ? 100 : Math.min(100, x.k.target / x.v * 100)), 0) / list.length) : null;
    }
  },
  'BSC-I3': { source: 'ความคืบหน้าเฉลี่ยของ Action Plan ทุกแผน', at: (data, m) => getActionPlanProgressAt(data.actionPlans, m) },
  'BSC-I4': { source: 'ค่าเดียวกับ LAB-Q3 (ความพร้อม ISO 15189 & 15190)', at: sumAt(k => k.id === 'LAB-Q3') },
  'BSC-L1': {
    source: 'สัดส่วน KPI แผนกที่ผ่านเป้า จากตัวที่มีข้อมูลสะสมถึงเดือนนั้น',
    at: (data, m) => {
      const depts = data.kpis.filter(k => k.dept !== 'DIV');
      if (!depts.some(k => isFilled(getScoredMonthly(k)[m]))) return null;
      const upTo = Array.from({ length: m + 1 }, (_, i) => i);
      const evs = depts.map(k => evaluateKPI(k, upTo)).filter(e => e.status !== 'none');
      return round2(evs.filter(e => e.status === 'green').length / evs.length * 100);
    }
  }
};

function getDerivedInfo(kpi) {
  return kpi.dept === 'DIV' && Object.hasOwn(DERIVED_KPIS, kpi.id) ? DERIVED_KPIS[kpi.id] : null;
}
function getDerivedMonthly(kpi) {
  const info = getDerivedInfo(kpi);
  if (!info) return Array(12).fill(null);
  const data = kpiDataSource();
  return Array.from({ length: 12 }, (_, m) => info.at(data, m));
}

/* ความคืบหน้าจริงของแผน: สถานะ "เสร็จสิ้น" ถือเป็น 100% */
const getAPProgress = a => a.status === 'Completed' ? 100 : Math.max(0, Math.min(100, Number(a.progress) || 0));

/* ค่าเฉลี่ยความคืบหน้าทุกแผน ณ เดือน m: เดือนล่าสุดใช้ค่าปัจจุบัน เดือนก่อนหน้าใช้ Timeline และค่าที่จดไว้ตอนบันทึก */
function getActionPlanProgressAt(plans, m) {
  if (!plans.length) return null;
  const last = Math.max(planMonthOf(), ...plans.flatMap(a => (a.monthlyLogs || []).map(l => Number(l.month) || 0)));
  if (m > last) return null;
  if (m === last) return round2(plans.reduce((s, a) => s + getAPProgress(a), 0) / plans.length);
  const known = plans.map(a => getAPProgressHistory(a, m));
  return known.every(v => v === null) ? null : round2(known.reduce((s, v) => s + (v ?? 0), 0) / plans.length);
}
function getAPProgressHistory(a, m) {
  for (let i = m; i >= 0; i--) {
    const snap = a.progressByMonth?.[i];
    const logs = (a.monthlyLogs || []).filter(l => (Number(l.month) || 0) === i)
      .sort((x, y) => String(x.date || '').localeCompare(String(y.date || '')) || (x.createdAt || 0) - (y.createdAt || 0));
    const log = logs[logs.length - 1];
    // บันทึกย้อนหลังหลังพ้นเดือนนั้นแล้ว ถือว่าใหม่กว่าค่าที่จดไว้
    if (log && (snap === undefined || !log.createdAt || planMonthOf(log.createdAt) > i)) return Number(log.progress) || 0;
    if (snap !== undefined) return Number(snap) || 0;
  }
  return null;
}

/* ค่าที่แสดง: ค่าคำนวณมาก่อน ถ้าเดือนนั้นยังไม่มีข้อมูลแผนก ใช้ค่าที่กรอกเอง (ค่าที่กรอกเองยังเก็บอยู่ใน kpi.monthly) */
function getEffectiveMonthly(kpi) {
  const derived = getDerivedMonthly(kpi);
  return derived.map((d, m) => d ?? kpi.monthly?.[m] ?? null);
}
/* ค่าที่ใช้คิดคะแนน: ตัดค่าผิดปกติระดับ block ที่ยังไม่ยืนยัน */
function getScoredMonthly(kpi) {
  const derived = getDerivedMonthly(kpi);
  return derived.map((d, m) => d ?? (getUnconfirmedIssue(kpi, m)?.level === 'block' ? null : kpi.monthly?.[m] ?? null));
}

/* ประเมินผล KPI รายช่วงเวลา (YTD / Q1–Q4 / เดือน / อาร์เรย์ของเดือน) */
function evaluateKPI(kpi, period = 'YTD') {
  const monthly = getScoredMonthly(kpi);
  const valid = getMonthIndicesForPeriod(period).map(i => monthly[i]).filter(isFilled).map(Number);
  const fullTarget = Number(kpi.target) || 0;
  if (valid.length === 0) {
    return { actual: null, expectedTarget: fullTarget, pct: 0, status: 'none', count: 0 };
  }

  const sum = valid.reduce((s, v) => s + v, 0);
  // cleanFloat ตัดเศษคลาดเคลื่อนของเลขฐานสอง เพื่อไม่ให้ค่าที่เท่าเป้าพอดีถูกตัดสินผิด
  const actual = cleanFloat(kpi.agg === 'sum' ? sum : kpi.agg === 'latest' ? valid[valid.length - 1] : sum / valid.length);
  const expectedTarget = kpi.agg === 'sum' && kpi.direction !== 'zero' ? cleanFloat(fullTarget / 12 * valid.length) : fullTarget;

  let pct = 0;
  if (kpi.direction === 'zero') pct = actual === 0 ? 100 : 0;
  else if (kpi.direction === 'lower') pct = actual <= 0 ? 100 : expectedTarget > 0 ? cleanFloat(expectedTarget / actual * 100) : 0;
  else pct = expectedTarget > 0 ? cleanFloat(actual / expectedTarget * 100) : (actual >= 0 ? 100 : 0);
  const status = pct >= 100 ? 'green' : pct >= 90 ? 'yellow' : 'red';

  return { actual, expectedTarget, pct: Math.max(0, pct), status, count: valid.length };
}
