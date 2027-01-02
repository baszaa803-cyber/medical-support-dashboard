'use strict';

/* =========================================================================
   1. CONSTANTS & MASTER DATA (ข้อมูลจริงจากแผนกลยุทธ์ปี 2570)
========================================================================= */
/* STORAGE_KEY, PROFILE_KEY, SEED_KPIS, evaluateKPI, logBackendActivity และการอ่านข้อมูล อยู่ใน kpi-core.js (ใช้ร่วมกับ kpi-entry.html) */
const MONTHS_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MONTHS_FULL_TH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

/* ค่าตั้งต้นเชื่อมต่อ Google Sheets (วาง Web App URL ที่นี่หากต้องการให้ทุกเครื่องเปิดมาเชื่อมต่ออัตโนมัติ) */
const DEFAULT_GSHEET_CONFIG = {
  sheetName: 'KPI ฝ่ายสนับสนุนทางการแพทย์',
  webAppUrl: '',
  autoSync: true,
  pollSeconds: 0
};

/* ข้อมูลโครงสร้างฝ่ายและทั้ง 5 แผนก */
const DEPARTMENTS = {
  DIV: {
    code: 'DIV',
    name: 'ภาพรวมฝ่ายสนับสนุนทางการแพทย์',
    shortName: 'ภาพรวมฝ่าย',
    head: 'ภก.ปริญญา เทพปัน',
    role: 'กำกับดูแล 5 แผนกหลัก ขับเคลื่อนคุณภาพ ความเร็ว ความคุ้มค่า และการเติบโตอย่างยั่งยืน',
    flagship: 'Balanced Scorecard 2027 & KPI Dashboard',
    icon: 'fa-building-shield',
    color: '#003463',
    gradFrom: '#003463',
    gradTo: '#0c4b82',
    badgeClass: 'bg-[#003463]/10 text-[#003463] border-[#003463]/20'
  },
  PHA: {
    code: 'PHA',
    name: 'แผนกเภสัชกรรม',
    shortName: 'เภสัชกรรม',
    head: 'ภก.ปริญญา เทพปัน',
    role: 'เพิ่มประสิทธิภาพการใช้ยาและบริหารต้นทุนอย่างปลอดภัย',
    flagship: 'SSO Fast Track (รอรับยาไม่เกิน 15 นาที)',
    icon: 'fa-pills',
    color: '#0ea5e9',
    gradFrom: '#38bdf8',
    gradTo: '#0284c7',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200'
  },
  LAB: {
    code: 'LAB',
    name: 'แผนกห้องปฏิบัติการ',
    shortName: 'ห้องปฏิบัติการ',
    head: 'นายอธิวัฒน์ ดิลกวรวิวัฒน์',
    role: 'ยกระดับมาตรฐานการวินิจฉัยและเพิ่มความสามารถในการแข่งขัน',
    flagship: 'ISO 15189 & ISO 15190 (เป้ารับรอง พ.ค. 2570)',
    icon: 'fa-flask-vial',
    color: '#8b5cf6',
    gradFrom: '#a78bfa',
    gradTo: '#7c3aed',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200'
  },
  XRY: {
    code: 'XRY',
    name: 'แผนกรังสีวินิจฉัย',
    shortName: 'รังสีวินิจฉัย',
    head: 'น.ส.ณัฐกานต์ สุขเป้ง',
    role: 'เพิ่มรายได้จากศักยภาพเครื่องมือและพัฒนาความพร้อมบริการ',
    flagship: 'CT Service Optimization (2.18 ล้านบาท)',
    icon: 'fa-x-ray',
    color: '#0891b2',
    gradFrom: '#22d3ee',
    gradTo: '#0d9488',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200'
  },
  PHT: {
    code: 'PHT',
    name: 'แผนกกายภาพบำบัด',
    shortName: 'กายภาพบำบัด',
    head: 'น.ส.อมรรัตน์ มัชวงศ์',
    role: 'พัฒนาความต่อเนื่องในการรักษาด้วยระบบดิจิทัล',
    flagship: 'Digital Physical Therapy Management System',
    icon: 'fa-person-walking',
    color: '#f97316',
    gradFrom: '#fb7185',
    gradTo: '#f97316',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200'
  },
  NUT: {
    code: 'NUT',
    name: 'แผนกโภชนาการ',
    shortName: 'โภชนาการ',
    head: 'น.ส.สุพรรณิการ์ เตติง',
    role: 'ควบคุมต้นทุนอาหารและสร้างความปลอดภัยในการส่งมอบ',
    flagship: 'Safe Meal Delivery (ส่งอาหารผิดพลาด 0 ครั้ง)',
    icon: 'fa-utensils',
    color: '#10b981',
    gradFrom: '#34d399',
    gradTo: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
};

const STRATEGIES = {
  S1: { code: 'S1', name: 'Quality & Safety Excellence', keyResult: 'เหตุรุนแรง 0 ครั้ง & ISO LAB สำเร็จตามแผน', grad: 'from-rose-400 to-pink-500', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  S2: { code: 'S2', name: 'Fast & Seamless Service', keyResult: 'SLA Achievement ≥ 95%', grad: 'from-amber-400 to-orange-500', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  S3: { code: 'S3', name: 'Cost Optimization', keyResult: 'ทุกแผนกลดต้นทุนตามแผน (835,723.78 บ.)', grad: 'from-emerald-400 to-teal-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  S4: { code: 'S4', name: 'Revenue & Business Growth', keyResult: 'รายได้ 9 โครงการ ≥ 4,000,000 บาท', grad: 'from-sky-400 to-blue-500', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  S5: { code: 'S5', name: 'Digital & Innovation', keyResult: 'นวัตกรรม / CQI ≥ 1 เรื่องต่อแผนก', grad: 'from-violet-400 to-purple-500', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  S6: { code: 'S6', name: 'People & Competency', keyResult: 'Competency ≥ 80% & Engagement ≥ 85%', grad: 'from-teal-400 to-cyan-500', badge: 'bg-teal-50 text-teal-700 border-teal-200' }
};

/* Rich Metadata for all 11 Hospital KPI Alignment Dimensions */
const HOSPITAL_ALIGNMENT = [
  {
    no: 1,
    code: 'H-01',
    perspective: 'Financial',
    hospKpi: 'Revenue (รายได้รวม รพ.)',
    hospTarget: '> 100 ล้านบาท',
    divRole: 'สร้างรายได้ 9 โครงการเชิงกลยุทธ์ ≥ 4 ล้านบาท (4% ของเป้ารายได้ รพ.)',
    icon: 'fa-chart-line',
    kpiId: 'BSC-F2',
    weightText: '10 คะแนน',
    isStretch: false,
    isProxy: false,
    depts: ['DIV', 'XRY', 'PHA', 'PHT', 'LAB', 'NUT'],
    relatedKpiIds: ['BSC-F2', 'XRY-R1', 'XRY-R2', 'PHA-R1', 'PHA-R2', 'PHT-R1', 'PHT-R2', 'LAB-R1', 'LAB-R2', 'NUT-R1'],
    relatedApIds: ['AP-20', 'AP-21', 'AP-07', 'AP-06', 'AP-26', 'AP-27', 'AP-14', 'AP-13', 'AP-31'],
    mechanism: '4 แผนกที่มีฐานปี 2569 (2,323,660 บ.) ต้องเติบโตเป็น 3,700,000 บ. (+59.2%) ร่วมกับ LAB 300,000 บ. โดยเครื่องยนต์หลักคือ XRY & PHA คิดเป็น 77% ของเป้ารวม และ CT Scan เพียงบริการเดียวคิดเป็น 54.5%',
    deptDrivers: [
      { dept: 'XRY', detail: 'CT Scan (2.18 ล้าน) + Mobile X-ray (100,000 บ.) รวม 2,280,000 บ. (57.0%)' },
      { dept: 'PHA', detail: 'Vaccine Day (600,000 บ.) + คลินิกอาหารเสริม (200,000 บ.) รวม 800,000 บ. (20.0%)' },
      { dept: 'PHT', detail: 'Shockwave & PMS (400,000 บ.) + Corporate PT (120,000 บ.) รวม 520,000 บ. (13.0%)' },
      { dept: 'LAB', detail: 'Thyroid & Vitamin D (200,000 บ.) + Stool Culture (100,000 บ.) รวม 300,000 บ. (7.5%)' },
      { dept: 'NUT', detail: 'พัฒนาเมนูอาหารตามสั่ง (Menu Development) รวม 100,000 บ. (2.5%)' }
    ],
    execNote: 'บริหารความเสี่ยงโดยติดตาม CT Utilization Rate ≥ 75% และลดคิวยกเลิกนัด ≤ 5% ควบคู่กับตัวจำลอง CT Sensitivity บนหน้า Dashboard'
  },
  {
    no: 2,
    code: 'H-02',
    perspective: 'Financial',
    hospKpi: 'Cost Reduction (ลดต้นทุน)',
    hospTarget: '> 10%',
    divRole: 'ทุกแผนกลดต้นทุนที่ควบคุมได้ รวม 7 มาตรการ 835,723.78 บาท/ปี',
    icon: 'fa-piggy-bank',
    kpiId: 'BSC-F1',
    weightText: '12 (+8) คะแนน',
    isStretch: false,
    isProxy: false,
    depts: ['DIV', 'PHA', 'LAB', 'NUT', 'XRY', 'PHT'],
    relatedKpiIds: ['BSC-F1', 'BSC-F3', 'PHA-C1', 'PHA-C2', 'LAB-C1', 'LAB-C2', 'LAB-C3', 'NUT-C1', 'NUT-C2', 'XRY-C1', 'PHT-D1'],
    relatedApIds: ['AP-03', 'AP-08', 'AP-09', 'AP-19', 'AP-17', 'AP-33', 'AP-22', 'AP-28'],
    mechanism: 'ประเมินผลด้วยหลัก Real Cost Savings ที่ปรับตามปริมาณบริการจริงร่วมกับฝ่ายบัญชีและจัดซื้อ เพื่อแยกประสิทธิภาพการลดต้นทุนต่อหน่วยออกจากยอดผู้ป่วยที่เพิ่มขึ้น โดย PHA & LAB คิดเป็น 94.6% (790,658.78 บ.)',
    deptDrivers: [
      { dept: 'PHA', detail: 'ลดต้นทุนยาต่อหน่วย 10% (459,249.40 บ.) + ลดยาหมดอายุ 30% (20,117.40 บ.) — สัดส่วน 57.4%' },
      { dept: 'LAB', detail: 'ลด Outsource >10% (199,644.67 บ.) + LAB ภายใน >10% (109,847.31 บ.) + เลือดหมดอายุ 30% (1,800 บ.) — 37.2%' },
      { dept: 'NUT', detail: 'ลดต้นทุนอาหาร 50→45 บ./มื้อ (45,000 บ.) + ลดวัตถุดิบหมดอายุ 10% (65 บ.) — สัดส่วน 5.4%' },
      { dept: 'XRY', detail: 'ลดการใช้วัสดุสิ้นเปลืองและฟิล์ม 10% ผ่านการใช้ระบบ PACS แทนการพิมพ์ฟิล์ม' },
      { dept: 'PHT', detail: 'ลดการใช้กระดาษเวชระเบียน 50% (1,500→≤750 แผ่น/เดือน) ด้วยระบบ Digital PT' }
    ],
    execNote: 'เภสัชกรรมและห้องปฏิบัติการสร้างผลประหยัดรวม 94.6% จึงควรได้รับการสนับสนุนด้านจัดซื้อและต่อรองราคาคู่ค้าเป็นลำดับแรก'
  },
  {
    no: 3,
    code: 'H-03',
    perspective: 'Customer',
    hospKpi: 'Customer Satisfaction',
    hospTarget: '> 90%',
    divRole: 'ความพึงพอใจภายนอก ≥ 95% (ภายใน ≥ 90%)',
    icon: 'fa-face-smile',
    kpiId: 'BSC-C1',
    weightText: '8 (+5) คะแนน',
    isStretch: true,
    isProxy: false,
    depts: ['DIV', 'PHA', 'PHT', 'NUT', 'LAB', 'XRY'],
    relatedKpiIds: ['BSC-C1', 'BSC-C2', 'PHA-T1', 'PHT-T1', 'PHT-C1', 'NUT-T1'],
    relatedApIds: ['AP-02', 'AP-12', 'AP-29', 'AP-32', 'AP-15', 'AP-25'],
    mechanism: 'ขับเคลื่อนด้วย "ความรวดเร็วที่สัมผัสได้จริง" ลดเวลารอคอยหลัก 3 จุดสำคัญลง 20%–28.6% ควบคู่กับความเชื่อมั่นด้านมาตรฐานวิชาชีพ และติด QR Code วัดผลความพึงพอใจมาตรฐานเดียวครบทุกจุดบริการ',
    deptDrivers: [
      { dept: 'PHA', detail: 'ลดเวลารอรับยา SSO Fast Track จาก 20 เหลือ ≤ 15 นาที (-25%)' },
      { dept: 'PHT', detail: 'ลดเวลารอกายภาพบำบัด 15→≤ 12 นาที (-20%) และรักษาความพึงพอใจ PT ≥ 95%' },
      { dept: 'NUT', detail: 'ลดเวลารออาหารตามสั่งจาก 35 เหลือ ≤ 25 นาที (-28.6%)' },
      { dept: 'LAB', detail: 'ยกระดับความเชื่อมั่นแพทย์และผู้ป่วยด้วยมาตรฐาน ISO 15189 & 15190' },
      { dept: 'XRY', detail: 'นัดหมายและแจ้งเตรียมตัวก่อนตรวจ CT ชัดเจน ลดความสับสนและรอคอย' }
    ],
    execNote: 'ตั้งเป้า Stretch Target สูงกว่าเป้าหมายโรงพยาบาล (+5%) เพื่อสร้างความประทับใจเหนือคู่แข่งในพื้นที่ลำพูน'
  },
  {
    no: 4,
    code: 'H-04',
    perspective: 'Customer',
    hospKpi: 'Complaint Management',
    hospTarget: '100%',
    divRole: 'จัดการข้อร้องเรียนภายในเวลาที่กำหนด 100%',
    icon: 'fa-headset',
    kpiId: 'BSC-C3',
    weightText: '7 คะแนน',
    isStretch: false,
    isProxy: false,
    depts: ['DIV', 'PHA', 'PHT', 'NUT', 'XRY'],
    relatedKpiIds: ['BSC-C3', 'PHA-T1', 'PHT-T1', 'XRY-O2', 'NUT-Q1'],
    relatedApIds: ['AP-02', 'AP-12', 'AP-29', 'AP-34', 'AP-25'],
    mechanism: 'รวมศูนย์รับเสียงสะท้อนและปิดข้อร้องเรียนร่วมกับ QMR ผ่านมาตรฐาน SLA กลาง พร้อมแก้ไขปัญหาที่ต้นเหตุเพื่อป้องกันการเกิดข้อร้องเรียนซ้ำ (คิวช้า, อาหารผิด, นัดหมายคลาดเคลื่อน)',
    deptDrivers: [
      { dept: 'DIV', detail: 'ประกาศใช้มาตรฐาน SLA และศูนย์รับเสียงสะท้อนระดับฝ่ายร่วมกับ QMR (AP-02)' },
      { dept: 'PHA', detail: 'แก้ปัญหาคิวรอนานห้องยาด้วยช่องทาง SSO Fast Track (AP-12)' },
      { dept: 'PHT', detail: 'จัดบริการต้อนรับและส่งต่อแบบ Fast & Friendly PT (AP-29)' },
      { dept: 'NUT', detail: 'ระบบบัตรกำกับถาดและทวนสอบ 5 ขั้นตอนป้องกันร้องเรียนด้านอาหาร (AP-34)' },
      { dept: 'XRY', detail: 'ลดอัตรายกเลิก/เลื่อนนัดตรวจ CT เหลือ ≤ 5% (AP-25)' }
    ],
    execNote: 'ทุกข้อร้องเรียนต้องได้รับการประสานแก้ไขและปิดเรื่องภายในระยะเวลา SLA พร้อมรายงานทบทวนประจำเดือน'
  },
  {
    no: 5,
    code: 'H-05',
    perspective: 'Customer',
    hospKpi: 'จำนวนผู้ประกันตน (SSO)',
    hospTarget: '8,000 ราย',
    divRole: 'พัฒนาประสบการณ์รับยา SSO Fast Track ≤ 15 นาที และขยายบริการเชิงรุกโรงงาน',
    icon: 'fa-id-card',
    kpiId: 'PHA-T1',
    weightText: 'KPI แผนก',
    isStretch: false,
    isProxy: false,
    depts: ['PHA', 'XRY', 'PHT'],
    relatedKpiIds: ['PHA-T1', 'PHA-R1', 'XRY-R2', 'PHT-R2'],
    relatedApIds: ['AP-12', 'AP-07', 'AP-21', 'AP-27'],
    mechanism: 'ใช้กลยุทธ์ 2 ทาง: รักษาฐานเดิม (Retention) ด้วยช่องทางรับยาเร็วไม่มียาส่วนเกิน และดึงฐานใหม่เชิงรุก (Acquisition) ผ่านการออกหน่วยสุขภาพสู่สถานประกอบการและโรงงานคู่สัญญา',
    deptDrivers: [
      { dept: 'PHA', detail: 'Flagship SSO Fast Track (รอ ≤ 15 นาที) และ Vaccine Day ออกหน่วย 10 โรงงาน' },
      { dept: 'XRY', detail: 'ออกหน่วย Mobile X-ray Check Up ร่วมกับศูนย์ตรวจสุขภาพประจำปี' },
      { dept: 'PHT', detail: 'ขยาย Corporate PT (Ergonomics & Office Syndrome) สู่บริษัทคู่สัญญา' }
    ],
    execNote: `ทำงานผสานกับทีมการตลาดเพื่อแปลงพนักงานโรงงานที่ได้รับบริการเชิงรุกให้เลือกสิทธิประกันสังคม ${HOSPITAL_NAME}`
  },
  {
    no: 6,
    code: 'H-06',
    perspective: 'Internal Process',
    hospKpi: 'Claim Rejection (ปฏิเสธเบิกจ่าย)',
    hospTarget: '< 2%',
    divRole: 'ตรวจสอบความถูกต้องของรายการยา รายการตรวจ และความสมบูรณ์เวชระเบียน',
    icon: 'fa-file-shield',
    kpiId: 'BSC-I2',
    weightText: '5 คะแนน (ตัวแทน)',
    isStretch: false,
    isProxy: true,
    depts: ['DIV', 'PHT', 'LAB', 'XRY', 'PHA'],
    relatedKpiIds: ['BSC-I2', 'LAB-Q1', 'XRY-Q1', 'PHT-Q1', 'PHA-Q2'],
    relatedApIds: ['AP-02', 'AP-28', 'AP-15', 'AP-18', 'AP-23', 'AP-11', 'AP-30'],
    mechanism: 'ลดการถูกปฏิเสธการเบิกจ่ายจากความคลาดเคลื่อนของเอกสาร ด้วยระบบดิจิทัลที่เชื่อม HN และมาตรฐานวิชาชีพที่บังคับบันทึกเกณฑ์คัดกรองครบ 100%',
    deptDrivers: [
      { dept: 'PHT', detail: 'Digital PT Management System เชื่อม HN ทำให้เวชระเบียนสมบูรณ์ ≥ 95%' },
      { dept: 'LAB', detail: 'ควบคุมมาตรฐานเอกสาร ISO 15189/15190 และลดปฏิเสธสิ่งส่งตรวจ ≤ 0.10%' },
      { dept: 'XRY', detail: 'บันทึกคัดกรอง Contrast Media Safety ครบ 100% เป็นหลักฐานเบิกจ่าย' },
      { dept: 'PHA', detail: 'บันทึกประวัติแพ้ยาและการคัดกรอง MALA ครบถ้วนตามข้อบ่งชี้ทางคลินิก' }
    ],
    execNote: 'Proxy Indicator: ปัจจุบันใช้ SLA Achievement (BSC-I2) แทนชั่วคราว แนะนำเพิ่ม KPI "% Claim Rejection จากฝ่ายสนับสนุนฯ" ในแท็บ 2 เพื่อติดตามโดยตรงแบบ 1:1'
  },
  {
    no: 7,
    code: 'H-07',
    perspective: 'Internal Process',
    hospKpi: 'Bed Occupancy (อัตราครองเตียง IPD)',
    hospTarget: '> 40%',
    divRole: 'สนับสนุนความพร้อมบริการผู้ป่วยใน ครบทั้งอาหาร ผลตรวจแล็บ รังสี ยา และฟื้นฟู',
    icon: 'fa-bed-pulse',
    kpiId: 'NUT-T1',
    weightText: 'KPI แผนก (ตัวแทน)',
    isStretch: false,
    isProxy: true,
    depts: ['NUT', 'LAB', 'XRY', 'PHA', 'PHT'],
    relatedKpiIds: ['NUT-T1', 'NUT-Q1', 'LAB-Q2', 'XRY-O1'],
    relatedApIds: ['AP-31', 'AP-32', 'AP-34', 'AP-16', 'AP-17', 'AP-20'],
    mechanism: 'สนับสนุนการตัดสินใจรับ/รักษาผู้ป่วยในของแพทย์ให้รวดเร็วและปลอดภัย ควบคู่กับประสบการณ์ระหว่างพักรักษาตัวที่น่าประทับใจจากบริการอาหารและดูแลใกล้ชิด',
    deptDrivers: [
      { dept: 'NUT', detail: 'อาหารตามสั่งรวดเร็ว ≤ 25 นาที เมนูสุขภาพใหม่ และส่งมอบอาหารผิดพลาด 0 ครั้ง' },
      { dept: 'LAB', detail: 'ผลตรวจแม่นยำ 0 ครั้งผิดพลาด รายงานค่าวิกฤต 100% และคลังเลือดพร้อมใช้' },
      { dept: 'XRY', detail: 'เครื่อง CT Scan พร้อมใช้ (Utilization ≥ 75%) รองรับวินิจฉัยผู้ป่วยในทันเวลา' },
      { dept: 'PHA', detail: 'ควบคุมความปลอดภัยด้านยาผู้ป่วยใน (Medication Safety & MALA)' },
      { dept: 'PHT', detail: 'สนับสนุนการฟื้นฟูสมรรถภาพผู้ป่วยในให้ต่อเนื่องและมีคุณภาพ' }
    ],
    execNote: 'Proxy Indicator: ปัจจุบันใช้เวลารออาหารตามสั่ง (NUT-T1) แทนฝั่ง IPD ชั่วคราว แนะนำเพิ่ม KPI "IPD STAT TAT (LAB/XRY)" ในระยะถัดไป'
  },
  {
    no: 8,
    code: 'H-08',
    perspective: 'Internal Process',
    hospKpi: 'Project Achievement',
    hospTarget: '90%',
    divRole: 'Action Plan สำเร็จ ≥ 90% (ครบ 34 แผนงาน) และ ISO LAB 100% ตามแผน',
    icon: 'fa-list-check',
    kpiId: 'BSC-I3',
    weightText: '10 (+10) คะแนน',
    isStretch: false,
    isProxy: false,
    depts: ['DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT'],
    relatedKpiIds: ['BSC-I3', 'BSC-I4', 'LAB-Q3'],
    relatedApIds: ['AP-01', 'AP-15', 'AP-11', 'AP-28', 'AP-17', 'AP-30', 'AP-25', 'AP-31'],
    mechanism: 'ขับเคลื่อน Action Plan รวม 34 แผนงาน (ฝ่าย 5 + แผนก 29) และจัดลำดับ 7 โครงการ IT Priority (Critical/High/Medium) พร้อมบันทึกหลักฐานใน Monthly Timeline รายเดือน',
    deptDrivers: [
      { dept: 'DIV', detail: '5 แผนงานกลาง (Dashboard, SLA, Real Cost Saving, Competency, CQI)' },
      { dept: 'PHA', detail: '7 แผนงาน (Flagship: SSO Fast Track • IT #1 MALA Monitoring)' },
      { dept: 'LAB', detail: '7 แผนงาน (Flagship: ISO 15189/15190 เป้า พ.ค. 70 • IT #3 Blood Alert)' },
      { dept: 'XRY', detail: '6 แผนงาน (Flagship: CT Optimization • IT #6 Digital Appointment)' },
      { dept: 'PHT', detail: '5 แผนงาน (Flagship: Digital PT • IT #4 Digital Screening)' },
      { dept: 'NUT', detail: '4 แผนงาน (Flagship: Safe Meal Delivery • IT #7 Food Ordering)' }
    ],
    execNote: 'ใช้ระบบเตือนสถานะ At Risk ใน Monthly Timeline เพื่อเข้าช่วยเหลือแผนงานที่ล่าช้าได้ทันก่อนปิดไตรมาส'
  },
  {
    no: 9,
    code: 'H-09',
    perspective: 'Internal Process',
    hospKpi: 'Risk (เหตุรุนแรงที่ป้องกันได้)',
    hospTarget: '0 ครั้ง',
    divRole: 'เหตุรุนแรงที่ป้องกันได้ 0 ครั้ง (Zero Incident ครบ 5 แผนก)',
    icon: 'fa-shield-heart',
    kpiId: 'BSC-I1',
    weightText: '5 คะแนน',
    isStretch: false,
    isProxy: false,
    depts: ['DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT'],
    relatedKpiIds: ['BSC-I1', 'PHA-Q1', 'PHA-Q2', 'LAB-Q2', 'LAB-Q1', 'XRY-Q1', 'XRY-Q2', 'PHT-Q1', 'NUT-Q1'],
    relatedApIds: ['AP-10', 'AP-11', 'AP-16', 'AP-18', 'AP-23', 'AP-24', 'AP-30', 'AP-34'],
    mechanism: 'สร้าง "แนวป้องกันความปลอดภัย 5 ชั้น" ตามหลัก Zero Tolerance — หากเกิดอุบัติการณ์แม้เพียง 1 ครั้ง ต้องทำ RCA และรายงานผู้บริหารทันที',
    deptDrivers: [
      { dept: 'PHA', detail: 'ป้องกันแพ้ยาซ้ำ 0 ครั้ง + ระบบแจ้งเตือนติดตาม MALA ≥ 95%' },
      { dept: 'LAB', detail: 'รายงานผลผิดพลาด 0 ครั้ง + Specimen Rejection ≤ 0.10%' },
      { dept: 'XRY', detail: 'ผิดคน/ผิดข้าง/ผิดส่วน 0 ครั้ง + Contrast Media Screening 100%' },
      { dept: 'PHT', detail: 'Digital Safety Screening 100% ก่อนใช้เครื่องมือไฟฟ้าทุกครั้ง' },
      { dept: 'NUT', detail: 'ส่งอาหารผู้ป่วยผิดพลาด 0 ครั้ง (จากฐานปี 2569 ที่เคยเกิด 1 ครั้ง)' }
    ],
    execNote: 'ความปลอดภัยผู้ป่วยเป็นฐานความไว้วางใจ (Trust) สูงสุดของโรงพยาบาล ไม่สามารถแลกเปลี่ยนกับตัวเลขการเงินใดๆ ได้'
  },
  {
    no: 10,
    code: 'H-10',
    perspective: 'Learning & Growth',
    hospKpi: 'Department KPI',
    hospTarget: '> 80%',
    divRole: 'กำกับผล KPI รายแผนกให้ผ่านเกณฑ์ ≥ 80% ครบทุกแผนก',
    icon: 'fa-sitemap',
    kpiId: 'BSC-L1',
    weightText: '5 คะแนน',
    isStretch: false,
    isProxy: false,
    depts: ['DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT'],
    relatedKpiIds: ['BSC-L1'],
    relatedApIds: ['AP-01'],
    mechanism: 'ถ่ายทอดเป้าหมายจาก 14 KPI ระดับฝ่าย ลงสู่ 33 KPI รายแผนก (รวม 47 KPIs ทั้งระบบ) และติดตามด้วยระบบสีแจ้งเตือนมาตรฐานเดียวกันทั้งฝ่าย (เขียว ≥100%, เหลือง 90–99%, แดง <90%)',
    deptDrivers: [
      { dept: 'PHA', detail: '7 ตัวชี้วัดรายแผนก (รายได้, ต้นทุนยา, หมดอายุ, SSO, แพ้ยา, MALA)' },
      { dept: 'LAB', detail: '8 ตัวชี้วัดรายแผนก (รายได้, ต้นทุน, เลือด, Rejection, Error, ISO)' },
      { dept: 'XRY', detail: '7 ตัวชี้วัดรายแผนก (CT, Mobile, Utilization, Cancel, Contrast, ID, วัสดุ)' },
      { dept: 'PHT', detail: '6 ตัวชี้วัดรายแผนก (Shockwave, Corp, เวลารอ, กระดาษ, คัดกรอง, พึงพอใจ)' },
      { dept: 'NUT', detail: '5 ตัวชี้วัดรายแผนก (เมนู, ต้นทุนมื้อ, วัตถุดิบ, เวลารอ, ส่งอาหาร)' }
    ],
    execNote: 'ตรวจสอบอัตรา KPI ผ่านเป้าแบบเรียลไทม์ของทั้ง 5 แผนกได้ด้านล่างของหน้าต่างนี้'
  },
  {
    no: 11,
    code: 'H-11',
    perspective: 'Learning & Growth',
    hospKpi: 'Employee Engagement',
    hospTarget: '> 80%',
    divRole: 'ความผูกพันบุคลากร ≥ 85%, Competency ≥ 80%, CQI ≥ 1 เรื่อง/แผนก',
    icon: 'fa-people-group',
    kpiId: 'BSC-L2',
    weightText: '5 (+5+5) คะแนน',
    isStretch: true,
    isProxy: false,
    depts: ['DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT'],
    relatedKpiIds: ['BSC-L2', 'BSC-L3', 'BSC-L4', 'PHT-D1'],
    relatedApIds: ['AP-04', 'AP-05', 'AP-28', 'AP-11', 'AP-17', 'AP-30'],
    mechanism: 'สร้างทีมที่เข้มแข็งและมีความสุขผ่าน 3 เสาหลัก: ความชัดเจนในเส้นทางสมรรถนะวิชาชีพ (Competency Matrix), การลดงานซ้ำซ้อนด้วยดิจิทัล และการเปิดเวทีนวัตกรรม CQI ให้พนักงานเป็นเจ้าของผลงาน',
    deptDrivers: [
      { dept: 'DIV', detail: 'จัดทำ Competency Matrix ร่วมกับ HRD (AP-04) และเวที CQI 5 แผนก (AP-05)' },
      { dept: 'PHT', detail: 'Digital PT ลดภาระงานกระดาษและการเขียนบันทึกซ้ำซ้อนลง 50%' },
      { dept: 'PHA', detail: 'ระบบเตือน MALA อัตโนมัติ ลดความเครียดจากความผิดพลาดหน้างาน' },
      { dept: 'LAB', detail: 'ระบบแจ้งเตือนถุงเลือดหมดอายุอัตโนมัติ ลดภาระเช็คด้วยมือ' },
      { dept: 'XRY', detail: 'มีส่วนร่วมออกแบบระบบคิวงานและนวัตกรรม CQI ของแผนก' },
      { dept: 'NUT', detail: 'มีส่วนร่วมพัฒนาเมนูสุขภาพใหม่และมาตรฐานงานครัวปลอดภัย' }
    ],
    execNote: 'ตั้งเป้า Stretch Target สูงกว่าเป้าหมายโรงพยาบาล (+5%) เพื่อรักษาบุคลากรวิชาชีพเฉพาะทางให้อยู่กับองค์กรอย่างยั่งยืน'
  }
];

/* =========================================================================
   2. APPLICATION STATE & STORAGE
========================================================================= */
let appData = loadSharedData();
kpiDataSource = () => appData;
let userProfile = getEffectiveProfile();
let pendingStorageRender = false;
let currentMainTab = 'dashboard';
let currentDashScope = 'DIV';
let currentKPIEntryDept = 'ALL';
let currentAPView = 'table';
let ctSensitivityPct = 100;

// Alignment Section interactive state
let alignViewMode = 'grid';     // 'grid' | 'matrix'
let alignPerspective = 'ALL';   // 'ALL' | 'Financial' | 'Customer' | 'Internal Process' | 'Learning & Growth'
let alignDeptFilter = 'ALL';    // 'ALL' | 'DIV' | 'PHA' | 'LAB' | 'XRY' | 'PHT' | 'NUT'
let alignStatusFilter = 'ALL';  // 'ALL' | 'has_fail' | 'all_pass' | 'green' | 'yellow' | 'red'
let activeAlignmentIdx = -1;
let activeAlignmentKpiFilter = 'all'; // 'all' | 'passed' | 'not_passed' | 'pending'
let activeAlignmentKpiDept = 'ALL';   // 'ALL' | 'DIV' | 'PHA' | 'LAB' | 'XRY' | 'PHT' | 'NUT'

let expandedAPIds = new Set();
let apTimelineMonthFilter = {}; // { [apId]: 'ALL' | 0..11 }
let apTimelineSortOrder = {};   // { [apId]: 'asc' | 'desc' }
let apEditingLogId = {};        // { [apId]: logId | null }
let apTimelineDrafts = {};      // { [apId]: { month, date, status, progress, author, note } }
let chartInstances = {};
let deptSelectedKPI = {};       // { [deptCode]: kpiId }
let confirmCallback = null;
let confirmCancelCallback = null;

// Google Sheets Integration runtime state (in-memory)
let gsheetConfig = { ...DEFAULT_GSHEET_CONFIG };
let gsheetState = {
  connected: false,
  syncing: false,
  status: 'disconnected', // 'disconnected' | 'connected' | 'syncing' | 'error'
  sheetId: '',
  sheetUrl: '',
  sheetName: DEFAULT_GSHEET_CONFIG.sheetName,
  lastSyncAt: null,
  lastError: ''
};
let gsheetLogs = [];
let gsheetQueue = [];
let gsheetProcessing = false;
let gsheetDebounceTimers = {};
let gsheetPollTimer = null;

function persistAppData(label = 'บันทึกแล้ว', { markDirty = true } = {}) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    if (markDirty) markGSheetUnsynced();
    const now = new Date();
    const t = now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const ft = document.getElementById('footer-last-saved');
    if (ft) ft.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-500 mr-1"></i>บันทึกล่าสุด ${t} (${escapeHtml(userProfile.name)})`;
  } catch (err) {
    showToast('พื้นที่จัดเก็บเบราว์เซอร์เต็ม กรุณากดสำรองข้อมูล (.json / .xlsx)', 'warning');
  }
}

function saveData(label = 'บันทึกแล้ว', { skipAPSnapshot = false, markDirty = true } = {}) {
  if (!skipAPSnapshot) recordAPProgress();
  persistAppData(label, { markDirty });
}

/* จดความคืบหน้าของแผนประจำเดือนปัจจุบัน เพื่อให้ BSC-I3 ของเดือนก่อนๆ ไม่เปลี่ยนตามค่าล่าสุด */
function recordAPProgress() {
  if (!hasActionPlanActivity(appData.actionPlans)) return;
  const m = planMonthOf();
  appData.actionPlans.forEach(a => { a.progressByMonth = { ...a.progressByMonth, [m]: getAPProgress(a) }; });
}

/* แท็บอื่นหรือหน้า kpi-entry.html แก้ข้อมูล: โหลดตาม เพื่อไม่ให้แท็บนี้เขียนทับด้วยข้อมูลเก่า */
window.addEventListener('storage', e => {
  if (e.key === GSHEET_DIRTY_KEY && e.newValue) {
    gsheetInSync = false;
    return;
  }
  if (e.key === PROFILE_KEY) {
    userProfile = getEffectiveProfile();
    updateProfileChip();
    const active = document.activeElement;
    const typing = active && ['INPUT', 'TEXTAREA'].includes(active.tagName);
    if (!typing && currentMainTab === 'action-plan') renderActionPlans();
    return;
  }
  if (e.key !== STORAGE_KEY || !e.newValue) return;
  gsheetInSync = false;
  let prevSig = '';
  try {
    prevSig = appData.kpis.map(k => `${k.id}|${k.dept}|${k.bsc}|${k.name}|${k.target}|${k.unit}|${k.direction}|${k.agg}|${k.weight}`).join('\n');
    const parsed = JSON.parse(e.newValue);
    if (!Array.isArray(parsed.kpis) || !Array.isArray(parsed.actionPlans)) return;
    appData = normalizeData(parsed);
  } catch (_) { return; }
  updateNavCounts();
  const nextSig = appData.kpis.map(k => `${k.id}|${k.dept}|${k.bsc}|${k.name}|${k.target}|${k.unit}|${k.direction}|${k.agg}|${k.weight}`).join('\n');
  const active = document.activeElement;
  const typing = active && ['INPUT', 'TEXTAREA'].includes(active.tagName);
  if (currentMainTab === 'kpi-entry' && typing) {
    if (prevSig === nextSig) {
      document.querySelectorAll('tr[data-kpi-row]').forEach(tr => refreshKPIRow(tr.dataset.kpiRow));
      renderKPIEntryStats([...document.querySelectorAll('tr[data-kpi-row]')].map(tr => appData.kpis.find(k => k.id === tr.dataset.kpiRow)).filter(Boolean));
    } else {
      pendingStorageRender = true;
    }
  } else if (typing) {
    pendingStorageRender = true;
  } else {
    pendingStorageRender = false;
    renderCurrentTab();
  }
  if (activeAlignmentIdx !== -1) renderAlignmentModalContent();
});

document.addEventListener('focusout', () => {
  if (!pendingStorageRender) return;
  setTimeout(() => {
    const active = document.activeElement;
    const typing = active && ['INPUT', 'TEXTAREA'].includes(active.tagName);
    if (!typing && pendingStorageRender) {
      pendingStorageRender = false;
      renderCurrentTab();
    }
  }, 50);
});

function loadProfile() {
  return getEffectiveProfile();
}

function toggleHeaderToolsMenu(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('header-tools-menu');
  if (!menu) return;
  const opening = menu.classList.contains('hidden');
  menu.classList.toggle('hidden', !opening);
  document.querySelectorAll('[aria-haspopup="true"]').forEach(b => b.setAttribute('aria-expanded', String(opening)));
}
function closeHeaderToolsMenu() {
  const menu = document.getElementById('header-tools-menu');
  if (menu) menu.classList.add('hidden');
  document.querySelectorAll('[aria-haspopup="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
document.addEventListener('click', e => {
  const menu = document.getElementById('header-tools-menu');
  if (!menu || menu.classList.contains('hidden')) return;
  if (!menu.contains(e.target) && !e.target.closest('[aria-haspopup="true"]')) closeHeaderToolsMenu();
});

function saveUserProfile(e) {
  e.preventDefault();
  const name = document.getElementById('profile-name-input').value.trim();
  const dept = document.getElementById('profile-dept-input').value;
  if (!name) return;
  userProfile = { name, dept };
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile)); } catch (_) {}
  updateProfileChip();
  applyProfileDept();
  closeModal('modal-user-profile');
  logBackendActivity('USER_UPDATE', 'User', dept, `ตั้งชื่อผู้บันทึก: ${name} (แผนก: ${dept})`);
  showToast(`บันทึกข้อมูลผู้ใช้งาน: ${name}`);
  if (currentMainTab === 'kpi-entry') renderKPIEntrySection();
  if (currentMainTab === 'action-plan') renderActionPlans();
  syncRoute();
}

/* ตั้งตัวกรองแผนกของแท็บ 2 และ 3 ตามแผนกประจำตัว */
function applyProfileDept() {
  const dept = DEPARTMENTS[userProfile.dept] ? userProfile.dept : 'ALL';
  currentKPIEntryDept = dept;
  const apFilter = document.getElementById('ap-filter-dept');
  if (apFilter) apFilter.value = dept;
}

function openUserProfileModal() {
  document.getElementById('profile-name-input').value = userProfile.name || '';
  document.getElementById('profile-dept-input').value = userProfile.dept || 'ALL';
  openModal('modal-user-profile');
}

function updateProfileChip() {
  const el = document.getElementById('profile-chip-label');
  if (el) el.textContent = `ผู้บันทึก: ${userProfile.name}`;
  const mob = document.getElementById('profile-chip-label-mobile');
  if (mob) mob.textContent = userProfile.name;
}

/* =========================================================================
   3. UTILITY & EVALUATION FUNCTIONS
========================================================================= */
function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNumber(num, unit = '') {
  if (num === null || num === undefined || isNaN(num)) return '-';
  const n = Number(num);
  if (unit === 'บาท') {
    const hasDec = Math.abs(n % 1) > 0.001;
    return n.toLocaleString('th-TH', { minimumFractionDigits: hasDec ? 2 : 0, maximumFractionDigits: hasDec ? 2 : 0 });
  }
  if (unit === '%' || Math.abs(n) < 10) {
    const hasDec = Math.abs(n % 1) > 0.001;
    return n.toLocaleString('th-TH', { minimumFractionDigits: hasDec ? 2 : 0, maximumFractionDigits: 2 });
  }
  return n.toLocaleString('th-TH', { maximumFractionDigits: 1 });
}

function formatTargetText(kpi) {
  if (kpi.direction === 'zero') return '= 0 ' + (kpi.unit || 'ครั้ง');
  const sym = kpi.direction === 'lower' ? '≤ ' : '≥ ';
  return `${sym}${formatNumber(kpi.target, kpi.unit)} ${kpi.unit || ''}`.trim();
}

function getPerspectiveStyle(perspective) {
  if (perspective === 'Financial') return { badge: 'bg-sky-50 text-sky-700 border-sky-200', iconBg: 'bg-sky-100 text-sky-600', grad: 'from-sky-400 to-blue-500', bar: 'from-sky-400 to-blue-500', accentText: 'text-sky-700', softCard: 'hover:border-sky-300' };
  if (perspective === 'Customer') return { badge: 'bg-amber-50 text-amber-700 border-amber-200', iconBg: 'bg-amber-100 text-amber-600', grad: 'from-amber-400 to-orange-500', bar: 'from-amber-400 to-orange-500', accentText: 'text-amber-700', softCard: 'hover:border-amber-300' };
  if (perspective === 'Internal Process') return { badge: 'bg-violet-50 text-violet-700 border-violet-200', iconBg: 'bg-violet-100 text-violet-600', grad: 'from-violet-400 to-indigo-500', bar: 'from-violet-400 to-indigo-500', accentText: 'text-violet-700', softCard: 'hover:border-violet-300' };
  return { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', iconBg: 'bg-emerald-100 text-emerald-600', grad: 'from-emerald-400 to-teal-500', bar: 'from-emerald-400 to-teal-500', accentText: 'text-emerald-700', softCard: 'hover:border-emerald-300' };
}

function getStatusBadge(status, labelOverride = null) {
  if (status === 'green') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>${labelOverride || STATUS_LABELS.green}</span>`;
  }
  if (status === 'yellow') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>${labelOverride || STATUS_LABELS.yellow}</span>`;
  }
  if (status === 'red') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>${labelOverride || STATUS_LABELS.red}</span>`;
  }
  return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">${labelOverride || STATUS_LABELS.none}</span>`;
}

function getAPStatusLabelTH(status) {
  if (status === 'Completed') return 'เสร็จสิ้น';
  if (status === 'In Progress') return 'กำลังดำเนินการ';
  if (status === 'At Risk') return 'ล่าช้า/เสี่ยง';
  return 'ยังไม่เริ่ม';
}

function getAPStatusDotClass(status) {
  if (status === 'Completed') return 'bg-emerald-500';
  if (status === 'In Progress') return 'bg-sky-500';
  if (status === 'At Risk') return 'bg-rose-500';
  return 'bg-slate-400';
}

function getAPStatusBadgeClass(status) {
  if (status === 'Completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'In Progress') return 'bg-sky-50 text-sky-700 border-sky-200';
  if (status === 'At Risk') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

function defaultDateForMonth(monthIdx) {
  const m = String(Math.max(1, Math.min(12, (Number(monthIdx) || 0) + 1))).padStart(2, '0');
  return `2027-${m}-15`;
}

function getPlannedMonthsForQuarter(q) {
  const s = new Set();
  const str = String(q || 'Q1-Q4').toUpperCase().replace(/[–—]/g, '-');
  const rangeRegex = /Q([1-4])\s*-\s*Q([1-4])/g;
  let match;
  while ((match = rangeRegex.exec(str)) !== null) {
    const start = Math.min(Number(match[1]), Number(match[2]));
    const end = Math.max(Number(match[1]), Number(match[2]));
    for (let qi = start; qi <= end; qi++) {
      const base = (qi - 1) * 3;
      s.add(base); s.add(base + 1); s.add(base + 2);
    }
  }
  const singleRegex = /Q([1-4])/g;
  while ((match = singleRegex.exec(str)) !== null) {
    const base = (Number(match[1]) - 1) * 3;
    s.add(base); s.add(base + 1); s.add(base + 2);
  }
  if (s.size === 0) [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].forEach(x => s.add(x));
  return s;
}

function captureTimelineDraft(apId) {
  const mEl = document.getElementById(`log-month-${apId}`);
  const dEl = document.getElementById(`log-date-${apId}`);
  const sEl = document.getElementById(`log-status-${apId}`);
  const pEl = document.getElementById(`log-prog-${apId}`);
  const aEl = document.getElementById(`log-author-${apId}`);
  const nEl = document.getElementById(`log-note-${apId}`);
  if (!mEl || !nEl) return;
  apTimelineDrafts[apId] = {
    month: Number(mEl.value) || 0,
    date: dEl?.value || '',
    status: sEl?.value || 'In Progress',
    progress: pEl?.value ?? '',
    author: aEl?.value ?? '',
    note: nEl.value ?? ''
  };
}

function clearTimelineDraft(apId) {
  delete apTimelineDrafts[apId];
}

function onTimelineMonthChange(selectEl, dateInputId, apId = null) {
  const mIdx = Math.max(0, Math.min(11, Number(selectEl?.value) || 0));
  const dateEl = document.getElementById(dateInputId);
  if (dateEl) {
    const maxDay = new Date(PLAN_YEAR, mIdx + 1, 0).getDate();
    const curParts = /^\d{4}-\d{2}-(\d{2})$/.exec(dateEl.value || '');
    const day = curParts ? Math.min(Number(curParts[1]) || 15, maxDay) : 15;
    dateEl.value = `${PLAN_YEAR}-${String(mIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  if (apId) captureTimelineDraft(apId);
}

function syncAPModalStatusProgress(changedField) {
  const sEl = document.getElementById('ap-status');
  const pEl = document.getElementById('ap-progress');
  const lEl = document.getElementById('ap-progress-label');
  if (!sEl || !pEl) return;
  const synced = normalizeAPStatusProgress(sEl.value, pEl.value, changedField);
  sEl.value = synced.status;
  pEl.value = String(synced.progress);
  if (lEl) lEl.textContent = `${synced.progress}%`;
}

function syncTimelineFormStatusProgress(apId, changedField) {
  const sEl = document.getElementById(`log-status-${apId}`);
  const pEl = document.getElementById(`log-prog-${apId}`);
  if (!sEl || !pEl) return;
  if (changedField === 'progress' && pEl.value === '') { captureTimelineDraft(apId); return; }
  const synced = normalizeAPStatusProgress(sEl.value, pEl.value, changedField);
  sEl.value = synced.status;
  pEl.value = String(synced.progress);
  captureTimelineDraft(apId);
}

function quarterMatches(apQuarter, filterQ) {
  if (filterQ === 'ALL') return true;
  return getPlannedMonthsForQuarter(apQuarter).has(
    filterQ === 'Q1' ? 0 : filterQ === 'Q2' ? 3 : filterQ === 'Q3' ? 6 : 9
  );
}

function getSortedLogsWithDelta(logs = []) {
  const sorted = [...logs].sort((a, b) => {
    const mDiff = (Number(a.month) || 0) - (Number(b.month) || 0);
    if (mDiff !== 0) return mDiff;
    const dDiff = String(a.date || '').localeCompare(String(b.date || ''));
    if (dDiff !== 0) return dDiff;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });
  let prev = null;
  return sorted.map(l => {
    const cur = Number(l.progress) || 0;
    const delta = prev === null ? null : cur - prev;
    prev = cur;
    return { ...l, delta };
  });
}

function syncActionPlanFromLogs(ap) {
  if (!ap || !Array.isArray(ap.monthlyLogs) || ap.monthlyLogs.length === 0) return;
  const ordered = getSortedLogsWithDelta(ap.monthlyLogs);
  const latest = ordered[ordered.length - 1];
  ap.progress = Math.max(0, Math.min(100, Number(latest.progress) || 0));
  ap.status = latest.status || (ap.progress >= 100 ? 'Completed' : ap.progress > 0 ? 'In Progress' : 'Not Started');
  if (latest.note) ap.notes = latest.note;
}

/* Modals & Toasts */
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
  if (id === 'modal-alignment-detail') activeAlignmentIdx = -1;
  if (id === 'modal-confirm' && confirmCancelCallback) {
    const cancel = confirmCancelCallback;
    confirmCancelCallback = null;
    cancel();
  }
}

function openConfirm(title, message, okLabel, onConfirm, iconClass = 'fa-triangle-exclamation', color = 'rose', onCancel = null) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  const btn = document.getElementById('confirm-ok-btn');
  btn.textContent = okLabel || 'ยืนยัน';
  btn.className = color === 'teal'
    ? 'px-4 py-2 rounded-xl bg-[#003463] hover:bg-[#0b4a82] text-white text-xs font-bold transition shadow-sm'
    : 'px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold transition shadow-sm';
  const iw = document.getElementById('confirm-icon-wrap');
  iw.className = color === 'teal'
    ? 'w-14 h-14 mx-auto rounded-2xl bg-[#fff5ee] text-[#003463] flex items-center justify-center text-2xl border border-[#ff8f48]/30'
    : 'w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center text-2xl border border-rose-100';
  iw.innerHTML = `<i class="fa-solid ${iconClass}"></i>`;
  confirmCallback = onConfirm;
  confirmCancelCallback = onCancel;
  btn.onclick = () => {
    confirmCancelCallback = null;
    closeModal('modal-confirm');
    if (typeof confirmCallback === 'function') confirmCallback();
  };
  openModal('modal-confirm');
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  const style = type === 'success'
    ? 'bg-white text-slate-800 border-emerald-400 shadow-emerald-500/15'
    : type === 'warning'
    ? 'bg-amber-50 text-amber-900 border-amber-400 shadow-amber-500/15'
    : 'bg-rose-50 text-rose-900 border-rose-400 shadow-rose-500/15';
  const icon = type === 'success'
    ? 'fa-circle-check text-emerald-500'
    : type === 'warning'
    ? 'fa-circle-exclamation text-amber-500'
    : 'fa-circle-xmark text-rose-500';
  toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border border-l-4 text-xs font-bold ${style} fade-up`;
  toast.innerHTML = `<i class="fa-solid ${icon} text-base shrink-0"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3000);
}

/* Keyboard shortcuts for Modals & Alignment Deck Navigation */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeHeaderToolsMenu();
    ['modal-gsheet-sync', 'modal-alignment-detail', 'modal-kpi', 'modal-action-plan', 'modal-confirm', 'modal-user-profile'].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) closeModal(id);
    });
  } else if (activeAlignmentIdx !== -1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const next = e.key === 'ArrowRight'
      ? (activeAlignmentIdx + 1) % HOSPITAL_ALIGNMENT.length
      : (activeAlignmentIdx - 1 + HOSPITAL_ALIGNMENT.length) % HOSPITAL_ALIGNMENT.length;
    openAlignmentModal(next);
  }
});

function destroyCharts() {
  Object.values(chartInstances).forEach(ch => {
    try { if (ch && typeof ch.destroy === 'function') ch.destroy(); } catch (_) {}
  });
  chartInstances = {};
}

function updateNavCounts() {
  const apLbl = document.getElementById('nav-ap-label');
  const kpiLbl = document.getElementById('nav-kpi-label');
  if (apLbl) apLbl.textContent = `3. Action Plan (${appData.actionPlans.length})`;
  if (kpiLbl) kpiLbl.textContent = `2. ลงข้อมูล KPI (${appData.kpis.length})`;
}

/* =========================================================================
   4. TAB NAVIGATION
========================================================================= */
function switchMainTab(tab, opts = {}) {
  if (opts.dashScope && DEPARTMENTS[opts.dashScope]) currentDashScope = opts.dashScope;
  if (opts.kpiDept !== undefined) currentKPIEntryDept = DEPARTMENTS[opts.kpiDept] ? opts.kpiDept : 'ALL';
  if (opts.apDept !== undefined) {
    const apSel = document.getElementById('ap-filter-dept');
    if (apSel) apSel.value = DEPARTMENTS[opts.apDept] ? opts.apDept : 'ALL';
  }
  if (opts.apView) {
    currentAPView = opts.apView;
    updateAPViewToggleButtons();
  }
  currentMainTab = tab;
  ['dashboard', 'kpi-entry', 'action-plan'].forEach(t => {
    const panel = document.getElementById(`tab-${t}`);
    if (panel) panel.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`nav-${t}`);
    if (!btn) return;
    if (t === tab) {
      btn.classList.add('tab-pill-active');
      btn.classList.remove('text-slate-600', 'hover:text-[#003463]', 'hover:bg-white/90');
    } else {
      btn.classList.remove('tab-pill-active');
      btn.classList.add('text-slate-600', 'hover:text-[#003463]', 'hover:bg-white/90');
    }
  });
  renderCurrentTab();
  syncRoute();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCurrentTab() {
  if (currentMainTab === 'dashboard') renderDashboard();
  if (currentMainTab === 'kpi-entry') renderKPIEntrySection();
  if (currentMainTab === 'action-plan') renderActionPlans();
}

/* URL จำหน้า: #dashboard/PHA/Q1, #kpi/PHA, #plans/PHA */
const ROUTE_TABS = { dashboard: 'dashboard', kpi: 'kpi-entry', plans: 'action-plan' };
let routeReady = false;
let routeTimer = null;
let suppressRoutePush = false;

function currentRoute() {
  if (currentMainTab === 'dashboard') {
    const period = document.getElementById('dash-period-select')?.value || 'YTD';
    return `#dashboard/${currentDashScope}${period === 'YTD' ? '' : `/${period}`}`;
  }
  if (currentMainTab === 'kpi-entry') return `#kpi/${currentKPIEntryDept}`;
  return `#plans/${document.getElementById('ap-filter-dept')?.value || 'ALL'}`;
}

/* รวมการเปลี่ยนหลายอย่างในคลิกเดียวให้เป็นประวัติรายการเดียว ปุ่มย้อนกลับจึงถอยทีละหน้า */
function syncRoute() {
  if (!routeReady) return;
  const replaceOnly = suppressRoutePush;
  clearTimeout(routeTimer);
  routeTimer = setTimeout(() => {
    const route = currentRoute();
    if (window.location.hash !== route) {
      if (replaceOnly) history.replaceState(null, '', route);
      else history.pushState(null, '', route);
    }
  }, 0);
}

function applyRoute(fromPopstate = false) {
  const [name, dept, period] = window.location.hash.replace(/^#/, '').split('/');
  const tab = Object.hasOwn(ROUTE_TABS, name) ? ROUTE_TABS[name] : null;
  if (!tab) return false;
  if (tab === 'dashboard') {
    currentDashScope = DEPARTMENTS[dept] ? dept : 'DIV';
    const sel = document.getElementById('dash-period-select');
    sel.value = period || 'YTD';
    if (sel.selectedIndex < 0) sel.value = 'YTD';
  } else {
    const code = DEPARTMENTS[dept] ? dept : 'ALL';
    if (tab === 'kpi-entry') currentKPIEntryDept = code;
    else document.getElementById('ap-filter-dept').value = code;
  }
  const prevSuppress = suppressRoutePush;
  if (fromPopstate) suppressRoutePush = true;
  try {
    switchMainTab(tab);
  } finally {
    suppressRoutePush = prevSuppress;
  }
  return true;
}
window.addEventListener('popstate', () => applyRoute(true));

/* =========================================================================
   5. TAB 1: DASHBOARD (DIVISION OVERVIEW + 5 DEPARTMENTS DEEP DIVE)
========================================================================= */
function setDashScope(code) {
  currentDashScope = code;
  renderDashboard();
  syncRoute();
}

function renderDashScopePills() {
  const el = document.getElementById('dash-scope-pills');
  if (!el) return;
  const order = ['DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT'];
  el.innerHTML = order.map(code => {
    const d = DEPARTMENTS[code];
    const active = currentDashScope === code;
    return `
      <button type="button" onclick="setDashScope('${code}')"
        class="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all border whitespace-nowrap ${
          active ? 'text-white border-transparent' : 'bg-white text-slate-600 border-slate-200 hover:bg-[#fff5ee] hover:text-[#003463] hover:border-[#ff8f48]/40'
        }"
        style="${active ? `background: linear-gradient(135deg, ${d.gradFrom}, ${d.gradTo}); box-shadow: 0 6px 14px -3px ${d.color}55;` : ''}">
        <i class="fa-solid ${d.icon} ${active ? 'text-white' : ''}" style="${!active ? `color:${d.color}` : ''}"></i>
        <span>${d.shortName}</span>
      </button>
    `;
  }).join('');
}

function renderDashboard() {
  renderDashScopePills();
  destroyCharts();
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  if (currentDashScope === 'DIV') renderDivisionDashboard(period);
  else renderDepartmentDashboard(currentDashScope, period);
}

/* Build crisp SVG Radial Gauge for Executive Hero */
function buildRadialGaugeSVG(score, maxScore = 100) {
  const pct = maxScore > 0 ? Math.min(100, Math.max(0, (score / maxScore) * 100)) : 0;
  const r = 46;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return `
    <div class="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center">
      <svg class="w-full h-full -rotate-90" viewBox="0 0 112 112">
        <circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="10"></circle>
        <circle cx="56" cy="56" r="${r}" fill="none" stroke="#ffffff" stroke-width="10"
          stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}"
          style="transition: stroke-dashoffset 0.7s ease;"></circle>
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span class="text-2xl sm:text-3xl font-extrabold tabular-nums leading-none">${score.toFixed(1)}</span>
        <span class="text-[10px] font-semibold text-white/85 mt-0.5">/ ${maxScore} คะแนน</span>
      </div>
    </div>
  `;
}

function renderDivisionDashboard(period) {
  const divKPIs = appData.kpis.filter(k => k.dept === 'DIV');
  const revKPIs = appData.kpis.filter(k => k.isRevenue);
  const costKPIs = appData.kpis.filter(k => k.isCostSaving);
  const zeroKPIs = appData.kpis.filter(k => k.direction === 'zero' && k.dept !== 'DIV');

  // Balanced Scorecard score computation
  const bscGroups = {
    'Financial': { earned: 0, max: 0, items: [] },
    'Customer': { earned: 0, max: 0, items: [] },
    'Internal Process': { earned: 0, max: 0, items: [] },
    'Learning & Growth': { earned: 0, max: 0, items: [] }
  };
  let totalBscScore = 0;
  let totalBscMax = 0;

  divKPIs.forEach(k => {
    const w = Number(k.weight) || 0;
    const ev = evaluateKPI(k, period);
    const capPct = Math.min(100, Math.max(0, ev.pct)) / 100;
    const earned = ev.status === 'none' ? 0 : w * capPct;
    totalBscScore += earned;
    totalBscMax += w;
    if (!bscGroups[k.bsc]) bscGroups[k.bsc] = { earned: 0, max: 0, items: [] };
    bscGroups[k.bsc].earned += earned;
    bscGroups[k.bsc].max += w;
    bscGroups[k.bsc].items.push({ kpi: k, ev, earned, weight: w });
  });

  const totalRevTarget = revKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);
  const totalRevActual = revKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
  const revPct = totalRevTarget > 0 ? (totalRevActual / totalRevTarget) * 100 : 0;

  const totalCostTarget = costKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);
  const totalCostActual = costKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
  const costPct = totalCostTarget > 0 ? (totalCostActual / totalCostTarget) * 100 : 0;

  const totalAP = appData.actionPlans.length;
  const completedAP = appData.actionPlans.filter(a => a.status === 'Completed').length;
  const atRiskAP = appData.actionPlans.filter(a => a.status === 'At Risk').length;
  const avgAPProgress = totalAP > 0
    ? Math.round(appData.actionPlans.reduce((s, a) => s + getAPProgress(a), 0) / totalAP)
    : 0;

  const bscI1 = appData.kpis.find(k => k.id === 'BSC-I1');
  const bscI1Ev = bscI1 ? evaluateKPI(bscI1, period) : null;
  const hasIncidentData = bscI1Ev
    ? bscI1Ev.status !== 'none'
    : zeroKPIs.some(k => evaluateKPI(k, period).status !== 'none');
  const totalIncidents = bscI1Ev
    ? (bscI1Ev.actual ?? 0)
    : zeroKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);

  // CT Scan Sensitivity Calculations
  const ctKPI = appData.kpis.find(k => k.id === 'XRY-R1');
  const ctBaseTarget = ctKPI ? Number(ctKPI.target) : 0;
  const otherRevTarget = Math.max(0, totalRevTarget - ctBaseTarget);
  const simCTRev = (ctBaseTarget * ctSensitivityPct) / 100;
  const simTotalRev = otherRevTarget + simCTRev;
  const simVariance = simTotalRev - totalRevTarget;

  // IT Projects
  const itProjects = appData.actionPlans
    .filter(a => a.isIT)
    .sort((a, b) => {
      const rank = { Critical: 0, High: 1, Medium: 2 };
      return (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9);
    });

  const periodLabel = document.getElementById('dash-period-select')?.selectedOptions[0]?.textContent || 'YTD';

  const html = `
    <!-- 1. EXECUTIVE HERO BANNER -->
    <div class="rounded-3xl p-5 sm:p-7 text-white shadow-xl shadow-[#003463]/25 relative overflow-hidden hero-mesh"
      style="background: linear-gradient(125deg, #003463 0%, #09457a 56%, #00284d 100%);">
      <div class="absolute -right-14 -top-14 w-64 h-64 rounded-full bg-[#ff8f48]/20 blur-2xl pointer-events-none"></div>
      <div class="absolute left-1/3 -bottom-20 w-56 h-56 rounded-full bg-[#ff8f48]/15 blur-2xl pointer-events-none"></div>
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div class="space-y-2.5 max-w-3xl">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-[11px] font-bold">
              <i class="fa-solid fa-sparkles mr-1 text-[#ff8f48]"></i>ภาพรวมฝ่ายสนับสนุนทางการแพทย์ • ${escapeHtml(periodLabel)}
            </span>
            <span class="px-2.5 py-0.5 rounded-full bg-[#ff8f48]/25 border border-[#ff8f48]/45 text-[11px] font-bold">
              5 แผนก • 6 กลยุทธ์ • ${totalAP} Action Plans
            </span>
            <a href="#hospital-alignment-anchor" onclick="event.preventDefault(); document.getElementById('hospital-alignment-anchor').scrollIntoView();" class="no-print px-2.5 py-0.5 rounded-full bg-white/95 hover:bg-white text-[#003463] text-[11px] font-extrabold transition shadow-sm inline-flex items-center gap-1">
              <i class="fa-solid fa-hospital text-[#ff8f48]"></i>ดู Alignment 11 ด้าน
            </a>
          </div>
          <h2 class="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight leading-snug">
            ขับเคลื่อนการเติบโตของโรงพยาบาล ด้วยความเป็นเลิศทางคลินิกและประสิทธิภาพในการบริหารจัดการ
          </h2>
          <p class="text-xs sm:text-sm text-white/85 leading-relaxed">
            "เราจะเป็นฝ่ายสนับสนุนทางการแพทย์ที่ได้รับความไว้วางใจ ด้วยบริการที่มีคุณภาพ แม่นยำ รวดเร็ว เข้าถึงง่าย และคุ้มค่า พร้อมขับเคลื่อนโรงพยาบาลใกล้หมอ ลำพูนอย่างยั่งยืน"
          </p>
          <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-[11px] font-semibold text-white/90">
            <span><i class="fa-solid fa-user-tie mr-1.5 text-[#ff8f48]"></i>ผู้จัดการฝ่าย: ภก.ปริญญา เทพปัน</span>
            <span><i class="fa-solid fa-hospital-user mr-1.5 text-[#ff8f48]"></i>ผอ.รพ.: นพ.เทพประเสริฐ เวศกิจกุล</span>
            <span><i class="fa-regular fa-calendar mr-1.5 text-[#ff8f48]"></i>แผนปี 2570 (2027)</span>
          </div>
        </div>
        <!-- Right Radial BSC Score Gauge -->
        <div class="flex items-center gap-4 bg-white/15 backdrop-blur-md border border-white/25 rounded-3xl p-4 self-start lg:self-center">
          ${buildRadialGaugeSVG(totalBscScore, totalBscMax || 100)}
          <div class="space-y-1.5 text-xs">
            <div class="font-extrabold text-white text-sm">BSC Score 2027</div>
            <div class="text-white/80 text-[11px]">${divKPIs.length} ตัวชี้วัดระดับฝ่าย</div>
            <div class="pt-1 flex flex-col gap-1 text-[11px]">
              <span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-emerald-300"></span>เสร็จสิ้น ${completedAP}/${totalAP} แผน</span>
              <span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full ${atRiskAP > 0 ? 'bg-amber-300' : 'bg-emerald-300'}"></span>เสี่ยง/ล่าช้า ${atRiskAP} แผน</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. 5 LUMINOUS EXECUTIVE KPI CARDS -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
      <!-- Revenue -->
      <div class="surface-card card-lift rounded-3xl p-5 bg-gradient-to-br from-white via-white to-sky-50/90 border border-sky-100">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-sky-800">รายได้โครงการสะสม</span>
          <span class="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-500 text-white flex items-center justify-center shadow-md shadow-sky-500/25"><i class="fa-solid fa-baht-sign"></i></span>
        </div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="text-2xl font-extrabold text-slate-900 tabular-nums">${formatNumber(totalRevActual, 'บาท')}</span>
          <span class="text-xs font-semibold text-slate-400">บ.</span>
        </div>
        <div class="mt-3 w-full bg-sky-100/80 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-500" style="width:${Math.min(100, revPct)}%"></div>
        </div>
        <p class="text-[11px] text-slate-500 mt-2 flex justify-between">
          <span>เป้า ${formatNumber(totalRevTarget, 'บาท')} บ.</span>
          <span class="font-bold text-sky-600 tabular-nums">${revPct.toFixed(1)}%</span>
        </p>
      </div>

      <!-- Cost Saving -->
      <div class="surface-card card-lift rounded-3xl p-5 bg-gradient-to-br from-white via-white to-emerald-50/90 border border-emerald-100">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-emerald-800">ผลประหยัดต้นทุนสะสม</span>
          <span class="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/25"><i class="fa-solid fa-piggy-bank"></i></span>
        </div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="text-2xl font-extrabold text-slate-900 tabular-nums">${formatNumber(totalCostActual, 'บาท')}</span>
          <span class="text-xs font-semibold text-slate-400">บ.</span>
        </div>
        <div class="mt-3 w-full bg-emerald-100/80 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500" style="width:${Math.min(100, costPct)}%"></div>
        </div>
        <p class="text-[11px] text-slate-500 mt-2 flex justify-between">
          <span>เป้า ${formatNumber(totalCostTarget, 'บาท')} บ.</span>
          <span class="font-bold text-emerald-600 tabular-nums">${costPct.toFixed(1)}%</span>
        </p>
      </div>

      <!-- Action Plan -->
      <div class="surface-card card-lift rounded-3xl p-5 bg-gradient-to-br from-white via-white to-violet-50/90 border border-violet-100">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-violet-800">ความคืบหน้า Action Plan</span>
          <span class="w-9 h-9 rounded-2xl bg-gradient-to-br from-violet-400 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-violet-500/25"><i class="fa-solid fa-list-check"></i></span>
        </div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="text-2xl font-extrabold text-slate-900 tabular-nums">${avgAPProgress}%</span>
          <span class="text-xs font-semibold text-slate-400">(${completedAP}/${totalAP} เสร็จ)</span>
        </div>
        <div class="mt-3 w-full bg-violet-100/80 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-500" style="width:${Math.min(100, avgAPProgress)}%"></div>
        </div>
        <p class="text-[11px] text-slate-500 mt-2">เป้าหมายความสำเร็จสิ้นปี ≥ 90%</p>
      </div>

      <!-- BSC Pass Rate -->
      <div class="surface-card card-lift rounded-3xl p-5 bg-gradient-to-br from-white via-white to-amber-50/80 border border-amber-100">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-amber-800">KPI ระดับฝ่ายผ่านเกณฑ์</span>
          <span class="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/25"><i class="fa-solid fa-bullseye"></i></span>
        </div>
        ${(() => {
          const evs = divKPIs.map(k => evaluateKPI(k, period));
          const measured = evs.filter(e => e.status !== 'none');
          const gCount = measured.filter(e => e.status === 'green').length;
          const yCount = measured.filter(e => e.status === 'yellow').length;
          const pct = measured.length ? (gCount / measured.length) * 100 : 0;
          return `
            <div class="mt-3 flex items-baseline gap-1.5">
              <span class="text-2xl font-extrabold text-slate-900 tabular-nums">${gCount}/${measured.length}</span>
              <span class="text-xs font-semibold text-amber-600 tabular-nums">${measured.length ? `(${pct.toFixed(0)}%)` : '(รอข้อมูล)'}</span>
            </div>
            <div class="mt-3 w-full bg-amber-100/80 rounded-full h-2 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500" style="width:${pct}%"></div>
            </div>
            <p class="text-[11px] text-slate-500 mt-2">เขียว ${gCount} • เหลือง ${yCount} • กรอกแล้ว ${measured.length}/${divKPIs.length} ข้อ</p>
          `;
        })()}
      </div>

      <!-- Zero Incident Safety -->
      <div class="surface-card card-lift rounded-3xl p-5 bg-gradient-to-br from-white via-white ${!hasIncidentData ? 'to-slate-50/90 border-slate-200' : totalIncidents === 0 ? 'to-emerald-50/90 border-emerald-100' : 'to-rose-50/90 border-rose-200'}">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold ${!hasIncidentData ? 'text-slate-600' : totalIncidents === 0 ? 'text-emerald-800' : 'text-rose-800'}">เหตุรุนแรงที่ป้องกันได้</span>
          <span class="w-9 h-9 rounded-2xl ${!hasIncidentData ? 'bg-slate-400 shadow-slate-400/20' : totalIncidents === 0 ? 'bg-gradient-to-br from-emerald-400 to-green-500 shadow-emerald-500/25' : 'bg-gradient-to-br from-rose-400 to-red-500 shadow-rose-500/25'} text-white flex items-center justify-center shadow-md">
            <i class="fa-solid fa-shield-heart"></i>
          </span>
        </div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="text-3xl font-extrabold ${!hasIncidentData ? 'text-slate-500' : totalIncidents === 0 ? 'text-emerald-600' : 'text-rose-600'} tabular-nums">${hasIncidentData ? totalIncidents : '–'}</span>
          <span class="text-xs font-semibold text-slate-400">ครั้ง (เป้า = 0)</span>
        </div>
        <div class="mt-2.5">
          ${!hasIncidentData
            ? '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-200">รอข้อมูล</span>'
            : totalIncidents === 0
            ? '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100/80 text-emerald-700 border border-emerald-200"><i class="fa-solid fa-check"></i> Zero Incident</span>'
            : '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200"><i class="fa-solid fa-triangle-exclamation"></i> ต้องทำ RCA ทันที</span>'
          }
        </div>
        <p class="text-[11px] text-slate-500 mt-1.5">แพ้ยา, ผลแล็บ, ผิดข้าง, อาหาร</p>
      </div>
    </div>

    <!-- 3. 4 PERSPECTIVES BALANCED SCORECARD CARDS -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      ${[
        { key: 'Financial', label: `1. Financial (${BSC_LABELS['Financial']})`, grad: 'from-sky-400 to-blue-500', text: 'text-sky-700', bg: 'bg-sky-100', track: 'bg-sky-100/70', icon: 'fa-coins' },
        { key: 'Customer', label: `2. Customer (${BSC_LABELS['Customer']})`, grad: 'from-amber-400 to-orange-500', text: 'text-amber-700', bg: 'bg-amber-100', track: 'bg-amber-100/70', icon: 'fa-face-smile' },
        { key: 'Internal Process', label: `3. Internal Process (${BSC_LABELS['Internal Process']})`, grad: 'from-violet-400 to-indigo-500', text: 'text-violet-700', bg: 'bg-violet-100', track: 'bg-violet-100/70', icon: 'fa-gears' },
        { key: 'Learning & Growth', label: `4. Learning & Growth (${BSC_LABELS['Learning & Growth']})`, grad: 'from-emerald-400 to-teal-500', text: 'text-emerald-700', bg: 'bg-emerald-100', track: 'bg-emerald-100/70', icon: 'fa-graduation-cap' }
      ].map(p => {
        const g = bscGroups[p.key] || { earned: 0, max: 0, items: [] };
        const pct = g.max > 0 ? (g.earned / g.max) * 100 : 0;
        return `
          <a href="#bsc-table-anchor" onclick="event.preventDefault(); document.getElementById('bsc-table-anchor').scrollIntoView();" class="surface-card card-lift rounded-2xl p-4 block">
            <div class="flex items-center justify-between mb-2.5">
              <span class="text-xs font-bold text-slate-800 flex items-center gap-2">
                <span class="w-8 h-8 rounded-xl ${p.bg} ${p.text} flex items-center justify-center"><i class="fa-solid ${p.icon}"></i></span>
                ${p.label}
              </span>
              <span class="text-xs font-extrabold ${p.text} tabular-nums">${g.earned.toFixed(1)}/${g.max}</span>
            </div>
            <div class="w-full ${p.track} rounded-full h-2.5 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r ${p.grad}" style="width:${Math.min(100, pct)}%"></div>
            </div>
            <div class="flex justify-between text-[11px] text-slate-500 mt-1.5">
              <span>${g.items.length} ตัวชี้วัด</span>
              <span class="font-bold ${p.text} tabular-nums">${pct.toFixed(0)}%</span>
            </div>
          </a>
        `;
      }).join('')}
    </div>

    <!-- 4. 5 DEPARTMENTS PERFORMANCE CARDS (Clickable Drill-Down) -->
    <div class="surface-card rounded-3xl p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 class="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
            <i class="fa-solid fa-layer-group text-[#ff8f48]"></i>
            สรุปผลงานรายแผนกทั้ง 5 แผนก (คลิกการ์ดเพื่อเจาะลึก)
          </h3>
          <p class="text-xs text-slate-500">เปรียบเทียบอัตรา KPI ผ่านเกณฑ์, รายได้โครงการ, ผลประหยัดต้นทุน และความคืบหน้า Action Plan</p>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
        ${['PHA', 'LAB', 'XRY', 'PHT', 'NUT'].map(code => {
          const d = DEPARTMENTS[code];
          const dKPIs = appData.kpis.filter(k => k.dept === code);
          const evals = dKPIs.map(k => evaluateKPI(k, period));
          const measuredEvals = evals.filter(e => e.status !== 'none');
          const greenCount = measuredEvals.filter(e => e.status === 'green').length;
          const passRate = measuredEvals.length ? Math.round((greenCount / measuredEvals.length) * 100) : 0;

          const dRevKPIs = dKPIs.filter(k => k.isRevenue);
          const dRevActual = dRevKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
          const dRevTarget = dRevKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);

          const dCostKPIs = dKPIs.filter(k => k.isCostSaving);
          const dCostActual = dCostKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
          const dCostTarget = dCostKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);

          const dAPs = appData.actionPlans.filter(a => a.dept === code);
          const dAPAvg = dAPs.length ? Math.round(dAPs.reduce((s, a) => s + getAPProgress(a), 0) / dAPs.length) : 0;

          return `
            <div onclick="setDashScope('${code}')"
              class="cursor-pointer group card-lift rounded-2xl border border-slate-200/80 hover:border-[#ff8f48]/50 bg-white p-4 relative overflow-hidden">
              <div class="absolute inset-x-0 top-0 h-1.5" style="background: linear-gradient(90deg, ${d.gradFrom}, ${d.gradTo});"></div>
              <div class="flex items-center justify-between pt-1 mb-2.5">
                <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold border ${d.badgeClass}">
                  <i class="fa-solid ${d.icon} mr-1"></i>${code}
                </span>
                <span class="text-[11px] font-bold group-hover:translate-x-1 transition-transform" style="color:${d.color}">
                  ดูละเอียด <i class="fa-solid fa-arrow-right text-[9px]"></i>
                </span>
              </div>
              <h4 class="text-sm font-extrabold text-slate-900 truncate">${d.name}</h4>
              <p class="text-[11px] text-slate-500 truncate mb-3">หน. ${d.head}</p>
              <div class="space-y-2 text-xs">
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">KPI ผ่านเป้า</span>
                  <span class="font-bold tabular-nums px-2 py-0.5 rounded-full text-[11px] ${!measuredEvals.length ? 'bg-slate-100 text-slate-500' : passRate >= 80 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${measuredEvals.length ? `${greenCount}/${measuredEvals.length} (${passRate}%)` : `รอข้อมูล (0/${evals.length})`}</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">รายได้สะสม</span>
                  <span class="font-bold text-slate-800 tabular-nums text-[11px]">${formatNumber(dRevActual, 'บาท')} / ${formatNumber(dRevTarget, 'บาท')}</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-slate-500">ประหยัดต้นทุน</span>
                  <span class="font-bold text-emerald-700 tabular-nums text-[11px]">${dCostTarget > 0 ? formatNumber(dCostActual, 'บาท') + ' บ.' : '–'}</span>
                </div>
                <div class="pt-1">
                  <div class="flex justify-between text-[11px] mb-1">
                    <span class="text-slate-500">Action Plan (${dAPs.length})</span>
                    <span class="font-extrabold tabular-nums" style="color:${d.color}">${dAPAvg}%</span>
                  </div>
                  <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div class="h-full rounded-full" style="width:${dAPAvg}%; background: linear-gradient(90deg, ${d.gradFrom}, ${d.gradTo});"></div>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- 5. INTERACTIVE ANALYTICS CHARTS (2x2 GRID) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Chart 1: Monthly Revenue vs Cost Saving -->
      <div class="lg:col-span-7 surface-card rounded-3xl p-5 flex flex-col">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 class="text-sm font-extrabold text-slate-900">แนวโน้มรายได้โครงการ vs ผลประหยัดต้นทุนรายเดือน</h3>
            <p class="text-[11px] text-slate-500">เปรียบเทียบกับเป้ารายได้เฉลี่ยต่อเดือน (${formatNumber(totalRevTarget / 12, 'บาท')} บาท/เดือน)</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">ม.ค. – ธ.ค. 2570</span>
        </div>
        <div class="relative h-72 w-full"><canvas id="chart-monthly-finance"></canvas></div>
      </div>

      <!-- Chart 2: 9 Revenue Initiatives Progress -->
      <div class="lg:col-span-5 surface-card rounded-3xl p-5 flex flex-col">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h3 class="text-sm font-extrabold text-slate-900">ความคืบหน้าโครงการสร้างรายได้ (${revKPIs.length} โครงการ)</h3>
            <p class="text-[11px] text-slate-500">ยอดสะสมจริงเทียบเป้าหมายปี 2570 (รวม ${formatNumber(totalRevTarget, 'บาท')} บ.)</p>
          </div>
        </div>
        <div class="relative h-72 w-full"><canvas id="chart-revenue-projects"></canvas></div>
      </div>

      <!-- Chart 3: Cost Saving Breakdown Doughnut -->
      <div class="lg:col-span-5 surface-card rounded-3xl p-5 flex flex-col">
        <div class="mb-3">
          <h3 class="text-sm font-extrabold text-slate-900">สัดส่วนผลประหยัดต้นทุน (${costKPIs.length} มาตรการ)</h3>
          <p class="text-[11px] text-slate-500">เป้าหมายรวม ${formatNumber(totalCostTarget, 'บาท')} บาท/ปี</p>
        </div>
        <div id="chart-cost-donut-wrap" class="relative h-64 w-full"><canvas id="chart-cost-donut"></canvas></div>
      </div>

      <!-- Chart 4: 6 Strategic Pillars Progress Bar -->
      <div class="lg:col-span-7 surface-card rounded-3xl p-5 flex flex-col">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 class="text-sm font-extrabold text-slate-900">ความคืบหน้าตาม 6 กลยุทธ์หลัก (S1–S6)</h3>
            <p class="text-[11px] text-slate-500">เฉลี่ยจาก Action Plan ทั้ง ${totalAP} แผนงาน (เป้าหมาย ≥ 90%)</p>
          </div>
          <button type="button" onclick="switchMainTab('action-plan')" class="text-xs font-bold text-[#003463] hover:text-[#ff8f48] hover:underline">
            จัดการแผนงาน <i class="fa-solid fa-arrow-right text-[10px]"></i>
          </button>
        </div>
        <div class="relative h-64 w-full"><canvas id="chart-strategies"></canvas></div>
      </div>
    </div>

    <!-- 6. CT SCAN SENSITIVITY SIMULATOR & IT TRANSFORMATION TRACKER -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- CT Scan Sensitivity Simulator -->
      <div class="lg:col-span-5 surface-card rounded-3xl p-5 bg-gradient-to-br from-white via-[#fff5ee]/70 to-slate-50/80 space-y-4">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="px-2.5 py-0.5 rounded-full bg-[#fff5ee] text-[#003463] border border-[#ff8f48]/35 text-[10px] font-bold">Executive Risk Simulator</span>
            <h3 class="text-sm sm:text-base font-extrabold text-[#003463] mt-1.5">จำลองความอ่อนไหวรายได้ CT Scan</h3>
            <p class="text-[11px] text-slate-500">${ctKPI && totalRevTarget > 0 ? `CT Scan คิดเป็น ${(ctBaseTarget / totalRevTarget * 100).toFixed(1)}% ของเป้ารายได้ทั้งฝ่าย (สมมติโครงการอื่นทำได้ 100%)` : 'ยังไม่มีข้อมูล KPI รายได้ CT Scan'}</p>
          </div>
          <span class="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#003463] to-[#0b4a82] text-[#ff8f48] flex items-center justify-center shadow-md shrink-0">
            <i class="fa-solid fa-sliders"></i>
          </span>
        </div>

        <div class="bg-white rounded-2xl p-4 border border-[#003463]/10 space-y-3 shadow-sm">
          <div class="flex items-center justify-between text-xs font-bold">
            <span class="text-slate-600">สัดส่วนทำได้ของ CT Scan:</span>
            <span id="ct-sim-pct" class="text-lg font-extrabold text-[#003463] tabular-nums">${ctSensitivityPct}%</span>
          </div>
          <input type="range" min="70" max="130" step="5" value="${ctSensitivityPct}"
            oninput="updateCTSimulator(this.value)" class="w-full ct-slider" />
          <div class="flex items-center justify-between gap-1.5">
            ${[80, 90, 100, 110, 120].map(p => `
              <button type="button" onclick="updateCTSimulator(${p}, true)"
                class="flex-1 py-1 rounded-lg text-[11px] font-bold border transition ${
                  Number(ctSensitivityPct) === p ? 'bg-[#003463] text-white border-[#003463]' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-[#fff5ee] hover:text-[#003463]'
                }">${p}%</button>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="bg-white rounded-2xl p-3.5 border border-sky-100 shadow-sm">
            <div class="text-[11px] font-semibold text-slate-500">รายได้รวมฝ่าย (จำลอง)</div>
            <div id="ct-sim-total" class="text-xl font-extrabold text-slate-900 tabular-nums mt-1">${formatNumber(simTotalRev, 'บาท')}</div>
            <div class="text-[10px] text-slate-400">บาท / ปี</div>
          </div>
          <div class="bg-white rounded-2xl p-3.5 border border-sky-100 shadow-sm">
            <div class="text-[11px] font-semibold text-slate-500">ผลต่างจากเป้ารายได้รวม</div>
            <div id="ct-sim-var" class="text-xl font-extrabold tabular-nums mt-1 ${simVariance >= 0 ? 'text-emerald-600' : 'text-rose-500'}">
              ${simVariance >= 0 ? '+' : ''}${formatNumber(simVariance, 'บาท')}
            </div>
            <div id="ct-sim-status" class="text-[10px] font-bold ${simVariance >= 0 ? 'text-emerald-600' : 'text-rose-500'}">
              ${!ctKPI ? 'ยังไม่มีข้อมูล' : simVariance >= 0 ? 'บรรลุ/เกินเป้าหมาย' : 'ต่ำกว่าเป้าหมาย'}
            </div>
          </div>
        </div>
      </div>

      <!-- IT & Digital Transformation Tracker -->
      <div class="lg:col-span-7 surface-card rounded-3xl p-5 space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <i class="fa-solid fa-microchip text-violet-500"></i>
              Digital Transformation & IT Priority Tracker (${itProjects.length} โครงการ)
            </h3>
            <p class="text-[11px] text-slate-500">จัดลำดับความสำคัญตามความปลอดภัยผู้ป่วย ผลกระทบทางการเงิน และความพร้อม (คลิกเพื่อดู Timeline)</p>
          </div>
        </div>
        <div class="space-y-2 max-h-[300px] overflow-y-auto pr-1">
          ${itProjects.map((ap, i) => {
            const d = DEPARTMENTS[ap.dept] || DEPARTMENTS.DIV;
            const pBadge = ap.priority === 'Critical'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : ap.priority === 'High'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-sky-50 text-sky-700 border-sky-200';
            return `
              <div onclick="jumpToAPTimeline('${ap.id}')"
                class="cursor-pointer group rounded-2xl border border-slate-200/80 hover:border-violet-300 bg-white p-3 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="w-7 h-7 rounded-xl bg-violet-100 text-violet-700 text-xs font-extrabold flex items-center justify-center shrink-0">#${i + 1}</span>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="font-bold text-xs text-slate-900 truncate group-hover:text-violet-700 transition">${escapeHtml(ap.title)}</span>
                      <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${d.badgeClass}">${ap.dept}</span>
                      <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${pBadge}">${ap.priority}</span>
                    </div>
                    <p class="text-[11px] text-slate-500 truncate mt-0.5">${escapeHtml(ap.quarter)} • ${escapeHtml(ap.notes || ap.kr)}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2.5 shrink-0 w-full sm:w-40">
                  <div class="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div class="h-full rounded-full ${ap.status === 'Completed' ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#003463] to-[#ff8f48]'}" style="width:${getAPProgress(ap)}%"></div>
                  </div>
                  <span class="text-xs font-extrabold text-slate-800 tabular-nums w-9 text-right">${getAPProgress(ap)}%</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- 7. FULL 14 BALANCED SCORECARD TABLE -->
    <div id="bsc-table-anchor" class="surface-card rounded-3xl overflow-hidden scroll-mt-24">
      <div class="px-5 py-4 bg-gradient-to-r from-[#fff5ee] via-white to-slate-50 border-b border-[#003463]/10 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm sm:text-base font-extrabold text-[#003463] flex items-center gap-2">
            <i class="fa-solid fa-award text-[#ff8f48]"></i>
            ตารางตัวชี้วัดระดับฝ่าย Balanced Scorecard 2027 (${divKPIs.length} KPIs / ${totalBscMax} คะแนน)
          </h3>
          <p class="text-[11px] text-slate-500">คะแนนประเมินจริงสะสมปัจจุบัน: <strong class="text-[#003463]">${totalBscScore.toFixed(1)} / ${totalBscMax} คะแนน</strong></p>
        </div>
        <button type="button" onclick="switchMainTab('kpi-entry', { kpiDept: 'DIV' })"
          class="px-3 py-1.5 rounded-xl bg-white hover:bg-[#fff5ee] text-[#003463] border border-[#003463]/20 text-xs font-bold transition shadow-sm no-print">
          <i class="fa-solid fa-pen-to-square mr-1 text-[#ff8f48]"></i> แก้ไขตัวเลข
        </button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[850px]">
          <thead class="table-head-grad text-white text-[11px]">
            <tr>
              <th class="py-3 px-4">มุมมอง BSC</th>
              <th class="py-3 px-4">ตัวชี้วัด (KPI)</th>
              <th class="py-3 px-3 text-center">เป้าหมาย 2570</th>
              <th class="py-3 px-3 text-center">ปีฐาน 2569</th>
              <th class="py-3 px-3 text-right">ผลสะสม</th>
              <th class="py-3 px-3 text-center w-36">% ความสำเร็จ</th>
              <th class="py-3 px-3 text-center">คะแนน / น้ำหนัก</th>
              <th class="py-3 px-3 text-center">สถานะ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs bg-white">
            ${divKPIs.map(k => {
              const ev = evaluateKPI(k, period);
              const w = Number(k.weight) || 0;
              const earned = ev.status === 'none' ? 0 : w * (Math.min(100, ev.pct) / 100);
              const bscBadge = getPerspectiveStyle(k.bsc).badge;
              return `
                <tr class="hover:bg-[#fff5ee]/60 transition">
                  <td class="py-2.5 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${bscBadge} whitespace-nowrap">${escapeHtml(k.bsc)}</span></td>
                  <td class="py-2.5 px-4 font-bold text-slate-800">${escapeHtml(k.name)}${k.id === 'BSC-L1' && period !== 'YTD' ? ' <span class="text-[10px] font-normal text-slate-400">(สะสมถึงเดือนล่าสุดในช่วง)</span>' : ''}</td>
                  <td class="py-2.5 px-3 text-center font-semibold text-slate-700 whitespace-nowrap tabular-nums">${escapeHtml(formatTargetText(k))}</td>
                  <td class="py-2.5 px-3 text-center text-slate-500 text-[11px]">${escapeHtml(k.baseline || '-')}</td>
                  <td class="py-2.5 px-3 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">${ev.actual !== null ? formatNumber(ev.actual, k.unit) + ' ' + escapeHtml(k.unit || '') : '-'}</td>
                  <td class="py-2.5 px-3">
                    <div class="flex items-center gap-2">
                      <div class="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div class="h-full rounded-full ${ev.status === 'green' ? 'bg-emerald-500' : ev.status === 'yellow' ? 'bg-amber-400' : ev.status === 'red' ? 'bg-rose-500' : 'bg-slate-300'}" style="width:${Math.min(100, ev.pct)}%"></div>
                      </div>
                      <span class="text-[11px] font-bold tabular-nums w-12 text-right">${ev.status === 'none' ? '-' : pctText(ev.pct)}</span>
                    </div>
                  </td>
                  <td class="py-2.5 px-3 text-center font-extrabold tabular-nums text-[#003463]">${earned.toFixed(1)} <span class="text-slate-400 font-normal">/ ${w}</span></td>
                  <td class="py-2.5 px-3 text-center">${getStatusBadge(ev.status)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 8. INTERACTIVE HOSPITAL KPI ALIGNMENT (11 DIMENSIONS) -->
    <div id="hospital-alignment-anchor" class="surface-card rounded-3xl overflow-hidden scroll-mt-24">
      <div id="hospital-alignment-container"></div>
    </div>
  `;

  document.getElementById('dashboard-content').innerHTML = html;
  renderHospitalAlignmentSection(period);
  buildDivisionCharts(period, revKPIs, costKPIs, totalRevTarget);
}

/* ============ HOSPITAL KPI ALIGNMENT (11 DIMENSIONS) — INTERACTIVE MODULE ============ */
function setAlignmentViewMode(mode) {
  alignViewMode = mode;
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  renderHospitalAlignmentSection(period);
}

function setAlignmentPerspective(p) {
  alignPerspective = p;
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  renderHospitalAlignmentSection(period);
}

function setAlignmentDeptFilter(code) {
  alignDeptFilter = code;
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  renderHospitalAlignmentSection(period);
}

function setAlignmentStatusFilter(status) {
  alignStatusFilter = (alignStatusFilter === status && status !== 'ALL') ? 'ALL' : status;
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  renderHospitalAlignmentSection(period);
}

/* ด้าน Alignment ของ KPI: ใช้ค่าที่เลือกในฟอร์ม ถ้ายังไม่เคยเลือกใช้ผังตั้งต้นใน HOSPITAL_ALIGNMENT */
function getKPIAlignCodes(kpi) {
  if (Array.isArray(kpi.alignCodes)) return kpi.alignCodes;
  return HOSPITAL_ALIGNMENT.filter(i => i.relatedKpiIds.includes(kpi.id)).map(i => i.code);
}

/* ดึงรายการ KPI ที่เชื่อมโยงกับเป้าหมายโรงพยาบาลแต่ละด้าน (ข้อ #10 ดึง KPI รายแผนกทั้งหมดแบบไดนามิก) */
function getAlignmentRelatedKPIs(item) {
  if (!item) return [];
  if (item.no === 10) return appData.kpis.filter(k => k.dept !== 'DIV');
  const rank = k => { const i = item.relatedKpiIds.indexOf(k.id); return i < 0 ? 999 : i; };
  return appData.kpis.filter(k => getKPIAlignCodes(k).includes(item.code)).sort((a, b) => rank(a) - rank(b));
}

/* ด้าน Alignment ของ Action Plan = ด้านที่เลือกเอง + ด้านของ KPI ที่เลือก (รหัส AP-01…AP-34 เดิมยังใช้ผังตั้งต้นได้) */
function getAPOwnAlignCodes(ap) {
  if (Array.isArray(ap.alignCodes)) return ap.alignCodes;
  return HOSPITAL_ALIGNMENT.filter(i => i.relatedApIds.includes(ap.id)).map(i => i.code);
}
function getAPAlignCodes(ap) {
  const own = getAPOwnAlignCodes(ap);
  const viaKPI = getAPKPIs(ap).flatMap(getKPIAlignCodes);
  return HOSPITAL_ALIGNMENT.map(i => i.code).filter(c => own.includes(c) || viaKPI.includes(c));
}
function getAPKPIs(ap) {
  return (ap.kpiIds || []).map(id => appData.kpis.find(k => k.id === id)).filter(Boolean);
}

/* รายการช่องเลือกในฟอร์ม KPI และ Action Plan */
function buildCheckList(name, options, selected) {
  if (!options.length) return '<div class="text-slate-400 font-semibold">ไม่มีรายการให้เลือก</div>';
  return options.map(o => `
    <label class="flex items-start gap-2 font-medium text-slate-700 cursor-pointer">
      <input type="checkbox" name="${name}" value="${escapeHtml(o.value)}" ${selected.includes(o.value) ? 'checked' : ''} class="mt-0.5 rounded border-[#003463]/30 text-[#003463] focus:ring-[#ff8f48]" />
      <span><strong>${escapeHtml(o.value)}</strong> ${escapeHtml(o.label)}</span>
    </label>`).join('');
}
function getCheckedValues(name) {
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(el => el.value);
}
function renderAlignmentPicker(boxId, name, selected, includeDeptKPI) {
  document.getElementById(boxId).innerHTML = buildCheckList(name,
    HOSPITAL_ALIGNMENT.filter(i => includeDeptKPI || i.no !== 10).map(i => ({ value: i.code, label: i.hospKpi })), selected);
}

/* สรุปจำนวนและรายชื่อ KPI ที่ผ่านเป้า / ยังไม่ผ่านเป้า (เฝ้าระวัง + ต่ำกว่าเป้า) / รอข้อมูล */
function getAlignmentKPIBreakdown(item, period = 'YTD') {
  const kpis = getAlignmentRelatedKPIs(item);
  const entries = kpis.map(kpi => ({ kpi, ev: evaluateKPI(kpi, period) }));
  const passed = entries.filter(e => e.ev.status === 'green');
  const failed = entries.filter(e => e.ev.status === 'red');
  const warning = entries.filter(e => e.ev.status === 'yellow');
  const pending = entries.filter(e => e.ev.status === 'none');
  // เรียงรายการที่ต่ำกว่าเป้า (red) ไว้ก่อนเฝ้าระวัง (yellow) เพื่อให้เห็นประเด็นเร่งด่วนทันที
  const notPassed = [...failed, ...warning];
  const measured = passed.length + notPassed.length;
  const passPct = measured > 0 ? Math.round((passed.length / measured) * 100) : 0;
  return { all: entries, passed, failed, warning, notPassed, pending, measured, passPct };
}

/* คำนวณข้อความแสดงส่วนต่างจากเป้าหมายอย่างชัดเจน */
function getKPIGapText(kpi, ev) {
  if (!ev || ev.status === 'none' || ev.actual === null) return 'ยังไม่ได้บันทึกข้อมูล';
  const unit = kpi.unit ? ` ${kpi.unit}` : '';
  if (kpi.direction === 'zero') {
    return ev.actual === 0
      ? 'ปลอดอุบัติการณ์ (0)'
      : `เกินเกณฑ์ +${formatNumber(ev.actual, kpi.unit)}${unit}`;
  }
  if (kpi.direction === 'lower') {
    const diff = ev.expectedTarget - ev.actual;
    return diff >= 0
      ? `ดีกว่าเป้า ${formatNumber(diff, kpi.unit)}${unit}`
      : `เกินเป้า +${formatNumber(Math.abs(diff), kpi.unit)}${unit}`;
  }
  const diff = ev.actual - ev.expectedTarget;
  return diff >= 0
    ? `เกินเป้า +${formatNumber(diff, kpi.unit)}${unit}`
    : `ขาดอีก ${formatNumber(Math.abs(diff), kpi.unit)}${unit}`;
}

/* กระโดดจากรายการ KPI ใน Modal ไปยังแถวกรอกข้อมูลในแท็บ 2 โดยตรง */
function jumpToKPIEntryRow(kpiId) {
  const kpi = appData.kpis.find(k => k.id === kpiId);
  if (!kpi) return;
  closeModal('modal-alignment-detail');
  currentKPIEntryDept = kpi.dept || 'ALL';
  const searchEl = document.getElementById('kpi-search');
  const bscEl = document.getElementById('kpi-filter-bsc');
  const stEl = document.getElementById('kpi-filter-status');
  if (searchEl) searchEl.value = '';
  if (bscEl) bscEl.value = 'ALL';
  if (stEl) stEl.value = 'ALL';
  switchMainTab('kpi-entry');
  setTimeout(() => {
    const row = document.querySelector(`tr[data-kpi-row="${kpiId}"]`);
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      row.classList.add('ring-2', 'ring-[#ff8f48]', 'bg-[#fff5ee]');
      setTimeout(() => row.classList.remove('ring-2', 'ring-[#ff8f48]', 'bg-[#fff5ee]'), 2000);
    }
  }, 150);
}

function renderHospitalAlignmentSection(period = 'YTD') {
  const container = document.getElementById('hospital-alignment-container');
  if (!container) return;

  const allEvaluated = HOSPITAL_ALIGNMENT.map((item, idx) => {
    const linked = appData.kpis.find(k => k.id === item.kpiId);
    const ev = linked ? evaluateKPI(linked, period) : { status: 'none', actual: null, pct: 0 };
    const breakdown = getAlignmentKPIBreakdown(item, period);
    return { ...item, idx, linked, ev, breakdown };
  });

  const greenCnt = allEvaluated.filter(x => x.ev.status === 'green').length;
  const yellowCnt = allEvaluated.filter(x => x.ev.status === 'yellow').length;
  const redCnt = allEvaluated.filter(x => x.ev.status === 'red').length;
  const hasFailDimCnt = allEvaluated.filter(x => x.breakdown.notPassed.length > 0).length;
  const allPassDimCnt = allEvaluated.filter(x => x.breakdown.all.length > 0 && x.breakdown.notPassed.length === 0 && x.breakdown.pending.length === 0).length;
  const proxyCnt = allEvaluated.filter(x => x.isProxy).length;
  const stretchCnt = allEvaluated.filter(x => x.isStretch).length;

  const filtered = allEvaluated.filter(x => {
    if (alignPerspective !== 'ALL' && x.perspective !== alignPerspective) return false;
    if (alignDeptFilter !== 'ALL' && !x.depts.includes(alignDeptFilter)) return false;
    if (alignStatusFilter === 'has_fail' && x.breakdown.notPassed.length === 0) return false;
    if (alignStatusFilter === 'all_pass' && !(x.breakdown.all.length > 0 && x.breakdown.notPassed.length === 0 && x.breakdown.pending.length === 0)) return false;
    if (['green', 'yellow', 'red'].includes(alignStatusFilter) && x.ev.status !== alignStatusFilter) return false;
    return true;
  });

  const perspPills = [
    { k: 'ALL', label: 'ทั้งหมด (11)' },
    { k: 'Financial', label: 'Financial (2)' },
    { k: 'Customer', label: 'Customer (3)' },
    { k: 'Internal Process', label: 'Internal (4)' },
    { k: 'Learning & Growth', label: 'Learning (2)' }
  ];

  const chipCls = (key, activeCls, baseCls) =>
    `px-2.5 py-1 rounded-full border transition cursor-pointer ${alignStatusFilter === key ? `${activeCls} ring-2 ring-offset-1 ring-[#ff8f48]/60 shadow-sm` : `${baseCls} hover:opacity-85`}`;

  const headerHTML = `
    <div class="px-5 py-4 bg-gradient-to-r from-[#fff5ee] via-white to-slate-50 border-b border-[#003463]/10 space-y-3.5">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-sm sm:text-base font-extrabold text-[#003463] flex items-center gap-2">
              <span class="w-8 h-8 rounded-xl bg-gradient-to-br from-[#003463] to-[#0b4a82] text-[#ff8f48] flex items-center justify-center shadow-sm"><i class="fa-solid fa-hospital text-sm"></i></span>
              Hospital KPI Alignment (เชื่อมโยงเป้าหมายโรงพยาบาล 11 ด้าน)
            </h3>
            <span class="px-2.5 py-0.5 rounded-full bg-white text-[#b84f0c] border border-[#ff8f48]/35 text-[10px] font-bold">
              เชื่อมโยงครบ 11 / 11 ด้าน (100%)
            </span>
          </div>
          <p class="text-[11px] text-slate-600 mt-1">
            คลิกที่ป้าย <strong>ผ่านเป้า / ยังไม่ผ่านเป้า</strong> หรือการ์ดใดก็ได้เพื่อดูรายชื่อ <strong>KPI ที่ผ่านและยังไม่ผ่านเป้า</strong> พร้อมส่วนต่างจากเป้าหมายทันที
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 no-print">
          <div class="bg-white/90 border border-[#003463]/15 p-1 rounded-xl flex items-center shadow-sm">
            <button type="button" onclick="setAlignmentViewMode('grid')"
              class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${alignViewMode === 'grid' ? 'bg-[#003463] text-white shadow-sm' : 'text-slate-600 hover:text-[#003463]'}">
              <i class="fa-solid fa-grip mr-1"></i>การ์ด
            </button>
            <button type="button" onclick="setAlignmentViewMode('matrix')"
              class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${alignViewMode === 'matrix' ? 'bg-[#003463] text-white shadow-sm' : 'text-slate-600 hover:text-[#003463]'}">
              <i class="fa-solid fa-table mr-1"></i>Master Matrix
            </button>
          </div>
          <button type="button" onclick="exportAlignmentToXLSX()"
            class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition flex items-center gap-1.5">
            <i class="fa-solid fa-file-excel"></i>ส่งออก .xlsx
          </button>
        </div>
      </div>

      <!-- Clickable Status Summary & Pass/Fail Filter Strip -->
      <div class="flex flex-wrap items-center gap-2 text-[11px] font-bold">
        <button type="button" onclick="setAlignmentStatusFilter('ALL')"
          class="${chipCls('ALL', 'bg-slate-800 text-white border-slate-800', 'bg-white text-slate-700 border-slate-200')}">
          ทั้งหมด (11)
        </button>
        <button type="button" onclick="setAlignmentStatusFilter('all_pass')"
          class="${chipCls('all_pass', 'bg-emerald-600 text-white border-emerald-600', 'bg-emerald-50 text-emerald-700 border-emerald-200')}">
          <i class="fa-solid fa-circle-check mr-1"></i>ผ่านครบทุก KPI ${allPassDimCnt} ด้าน
        </button>
        <button type="button" onclick="setAlignmentStatusFilter('has_fail')"
          class="${chipCls('has_fail', 'bg-rose-600 text-white border-rose-600', 'bg-rose-50 text-rose-700 border-rose-200')}">
          <i class="fa-solid fa-triangle-exclamation mr-1"></i>มี KPI ยังไม่ผ่าน ${hasFailDimCnt} ด้าน
        </button>
        <button type="button" onclick="setAlignmentStatusFilter('green')"
          class="${chipCls('green', 'bg-emerald-600 text-white border-emerald-600', 'bg-white text-emerald-700 border-emerald-200')}">
          เป้าหลักผ่าน ${greenCnt}
        </button>
        <button type="button" onclick="setAlignmentStatusFilter('yellow')"
          class="${chipCls('yellow', 'bg-amber-500 text-white border-amber-500', 'bg-amber-50 text-amber-700 border-amber-200')}">
          เฝ้าระวัง ${yellowCnt}
        </button>
        <button type="button" onclick="setAlignmentStatusFilter('red')"
          class="${chipCls('red', 'bg-rose-500 text-white border-rose-500', 'bg-white text-rose-700 border-rose-200')}">
          ต่ำกว่าเป้า ${redCnt}
        </button>
        <span class="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
          <i class="fa-solid fa-arrow-trend-up mr-1"></i>Stretch ${stretchCnt}
        </span>
        <span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200" title="ตัวชี้วัดตัวแทนชั่วคราว แนะนำเพิ่ม KPI เฉพาะทางในระยะถัดไป">
          <i class="fa-solid fa-link mr-1"></i>Proxy ${proxyCnt}
        </span>
      </div>

      <!-- Interactive Filters -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-1 no-print">
        <div class="flex flex-wrap items-center gap-1.5">
          ${perspPills.map(p => `
            <button type="button" onclick="setAlignmentPerspective('${p.k}')"
              class="px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                alignPerspective === p.k ? 'tab-pill-active border-transparent' : 'bg-white text-slate-600 border-slate-200 hover:bg-[#fff5ee] hover:text-[#003463]'
              }">${p.label}</button>
          `).join('')}
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-[11px] font-bold text-slate-500">กรองแผนก:</span>
          <select onchange="setAlignmentDeptFilter(this.value)"
            class="px-2.5 py-1 rounded-xl bg-white border border-[#003463]/20 text-[11px] font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50">
            <option value="ALL" ${alignDeptFilter === 'ALL' ? 'selected' : ''}>ทุกแผนก (5 แผนก + ฝ่าย)</option>
            <option value="DIV" ${alignDeptFilter === 'DIV' ? 'selected' : ''}>ระดับฝ่าย (DIV)</option>
            <option value="PHA" ${alignDeptFilter === 'PHA' ? 'selected' : ''}>เภสัชกรรม (PHA)</option>
            <option value="LAB" ${alignDeptFilter === 'LAB' ? 'selected' : ''}>ห้องปฏิบัติการ (LAB)</option>
            <option value="XRY" ${alignDeptFilter === 'XRY' ? 'selected' : ''}>รังสีวินิจฉัย (XRY)</option>
            <option value="PHT" ${alignDeptFilter === 'PHT' ? 'selected' : ''}>กายภาพบำบัด (PHT)</option>
            <option value="NUT" ${alignDeptFilter === 'NUT' ? 'selected' : ''}>โภชนาการ (NUT)</option>
          </select>
        </div>
      </div>
    </div>
  `;

  let bodyHTML = '';
  if (filtered.length === 0) {
    bodyHTML = `<div class="p-10 text-center text-sm font-semibold text-slate-400">ไม่พบรายการที่ตรงกับตัวกรอง <button type="button" onclick="alignPerspective='ALL';alignDeptFilter='ALL';alignStatusFilter='ALL';renderHospitalAlignmentSection('${period}');" class="ml-2 text-[#003463] hover:text-[#ff8f48] underline text-xs font-bold">ล้างตัวกรอง</button></div>`;
  } else if (alignViewMode === 'matrix') {
    bodyHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[1080px]">
          <thead class="table-head-grad text-white text-[11px]">
            <tr>
              <th class="py-3 px-3 text-center w-12">#</th>
              <th class="py-3 px-4">เป้าหมายโรงพยาบาล (Hospital KPI)</th>
              <th class="py-3 px-3 text-center whitespace-nowrap">เป้า รพ.</th>
              <th class="py-3 px-4">บทบาทและเป้าหมายฝ่ายสนับสนุนฯ</th>
              <th class="py-3 px-3 text-center w-44">KPI ผ่าน / ยังไม่ผ่าน</th>
              <th class="py-3 px-3 w-36">แผนกขับเคลื่อน</th>
              <th class="py-3 px-3 text-right w-28">ผลหลักล่าสุด</th>
              <th class="py-3 px-3 text-center w-24">สถานะหลัก</th>
              <th class="py-3 px-3 text-center w-20 no-print">ดู KPI</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs bg-white">
            ${filtered.map(item => {
              const ps = getPerspectiveStyle(item.perspective);
              const bd = item.breakdown;
              const valTxt = item.ev.actual !== null && item.linked ? `${formatNumber(item.ev.actual, item.linked.unit)} ${item.linked.unit || ''}` : '-';
              return `
                <tr class="hover:bg-[#fff5ee]/60 transition cursor-pointer" onclick="openAlignmentModal(${item.idx}, 'all')">
                  <td class="py-3 px-3 text-center font-extrabold text-slate-500 tabular-nums">${String(item.no).padStart(2, '0')}</td>
                  <td class="py-3 px-4">
                    <div class="flex items-center gap-2">
                      <span class="w-7 h-7 rounded-lg ${ps.iconBg} flex items-center justify-center shrink-0"><i class="fa-solid ${item.icon} text-[11px]"></i></span>
                      <div class="min-w-0">
                        <div class="font-extrabold text-slate-900 leading-snug">${escapeHtml(item.hospKpi)}</div>
                        <div class="flex items-center gap-1 mt-0.5 flex-wrap">
                          <span class="text-[10px] font-bold ${ps.accentText}">${escapeHtml(item.perspective)}</span>
                          ${item.isStretch ? '<span class="px-1.5 py-0.2 rounded bg-violet-50 text-violet-700 border border-violet-200 text-[9px] font-bold">Stretch</span>' : ''}
                          ${item.isProxy ? '<span class="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[9px] font-bold">Proxy</span>' : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-3 text-center font-extrabold text-sky-700 whitespace-nowrap">${escapeHtml(item.hospTarget)}</td>
                  <td class="py-3 px-4 text-slate-600 leading-snug">${escapeHtml(item.divRole)}</td>
                  <td class="py-3 px-3 text-center" onclick="event.stopPropagation()">
                    <div class="flex flex-wrap items-center justify-center gap-1">
                      <button type="button" onclick="openAlignmentModal(${item.idx}, 'passed')"
                        class="px-2 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-extrabold transition tabular-nums whitespace-nowrap">
                        ✓ ผ่าน ${bd.passed.length}
                      </button>
                      <button type="button" onclick="openAlignmentModal(${item.idx}, 'not_passed')"
                        class="px-2 py-0.5 rounded-full ${bd.notPassed.length > 0 ? 'bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-rose-200' : 'bg-slate-50 text-slate-400 border-slate-200'} border text-[10px] font-extrabold transition tabular-nums whitespace-nowrap">
                        ✕ ไม่ผ่าน ${bd.notPassed.length}
                      </button>
                      ${bd.pending.length > 0 ? `<button type="button" onclick="openAlignmentModal(${item.idx}, 'pending')" class="px-1.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 text-[9px] font-bold tabular-nums">รอ ${bd.pending.length}</button>` : ''}
                    </div>
                  </td>
                  <td class="py-3 px-3">
                    <div class="flex flex-wrap gap-1">
                      ${item.depts.map(dc => `<span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${(DEPARTMENTS[dc] || DEPARTMENTS.DIV).badgeClass}">${dc}</span>`).join('')}
                    </div>
                  </td>
                  <td class="py-3 px-3 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">${escapeHtml(valTxt)}</td>
                  <td class="py-3 px-3 text-center">${getStatusBadge(item.ev.status)}</td>
                  <td class="py-3 px-3 text-center no-print">
                    <button type="button" onclick="event.stopPropagation(); openAlignmentModal(${item.idx}, 'all');"
                      class="px-2.5 py-1 rounded-lg bg-[#fff5ee] hover:bg-[#003463] text-[#003463] hover:text-white border border-[#ff8f48]/35 text-[10px] font-bold transition">
                      ขยายดู
                    </button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else {
    bodyHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 p-4 sm:p-5 bg-gradient-to-b from-white to-[#fff5ee]/35">
        ${filtered.map(item => {
          const ps = getPerspectiveStyle(item.perspective);
          const bd = item.breakdown;
          const tot = Math.max(1, bd.all.length);
          const wPass = (bd.passed.length / tot) * 100;
          const wWarn = (bd.warning.length / tot) * 100;
          const wFail = (bd.failed.length / tot) * 100;
          const valTxt = item.ev.actual !== null && item.linked
            ? `${formatNumber(item.ev.actual, item.linked.unit)} ${item.linked.unit || ''}`
            : 'รอข้อมูล';
          return `
            <div role="button" tabindex="0"
              onclick="openAlignmentModal(${item.idx}, 'all')"
              onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openAlignmentModal(${item.idx},'all');}"
              class="text-left group cursor-pointer card-lift rounded-2xl border border-slate-200/85 ${ps.softCard} bg-white p-4 flex flex-col justify-between gap-3 relative overflow-hidden">
              <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${ps.grad}"></div>
              <div class="space-y-2.5 w-full">
                <div class="flex items-start justify-between gap-2 pt-0.5">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-10 h-10 rounded-xl ${ps.iconBg} flex items-center justify-center shrink-0 shadow-sm">
                      <i class="fa-solid ${item.icon} text-sm"></i>
                    </div>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-[10px] font-extrabold text-slate-400 tabular-nums">#${String(item.no).padStart(2, '0')}</span>
                        <span class="px-1.5 py-0.2 rounded text-[9px] font-bold border ${ps.badge}">${escapeHtml(item.perspective)}</span>
                      </div>
                      <h4 class="text-xs sm:text-[13px] font-extrabold text-slate-900 leading-snug group-hover:text-[#003463] transition mt-0.5">${escapeHtml(item.hospKpi)}</h4>
                    </div>
                  </div>
                  ${getStatusBadge(item.ev.status)}
                </div>

                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-extrabold">เป้า รพ.: ${escapeHtml(item.hospTarget)}</span>
                  <span class="px-2 py-0.5 rounded-lg bg-slate-50 text-slate-600 border border-slate-200 text-[10px] font-bold">${escapeHtml(item.weightText)}</span>
                  ${item.isStretch ? '<span class="px-2 py-0.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 text-[10px] font-bold"><i class="fa-solid fa-arrow-trend-up mr-0.5"></i>Stretch</span>' : ''}
                  ${item.isProxy ? '<span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold"><i class="fa-solid fa-link mr-0.5"></i>Proxy</span>' : ''}
                </div>

                <p class="text-[11px] text-slate-600 leading-relaxed">${escapeHtml(item.divRole)}</p>

                <!-- Pass / Not-Pass KPI Breakdown Box (Clickable Chips) -->
                <div class="bg-slate-50/95 rounded-xl p-2.5 border border-slate-100 space-y-2">
                  <div class="flex items-center justify-between gap-2 text-[10px]">
                    <span class="text-slate-500 font-bold truncate">ตัวชี้วัดเชื่อมโยง (${bd.all.length} ตัว)</span>
                    <span class="font-extrabold text-slate-800 tabular-nums whitespace-nowrap">${item.linked ? escapeHtml(item.linked.id) : '-'}: ${escapeHtml(valTxt)}</span>
                  </div>
                  <!-- Stacked Bar: Passed (Green) / Failed (Rose) / Warning (Amber) / Pending (Slate) -->
                  <div class="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden flex">
                    ${wPass > 0 ? `<div class="h-full bg-emerald-500" style="width:${wPass}%" title="ผ่านเป้า ${bd.passed.length} ตัว"></div>` : ''}
                    ${wWarn > 0 ? `<div class="h-full bg-amber-400" style="width:${wWarn}%" title="เฝ้าระวัง ${bd.warning.length} ตัว"></div>` : ''}
                    ${wFail > 0 ? `<div class="h-full bg-rose-500" style="width:${wFail}%" title="ต่ำกว่าเป้า ${bd.failed.length} ตัว"></div>` : ''}
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5" onclick="event.stopPropagation()">
                    <button type="button" onclick="openAlignmentModal(${item.idx}, 'passed')"
                      class="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-extrabold transition tabular-nums inline-flex items-center gap-1">
                      <i class="fa-solid fa-circle-check text-[9px]"></i>ผ่านเป้า ${bd.passed.length}
                    </button>
                    <button type="button" onclick="openAlignmentModal(${item.idx}, 'not_passed')"
                      class="px-2 py-0.5 rounded-lg ${bd.notPassed.length > 0 ? 'bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-rose-200' : 'bg-white text-slate-400 border-slate-200'} border text-[10px] font-extrabold transition tabular-nums inline-flex items-center gap-1">
                      <i class="fa-solid ${bd.notPassed.length > 0 ? 'fa-circle-xmark' : 'fa-check'} text-[9px]"></i>ยังไม่ผ่าน ${bd.notPassed.length}
                    </button>
                    ${bd.pending.length > 0 ? `
                      <button type="button" onclick="openAlignmentModal(${item.idx}, 'pending')"
                        class="px-2 py-0.5 rounded-lg bg-white hover:bg-slate-200 text-slate-600 border border-slate-200 text-[10px] font-bold transition tabular-nums">
                        รอข้อมูล ${bd.pending.length}
                      </button>
                    ` : ''}
                  </div>
                </div>
              </div>

              <div class="w-full pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div class="flex flex-wrap gap-1">
                  ${item.depts.slice(0, 5).map(dc => `<span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${(DEPARTMENTS[dc] || DEPARTMENTS.DIV).badgeClass}">${dc}</span>`).join('')}
                  ${item.depts.length > 5 ? `<span class="text-[9px] font-bold text-slate-400">+${item.depts.length - 5}</span>` : ''}
                </div>
                <span class="text-[10px] font-extrabold text-[#003463] group-hover:text-[#ff8f48] group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                  คลิกดูรายตัว <i class="fa-solid fa-chevron-right text-[8px] ml-0.5"></i>
                </span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  container.innerHTML = headerHTML + bodyHTML;
}

function setAlignmentModalKpiFilter(filter) {
  activeAlignmentKpiFilter = filter;
  renderAlignmentModalContent();
}

function setAlignmentModalKpiDept(dept) {
  activeAlignmentKpiDept = (activeAlignmentKpiDept === dept && dept !== 'ALL') ? 'ALL' : dept;
  renderAlignmentModalContent();
  setTimeout(() => {
    document.getElementById('align-modal-kpi-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
}

function buildAlignmentKPIRowHTML(entry, period) {
  const { kpi: k, ev } = entry;
  const d = DEPARTMENTS[k.dept] || DEPARTMENTS.DIV;
  const isProratedSum = k.agg === 'sum' && k.direction !== 'zero' && ev.count > 0 && ev.count < 12;
  const gapText = getKPIGapText(k, ev);
  const statusLabel = ev.status === 'green'
    ? 'ผ่านเป้า'
    : ev.status === 'yellow'
    ? 'ยังไม่ผ่าน (เฝ้าระวัง)'
    : ev.status === 'red'
    ? (k.direction === 'zero' ? 'ยังไม่ผ่าน (เกิดเหตุ)' : 'ยังไม่ผ่านเป้า')
    : 'รอข้อมูล';
  const rowTone = ev.status === 'red'
    ? 'bg-rose-50/45 hover:bg-rose-50/80'
    : ev.status === 'yellow'
    ? 'bg-amber-50/40 hover:bg-amber-50/75'
    : ev.status === 'green'
    ? 'bg-white hover:bg-emerald-50/45'
    : 'bg-slate-50/40 hover:bg-slate-100/60';
  const gapTone = ev.status === 'green'
    ? 'text-emerald-600'
    : ev.status === 'yellow'
    ? 'text-amber-700'
    : ev.status === 'red'
    ? 'text-rose-600'
    : 'text-slate-400';

  return `
    <tr class="${rowTone} transition">
      <td class="py-2.5 px-3 align-top">
        <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${d.badgeClass}">${k.dept}</span>
      </td>
      <td class="py-2.5 px-3 align-top">
        <div class="font-bold text-slate-800 leading-snug">
          <span class="text-slate-400 font-normal text-[10px] mr-1">${escapeHtml(k.id)}</span>${escapeHtml(k.name)}
        </div>
        <div class="text-[10px] text-slate-400 mt-0.5">${escapeHtml(k.bsc)}${k.baseline ? ` • ปีฐาน: ${escapeHtml(k.baseline)}` : ''}</div>
      </td>
      <td class="py-2.5 px-3 text-center align-top whitespace-nowrap tabular-nums">
        <div class="font-semibold text-slate-700">${escapeHtml(formatTargetText(k))}</div>
        ${isProratedSum ? `<div class="text-[9px] text-sky-600 font-bold">เป้าสะสม ${ev.count} ด.: ${formatNumber(ev.expectedTarget, k.unit)}</div>` : ''}
      </td>
      <td class="py-2.5 px-3 text-right align-top whitespace-nowrap tabular-nums">
        <div class="font-extrabold text-slate-900">${ev.actual !== null ? `${formatNumber(ev.actual, k.unit)} ${escapeHtml(k.unit || '')}` : '-'}</div>
        <div class="text-[10px] font-bold ${gapTone}">${escapeHtml(gapText)}</div>
      </td>
      <td class="py-2.5 px-3 align-top w-28">
        <div class="flex items-center gap-1.5 mt-0.5">
          <div class="flex-1 bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
            <div class="h-full rounded-full ${ev.status === 'green' ? 'bg-emerald-500' : ev.status === 'yellow' ? 'bg-amber-400' : ev.status === 'red' ? 'bg-rose-500' : 'bg-slate-300'}" style="width:${ev.status === 'none' ? 0 : Math.min(100, ev.pct)}%"></div>
          </div>
          <span class="text-[10px] font-extrabold tabular-nums w-11 text-right">${ev.status === 'none' ? '-' : pctText(ev.pct)}</span>
        </div>
      </td>
      <td class="py-2.5 px-3 text-center align-top whitespace-nowrap">
        ${getStatusBadge(ev.status, statusLabel)}
      </td>
      <td class="py-2.5 px-2.5 text-center align-top">
        <button type="button" onclick="jumpToKPIEntryRow('${k.id}')" title="ไปกรอกหรือแก้ไขตัวเลข KPI นี้"
          class="px-2 py-1 rounded-lg bg-white hover:bg-[#003463] text-[#003463] hover:text-white border border-[#003463]/20 text-[10px] font-bold transition whitespace-nowrap">
          <i class="fa-solid fa-pen text-[9px] mr-0.5"></i>กรอก/แก้
        </button>
      </td>
    </tr>
  `;
}

function openAlignmentModal(idx, initialKpiFilter = 'all') {
  const safeIdx = ((Number(idx) || 0) % HOSPITAL_ALIGNMENT.length + HOSPITAL_ALIGNMENT.length) % HOSPITAL_ALIGNMENT.length;
  activeAlignmentIdx = safeIdx;
  activeAlignmentKpiFilter = initialKpiFilter || 'all';
  activeAlignmentKpiDept = 'ALL';
  renderAlignmentModalContent();
  openModal('modal-alignment-detail');
  if (activeAlignmentKpiFilter !== 'all') {
    setTimeout(() => {
      document.getElementById('align-modal-kpi-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }
}

function renderAlignmentModalContent() {
  if (activeAlignmentIdx < 0) return;
  const safeIdx = activeAlignmentIdx;
  const item = HOSPITAL_ALIGNMENT[safeIdx];
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  const periodLabel = document.getElementById('dash-period-select')?.selectedOptions[0]?.textContent || 'YTD';
  const ps = getPerspectiveStyle(item.perspective);

  const mainKPI = appData.kpis.find(k => k.id === item.kpiId);
  const mainEv = mainKPI ? evaluateKPI(mainKPI, period) : { status: 'none', actual: null, pct: 0 };

  const fullBreakdown = getAlignmentKPIBreakdown(item, period);
  const deptCodesPresent = [...new Set(fullBreakdown.all.map(e => e.kpi.dept))];
  const deptFilterActive = deptCodesPresent.includes(activeAlignmentKpiDept) ? activeAlignmentKpiDept : 'ALL';
  const scopedEntries = deptFilterActive === 'ALL'
    ? fullBreakdown.all
    : fullBreakdown.all.filter(e => e.kpi.dept === deptFilterActive);
  const passedList = scopedEntries.filter(e => e.ev.status === 'green');
  const notPassedList = [
    ...scopedEntries.filter(e => e.ev.status === 'red'),
    ...scopedEntries.filter(e => e.ev.status === 'yellow')
  ];
  const pendingList = scopedEntries.filter(e => e.ev.status === 'none');
  const failedCount = scopedEntries.filter(e => e.ev.status === 'red').length;
  const warningCount = scopedEntries.filter(e => e.ev.status === 'yellow').length;

  const totalForBar = Math.max(1, scopedEntries.length);
  const barPassW = (passedList.length / totalForBar) * 100;
  const barWarnW = (warningCount / totalForBar) * 100;
  const barFailW = (failedCount / totalForBar) * 100;

  const linkedAPs = appData.actionPlans.filter(a => getAPAlignCodes(a).includes(item.code));

  const makeKPITable = (rows, emptyMsg) => {
    if (rows.length === 0) {
      return `<div class="p-4 text-center text-[11px] font-semibold text-slate-400 bg-white">${escapeHtml(emptyMsg)}</div>`;
    }
    return `
      <div class="overflow-x-auto bg-white">
        <table class="w-full text-left border-collapse min-w-[720px]">
          <thead class="bg-slate-50 text-slate-600 text-[10px] uppercase border-b border-slate-200">
            <tr>
              <th class="py-2 px-3 w-14">แผนก</th>
              <th class="py-2 px-3">รหัส / ตัวชี้วัด</th>
              <th class="py-2 px-3 text-center w-32">เป้าหมาย</th>
              <th class="py-2 px-3 text-right w-36">ผลจริง / ส่วนต่าง</th>
              <th class="py-2 px-3 text-center w-28">% สำเร็จ</th>
              <th class="py-2 px-3 text-center w-36">สถานะ</th>
              <th class="py-2 px-2.5 text-center w-20">แก้ไข</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-[11px]">
            ${rows.map(entry => buildAlignmentKPIRowHTML(entry, period)).join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  let groupedKPIsHTML = '';
  if (activeAlignmentKpiFilter === 'passed') {
    groupedKPIsHTML = `
      <div class="rounded-2xl border border-emerald-200 overflow-hidden shadow-sm">
        <div class="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
          <span class="font-extrabold text-emerald-800 flex items-center gap-1.5">
            <i class="fa-solid fa-circle-check text-emerald-500"></i>KPI ที่ผ่านเป้าแล้ว (${passedList.length} ตัวชี้วัด)
          </span>
          <button type="button" onclick="setAlignmentModalKpiFilter('all')" class="text-[11px] font-bold text-emerald-700 hover:underline">แสดงทุกกลุ่ม</button>
        </div>
        ${makeKPITable(passedList, 'ยังไม่มี KPI ที่ผ่านเป้าในกลุ่มที่เลือก')}
      </div>
    `;
  } else if (activeAlignmentKpiFilter === 'not_passed') {
    groupedKPIsHTML = `
      <div class="rounded-2xl border border-rose-200 overflow-hidden shadow-sm">
        <div class="px-4 py-2.5 bg-rose-50 border-b border-rose-200 flex flex-wrap items-center justify-between gap-2">
          <span class="font-extrabold text-rose-800 flex items-center gap-1.5">
            <i class="fa-solid fa-circle-xmark text-rose-500"></i>KPI ที่ยังไม่ผ่านเป้า (${notPassedList.length} ตัวชี้วัด • ต่ำกว่าเป้า ${failedCount} / เฝ้าระวัง ${warningCount})
          </span>
          <button type="button" onclick="setAlignmentModalKpiFilter('all')" class="text-[11px] font-bold text-rose-700 hover:underline">แสดงทุกกลุ่ม</button>
        </div>
        ${makeKPITable(notPassedList, 'ยอดเยี่ยม! ไม่มี KPI ที่ยังไม่ผ่านเป้าในกลุ่มที่เลือก 🎉')}
      </div>
    `;
  } else if (activeAlignmentKpiFilter === 'pending') {
    groupedKPIsHTML = `
      <div class="rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div class="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
          <span class="font-extrabold text-slate-700 flex items-center gap-1.5">
            <i class="fa-regular fa-clock text-slate-500"></i>KPI ที่รอลงข้อมูล (${pendingList.length} ตัวชี้วัด)
          </span>
          <button type="button" onclick="setAlignmentModalKpiFilter('all')" class="text-[11px] font-bold text-slate-600 hover:underline">แสดงทุกกลุ่ม</button>
        </div>
        ${makeKPITable(pendingList, 'บันทึกข้อมูลครบทุก KPI แล้ว')}
      </div>
    `;
  } else {
    // Grouped view: Not-Passed FIRST so executives see what needs action right away!
    groupedKPIsHTML = `
      ${notPassedList.length > 0 ? `
        <div class="rounded-2xl border border-rose-200 overflow-hidden shadow-sm">
          <div class="px-4 py-2.5 bg-gradient-to-r from-rose-50 to-amber-50 border-b border-rose-200 flex flex-wrap items-center justify-between gap-2">
            <span class="font-extrabold text-rose-800 flex items-center gap-1.5">
              <i class="fa-solid fa-triangle-exclamation text-rose-500"></i>KPI ที่ยังไม่ผ่านเป้า (${notPassedList.length} ตัว • ต่ำกว่าเป้า ${failedCount} / เฝ้าระวัง ${warningCount})
            </span>
            <span class="text-[10px] font-bold text-rose-700">เรียงตามความเร่งด่วน</span>
          </div>
          ${makeKPITable(notPassedList, '')}
        </div>
      ` : `
        <div class="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-emerald-800 font-bold flex items-center gap-2">
          <i class="fa-solid fa-circle-check text-emerald-500 text-base"></i>
          <span>ยอดเยี่ยม! ทุกตัวชี้วัดที่มีข้อมูลในหมวดนี้ <strong>ผ่านเป้าหมายครบทั้งหมด</strong></span>
        </div>
      `}
      <div class="rounded-2xl border border-emerald-200 overflow-hidden shadow-sm">
        <div class="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
          <span class="font-extrabold text-emerald-800 flex items-center gap-1.5">
            <i class="fa-solid fa-circle-check text-emerald-500"></i>KPI ที่ผ่านเป้าแล้ว (${passedList.length} ตัวชี้วัด)
          </span>
        </div>
        ${makeKPITable(passedList, 'ยังไม่มี KPI ที่ผ่านเป้าในช่วงเวลานี้')}
      </div>
      ${pendingList.length > 0 ? `
        <div class="rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div class="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
            <span class="font-extrabold text-slate-700 flex items-center gap-1.5">
              <i class="fa-regular fa-clock text-slate-500"></i>KPI ที่รอลงข้อมูล (${pendingList.length} ตัวชี้วัด)
            </span>
          </div>
          ${makeKPITable(pendingList, '')}
        </div>
      ` : ''}
    `;
  }

  // Extra live visual breakdown for specific Hospital KPIs (#1 Revenue, #2 Cost, #10 Dept KPI)
  let specialVisualHTML = '';
  if (item.no === 1) {
    const revKPIs = appData.kpis.filter(k => k.isRevenue).sort((a, b) => (Number(b.target) || 0) - (Number(a.target) || 0));
    const sumTgt = revKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);
    const sumAct = revKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
    specialVisualHTML = `
      <div class="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs font-extrabold text-sky-900"><i class="fa-solid fa-chart-column mr-1.5 text-sky-500"></i>โครงสร้างรายได้โครงการ (${escapeHtml(periodLabel)})</h4>
          <span class="text-xs font-extrabold text-sky-700 tabular-nums">${formatNumber(sumAct, 'บาท')} / ${formatNumber(sumTgt, 'บาท')} บ.</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${revKPIs.map(k => {
            const ev = evaluateKPI(k, period);
            const share = sumTgt > 0 ? ((Number(k.target) || 0) / sumTgt) * 100 : 0;
            const d = DEPARTMENTS[k.dept] || DEPARTMENTS.DIV;
            return `
              <div class="bg-white rounded-xl p-2.5 border ${ev.status === 'green' ? 'border-emerald-200' : ev.status === 'red' ? 'border-rose-200' : 'border-sky-100'} space-y-1">
                <div class="flex items-center justify-between gap-2 text-[11px]">
                  <span class="font-bold text-slate-800 truncate"><span class="px-1 py-0.2 rounded text-[9px] border ${d.badgeClass} mr-1">${k.dept}</span>${escapeHtml(k.name.replace('รายได้โครงการ ', '').replace('รายได้บริการ ', '').replace('รายได้การตรวจ ', '').replace('รายได้', '').trim())}</span>
                  <span class="font-bold ${ev.status === 'green' ? 'text-emerald-600' : 'text-sky-700'} tabular-nums shrink-0">${ev.status === 'green' ? '✓ ' : ''}${share.toFixed(1)}%</span>
                </div>
                <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div class="h-full rounded-full" style="width:${Math.min(100, ev.pct)}%; background: linear-gradient(90deg, ${d.gradFrom}, ${d.gradTo});"></div>
                </div>
                <div class="flex justify-between text-[10px] text-slate-500 tabular-nums">
                  <span>จริง: ${formatNumber(ev.actual || 0, 'บาท')} บ.</span>
                  <span>เป้า: ${formatNumber(k.target, 'บาท')} บ.</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (item.no === 2) {
    const costKPIs = appData.kpis.filter(k => k.isCostSaving).sort((a, b) => (Number(b.target) || 0) - (Number(a.target) || 0));
    const sumTgt = costKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);
    const sumAct = costKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
    specialVisualHTML = `
      <div class="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs font-extrabold text-emerald-900"><i class="fa-solid fa-piggy-bank mr-1.5 text-emerald-500"></i>โครงสร้างผลประหยัดต้นทุน (${escapeHtml(periodLabel)})</h4>
          <span class="text-xs font-extrabold text-emerald-700 tabular-nums">${formatNumber(sumAct, 'บาท')} / ${formatNumber(sumTgt, 'บาท')} บ.</span>
        </div>
        <div class="space-y-1.5">
          ${costKPIs.map(k => {
            const ev = evaluateKPI(k, period);
            const share = sumTgt > 0 ? ((Number(k.target) || 0) / sumTgt) * 100 : 0;
            const d = DEPARTMENTS[k.dept] || DEPARTMENTS.DIV;
            return `
              <div class="bg-white rounded-xl p-2.5 border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                    <span class="px-1.5 py-0.2 rounded text-[9px] border ${d.badgeClass}">${k.dept}</span>
                    <span class="truncate">${escapeHtml(k.name)}</span>
                  </div>
                  <div class="mt-1 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500" style="width:${Math.min(100, ev.pct)}%"></div>
                  </div>
                </div>
                <div class="text-right text-[10px] tabular-nums shrink-0 sm:w-44">
                  <div class="font-extrabold text-emerald-700">${formatNumber(ev.actual || 0, 'บาท')} / ${formatNumber(k.target, 'บาท')} บ.</div>
                  <div class="text-slate-400">สัดส่วนเป้า ${share.toFixed(1)}%</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (item.no === 10) {
    specialVisualHTML = `
      <div class="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs font-extrabold text-emerald-900"><i class="fa-solid fa-sitemap mr-1.5 text-emerald-600"></i>สรุปผ่าน / ยังไม่ผ่านเป้า KPI รายแผนก (คลิกแผนกเพื่อกรองตารางด้านล่าง)</h4>
          ${deptFilterActive !== 'ALL' ? `<button type="button" onclick="setAlignmentModalKpiDept('ALL')" class="text-[11px] font-bold text-[#003463] hover:text-[#ff8f48] hover:underline">แสดงครบทั้ง 5 แผนก</button>` : ''}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          ${['PHA', 'LAB', 'XRY', 'PHT', 'NUT'].map(code => {
            const d = DEPARTMENTS[code];
            const dk = appData.kpis.filter(k => k.dept === code);
            const evs = dk.map(k => evaluateKPI(k, period));
            const measured = evs.filter(e => e.status !== 'none');
            const g = measured.filter(e => e.status === 'green').length;
            const np = measured.filter(e => ['yellow', 'red'].includes(e.status)).length;
            const pct = measured.length ? Math.round((g / measured.length) * 100) : 0;
            const isSel = deptFilterActive === code;
            return `
              <div onclick="setAlignmentModalKpiDept('${code}')"
                class="cursor-pointer bg-white rounded-xl p-3 border transition space-y-1.5 ${isSel ? 'border-[#003463] ring-2 ring-[#ff8f48]/40 shadow-sm' : 'border-slate-200 hover:border-[#ff8f48]'}">
                <div class="flex items-center justify-between">
                  <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${d.badgeClass}">${code}</span>
                  <span class="text-xs font-extrabold tabular-nums ${!measured.length ? 'text-slate-400' : pct >= 80 ? 'text-emerald-600' : 'text-amber-600'}">${measured.length ? pct + '%' : 'รอข้อมูล'}</span>
                </div>
                <div class="text-[10px] font-bold flex items-center justify-between gap-1 tabular-nums">
                  <span class="text-emerald-600">✓ ${g}</span>
                  <span class="${np > 0 ? 'text-rose-600' : 'text-slate-400'}">✕ ${np}</span>
                </div>
                <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div class="h-full rounded-full" style="width:${pct}%; background: linear-gradient(90deg, ${d.gradFrom}, ${d.gradTo});"></div>
                </div>
                <button type="button" onclick="event.stopPropagation(); closeModal('modal-alignment-detail'); setDashScope('${code}');"
                  class="text-[9px] font-bold text-slate-400 hover:text-[#003463] underline block pt-0.5">
                  เปิดหน้าแผนก <i class="fa-solid fa-arrow-up-right-from-square text-[8px]"></i>
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const prevIdx = (safeIdx - 1 + HOSPITAL_ALIGNMENT.length) % HOSPITAL_ALIGNMENT.length;
  const nextIdx = (safeIdx + 1) % HOSPITAL_ALIGNMENT.length;

  const panel = document.getElementById('alignment-modal-panel');
  if (!panel) return;
  panel.innerHTML = `
    <!-- Header -->
    <div class="bg-gradient-to-r ${ps.grad} text-white px-5 sm:px-6 py-4 flex items-start justify-between gap-3 shrink-0">
      <div class="space-y-1 min-w-0">
        <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span class="px-2 py-0.5 rounded-full bg-white/25 border border-white/30">Hospital KPI #${String(item.no).padStart(2, '0')} / 11</span>
          <span class="px-2 py-0.5 rounded-full bg-white/20 border border-white/25">${escapeHtml(item.perspective)}</span>
          <span class="px-2 py-0.5 rounded-full bg-white/20 border border-white/25">${escapeHtml(item.weightText)}</span>
          ${item.isStretch ? '<span class="px-2 py-0.5 rounded-full bg-amber-300/30 border border-amber-100/50">Stretch Target</span>' : ''}
          ${item.isProxy ? '<span class="px-2 py-0.5 rounded-full bg-slate-900/25 border border-white/25">Proxy Indicator</span>' : ''}
        </div>
        <h3 class="text-base sm:text-xl font-extrabold flex items-center gap-2.5 leading-snug pt-0.5">
          <i class="fa-solid ${item.icon}"></i>
          <span>${escapeHtml(item.hospKpi)}</span>
        </h3>
        <p class="text-xs text-white/90 font-semibold">
          เป้าหมายโรงพยาบาล: <strong class="underline decoration-white/60">${escapeHtml(item.hospTarget)}</strong> • บทบาทฝ่ายฯ: ${escapeHtml(item.divRole)}
        </p>
      </div>
      <button type="button" onclick="closeModal('modal-alignment-detail')"
        class="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition shrink-0">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>

    <!-- Scrollable Body -->
    <div id="align-modal-scroll" class="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 bg-gradient-to-b from-slate-50/40 to-white text-xs">
      <!-- Headline Live Status Bar -->
      <div class="rounded-2xl bg-white border border-[#003463]/15 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="text-[11px] font-bold text-slate-400">ตัวชี้วัดหลักอ้างอิง (${escapeHtml(periodLabel)}): <span class="text-slate-700">${mainKPI ? escapeHtml(mainKPI.id + ' — ' + mainKPI.name) : '-'}</span></div>
          <div class="flex items-baseline flex-wrap gap-2">
            <span class="text-2xl font-extrabold text-slate-900 tabular-nums">${mainEv.actual !== null && mainKPI ? formatNumber(mainEv.actual, mainKPI.unit) + ' ' + escapeHtml(mainKPI.unit || '') : '-'}</span>
            ${mainKPI ? `<span class="text-xs font-bold text-slate-500">เป้าหมายฝ่าย: ${escapeHtml(formatTargetText(mainKPI))}</span>` : ''}
            ${getStatusBadge(mainEv.status, mainEv.status === 'green' ? 'ผ่านเป้า' : mainEv.status === 'yellow' ? 'ยังไม่ผ่าน (เฝ้าระวัง)' : mainEv.status === 'red' ? 'ยังไม่ผ่านเป้า' : 'รอข้อมูล')}
          </div>
        </div>
        <div class="w-full sm:w-52 space-y-1">
          <div class="flex justify-between text-[11px] font-bold">
            <span class="text-slate-500">อัตราบรรลุเป้า</span>
            <span class="tabular-nums ${mainEv.status === 'green' ? 'text-emerald-600' : mainEv.status === 'yellow' ? 'text-amber-600' : 'text-rose-600'}">${mainEv.status === 'none' ? '-' : pctText(mainEv.pct)}</span>
          </div>
          <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div class="h-full rounded-full ${mainEv.status === 'green' ? 'bg-emerald-500' : mainEv.status === 'yellow' ? 'bg-amber-400' : mainEv.status === 'red' ? 'bg-rose-500' : 'bg-slate-300'}" style="width:${Math.min(100, mainEv.pct)}%"></div>
          </div>
        </div>
      </div>

      ${specialVisualHTML}

      <!-- PROMINENT PASS / NOT-PASS KPI SECTION -->
      <div id="align-modal-kpi-section" class="space-y-3 scroll-mt-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <i class="fa-solid fa-gauge-high text-sky-500"></i>สรุป KPI ที่ผ่านเป้า vs ยังไม่ผ่านเป้า (${escapeHtml(periodLabel)})
          </h4>
          <button type="button" onclick="closeModal('modal-alignment-detail'); switchMainTab('kpi-entry', { kpiDept: '${deptFilterActive}' });"
            class="text-[11px] font-bold text-[#003463] hover:text-[#ff8f48] hover:underline">
            ไปแก้ไขตัวเลขในแท็บ 2 <i class="fa-solid fa-arrow-right text-[9px]"></i>
          </button>
        </div>

        <!-- 4 Clickable Summary Filter Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button type="button" onclick="setAlignmentModalKpiFilter('all')"
            class="rounded-2xl p-3 border text-left transition ${activeAlignmentKpiFilter === 'all' ? 'bg-slate-800 text-white border-slate-800 shadow-md' : 'bg-white border-slate-200 hover:border-slate-400'}">
            <div class="text-[10px] font-bold ${activeAlignmentKpiFilter === 'all' ? 'text-slate-300' : 'text-slate-500'}">ทั้งหมด</div>
            <div class="text-xl font-extrabold tabular-nums mt-0.5">${scopedEntries.length} <span class="text-[10px] font-semibold opacity-75">KPI</span></div>
          </button>
          <button type="button" onclick="setAlignmentModalKpiFilter('passed')"
            class="rounded-2xl p-3 border text-left transition ${activeAlignmentKpiFilter === 'passed' ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' : 'bg-emerald-50/80 text-emerald-900 border-emerald-200 hover:border-emerald-400'}">
            <div class="text-[10px] font-bold ${activeAlignmentKpiFilter === 'passed' ? 'text-emerald-100' : 'text-emerald-700'}"><i class="fa-solid fa-circle-check mr-1"></i>ผ่านเป้า</div>
            <div class="text-xl font-extrabold tabular-nums mt-0.5">${passedList.length} <span class="text-[10px] font-semibold opacity-80">(${(passedList.length + notPassedList.length) ? Math.round((passedList.length / (passedList.length + notPassedList.length)) * 100) + '% ของที่กรอก' : 'รอข้อมูล'})</span></div>
          </button>
          <button type="button" onclick="setAlignmentModalKpiFilter('not_passed')"
            class="rounded-2xl p-3 border text-left transition ${activeAlignmentKpiFilter === 'not_passed' ? 'bg-rose-600 text-white border-rose-600 shadow-md' : 'bg-rose-50/80 text-rose-900 border-rose-200 hover:border-rose-400'}">
            <div class="text-[10px] font-bold ${activeAlignmentKpiFilter === 'not_passed' ? 'text-rose-100' : 'text-rose-700'}"><i class="fa-solid fa-circle-xmark mr-1"></i>ยังไม่ผ่านเป้า</div>
            <div class="text-xl font-extrabold tabular-nums mt-0.5">${notPassedList.length} <span class="text-[10px] font-semibold opacity-85">แดง ${failedCount} • เหลือง ${warningCount}</span></div>
          </button>
          <button type="button" onclick="setAlignmentModalKpiFilter('pending')"
            class="rounded-2xl p-3 border text-left transition ${activeAlignmentKpiFilter === 'pending' ? 'bg-slate-600 text-white border-slate-600 shadow-md' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'}">
            <div class="text-[10px] font-bold ${activeAlignmentKpiFilter === 'pending' ? 'text-slate-200' : 'text-slate-500'}"><i class="fa-regular fa-clock mr-1"></i>รอลงข้อมูล</div>
            <div class="text-xl font-extrabold tabular-nums mt-0.5">${pendingList.length} <span class="text-[10px] font-semibold opacity-75">KPI</span></div>
          </button>
        </div>

        <!-- Visual Stacked Ratio Bar -->
        <div class="space-y-1">
          <div class="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden flex">
            ${barPassW > 0 ? `<div class="h-full bg-emerald-500 transition-all" style="width:${barPassW}%"></div>` : ''}
            ${barWarnW > 0 ? `<div class="h-full bg-amber-400 transition-all" style="width:${barWarnW}%"></div>` : ''}
            ${barFailW > 0 ? `<div class="h-full bg-rose-500 transition-all" style="width:${barFailW}%"></div>` : ''}
          </div>
          <div class="flex flex-wrap items-center justify-between text-[10px] font-semibold text-slate-500 gap-2">
            <div class="flex flex-wrap gap-3">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span>ผ่านเป้า (${passedList.length})</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-400"></span>เฝ้าระวัง (${warningCount})</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-rose-500"></span>ต่ำกว่าเป้า/เกิดเหตุ (${failedCount})</span>
              ${pendingList.length > 0 ? `<span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-slate-300"></span>รอข้อมูล (${pendingList.length})</span>` : ''}
            </div>
            ${deptCodesPresent.length > 1 && fullBreakdown.all.length >= 6 ? `
              <div class="flex flex-wrap items-center gap-1">
                <span class="text-slate-400 mr-0.5">กรองแผนก:</span>
                ${['ALL', ...deptCodesPresent].map(dc => `
                  <button type="button" onclick="setAlignmentModalKpiDept('${dc}')"
                    class="px-2 py-0.5 rounded-lg border text-[10px] font-bold transition ${deptFilterActive === dc ? 'bg-[#003463] text-white border-[#003463]' : 'bg-white text-slate-600 border-slate-200 hover:bg-[#fff5ee]'}">
                    ${dc === 'ALL' ? 'ทั้งหมด' : dc}
                  </button>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Grouped / Filtered KPI Tables -->
        <div class="space-y-3">
          ${groupedKPIsHTML}
        </div>
      </div>

      <!-- Strategic Mechanism -->
      <div class="rounded-2xl bg-gradient-to-r from-[#fff5ee] via-white to-slate-50 border border-[#ff8f48]/30 p-4 space-y-1">
        <h4 class="font-extrabold text-[#003463] flex items-center gap-1.5">
          <i class="fa-solid fa-compass text-[#ff8f48]"></i>กลไกการผลักดันสู่เป้าหมายโรงพยาบาล
        </h4>
        <p class="text-slate-700 leading-relaxed text-[12px]">${escapeHtml(item.mechanism)}</p>
      </div>

      <!-- Department Contributors -->
      <div class="space-y-2.5">
        <h4 class="font-extrabold text-slate-900 flex items-center gap-2">
          <i class="fa-solid fa-layer-group text-[#ff8f48]"></i>การผลักดันแยกตามแผนก (คลิกชื่อแผนกเพื่อเข้าดู Dashboard แผนก)
        </h4>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${(item.deptDrivers || []).map(dd => {
            const d = DEPARTMENTS[dd.dept] || DEPARTMENTS.DIV;
            return `
              <div class="rounded-2xl border border-slate-200/80 bg-white p-3.5 flex items-start gap-3 hover:border-[#ff8f48]/50 transition">
                <button type="button" onclick="closeModal('modal-alignment-detail'); setDashScope('${dd.dept}');"
                  class="px-2 py-1 rounded-xl text-[10px] font-extrabold border ${d.badgeClass} shrink-0 hover:opacity-80 transition">
                  <i class="fa-solid ${d.icon} mr-1"></i>${dd.dept}
                </button>
                <div class="min-w-0">
                  <div class="text-[11px] font-bold text-slate-800">${d.shortName} <span class="text-slate-400 font-normal">• ${d.head}</span></div>
                  <p class="text-[11px] text-slate-600 mt-0.5 leading-relaxed">${escapeHtml(dd.detail)}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Linked Live Action Plans -->
      <div class="space-y-2">
        <h4 class="font-extrabold text-slate-900 flex items-center gap-2">
          <i class="fa-solid fa-list-check text-emerald-500"></i>Action Plan ที่รองรับ (${linkedAPs.length} แผนงาน)
        </h4>
        ${linkedAPs.length ? '' : '<div class="p-4 text-center text-[11px] font-semibold text-slate-400 bg-white rounded-2xl border border-slate-200">ยังไม่มีแผนงานที่เชื่อมโยง เลือกด้าน Alignment หรือ KPI ที่เกี่ยวข้องได้ในฟอร์ม Action Plan</div>'}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${linkedAPs.map(ap => {
            const d = DEPARTMENTS[ap.dept] || DEPARTMENTS.DIV;
            const logsCount = (ap.monthlyLogs || []).length;
            return `
              <div class="rounded-2xl border border-slate-200/85 bg-white p-3 flex flex-col justify-between gap-2">
                <div>
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <div class="flex items-center gap-1">
                      <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${d.badgeClass}">${ap.dept}</span>
                      <span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600">${escapeHtml(ap.quarter)}</span>
                      ${ap.flagship ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200"><i class="fa-solid fa-star text-amber-400"></i> Flagship</span>' : ''}
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[9px] font-bold border ${getAPStatusBadgeClass(ap.status)}">${getAPStatusLabelTH(ap.status)}</span>
                  </div>
                  <div class="font-bold text-slate-900 text-xs">${escapeHtml(ap.title)}</div>
                  <div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(ap.kr || '')}</div>
                </div>
                <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                  <div class="flex items-center gap-2 flex-1">
                    <div class="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div class="h-full rounded-full" style="width:${getAPProgress(ap)}%; background: linear-gradient(90deg, ${d.gradFrom}, ${d.gradTo});"></div>
                    </div>
                    <span class="text-[11px] font-extrabold tabular-nums" style="color:${d.color}">${getAPProgress(ap)}%</span>
                  </div>
                  <button type="button" onclick="closeModal('modal-alignment-detail'); jumpToAPTimeline('${ap.id}');"
                    class="text-[10px] font-bold text-[#003463] hover:text-[#ff8f48] hover:underline whitespace-nowrap shrink-0">
                    <i class="fa-solid fa-timeline mr-0.5"></i>Timeline (${logsCount})
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${item.execNote ? `
        <div class="rounded-2xl ${item.isProxy ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-sky-50 border-sky-200 text-sky-900'} border p-3.5 flex items-start gap-2.5">
          <i class="fa-solid ${item.isProxy ? 'fa-lightbulb text-amber-500' : 'fa-circle-info text-sky-500'} mt-0.5"></i>
          <div>
            <span class="font-extrabold">ข้อสังเกตเชิงบริหาร: </span>
            <span>${escapeHtml(item.execNote)}</span>
          </div>
        </div>
      ` : ''}
    </div>

    <!-- Footer Prev / Next Presentation Navigation -->
    <div class="bg-slate-50 border-t border-slate-200 px-5 sm:px-6 py-3 flex items-center justify-between gap-2 shrink-0">
      <button type="button" onclick="openAlignmentModal(${prevIdx}, 'all')"
        class="px-3.5 py-2 rounded-xl bg-white hover:bg-[#fff5ee] text-slate-700 hover:text-[#003463] border border-slate-200 text-xs font-bold transition flex items-center gap-1.5">
        <i class="fa-solid fa-chevron-left text-[10px]"></i>
        <span class="hidden sm:inline">#${String(HOSPITAL_ALIGNMENT[prevIdx].no).padStart(2, '0')} ${escapeHtml(HOSPITAL_ALIGNMENT[prevIdx].hospKpi.split('(')[0].trim())}</span>
        <span class="sm:hidden">ก่อนหน้า</span>
      </button>
      <span class="text-[11px] font-bold text-slate-500 tabular-nums">${safeIdx + 1} / ${HOSPITAL_ALIGNMENT.length}</span>
      <button type="button" onclick="openAlignmentModal(${nextIdx}, 'all')"
        class="px-3.5 py-2 rounded-xl bg-white hover:bg-[#fff5ee] text-slate-700 hover:text-[#003463] border border-slate-200 text-xs font-bold transition flex items-center gap-1.5">
        <span class="hidden sm:inline">#${String(HOSPITAL_ALIGNMENT[nextIdx].no).padStart(2, '0')} ${escapeHtml(HOSPITAL_ALIGNMENT[nextIdx].hospKpi.split('(')[0].trim())}</span>
        <span class="sm:hidden">ถัดไป</span>
        <i class="fa-solid fa-chevron-right text-[10px]"></i>
      </button>
    </div>
  `;
}

function updateCTSimulator(val, rebuildButtons = false) {
  ctSensitivityPct = Number(val) || 100;
  const revKPIs = appData.kpis.filter(k => k.isRevenue);
  const totalRevTarget = revKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);
  const ctKPI = appData.kpis.find(k => k.id === 'XRY-R1');
  const ctBase = ctKPI ? Number(ctKPI.target) : 0;
  const simTotal = (totalRevTarget - ctBase) + (ctBase * ctSensitivityPct) / 100;
  const simVar = simTotal - totalRevTarget;

  const pctEl = document.getElementById('ct-sim-pct');
  const totEl = document.getElementById('ct-sim-total');
  const varEl = document.getElementById('ct-sim-var');
  const stEl = document.getElementById('ct-sim-status');
  if (pctEl) pctEl.textContent = `${ctSensitivityPct}%`;
  if (totEl) totEl.textContent = formatNumber(simTotal, 'บาท');
  if (varEl) {
    varEl.textContent = `${simVar >= 0 ? '+' : ''}${formatNumber(simVar, 'บาท')}`;
    varEl.className = `text-xl font-extrabold tabular-nums mt-1 ${simVar >= 0 ? 'text-emerald-600' : 'text-rose-500'}`;
  }
  if (stEl) {
    stEl.textContent = !ctKPI ? 'ยังไม่มีข้อมูล' : simVar >= 0 ? 'บรรลุ/เกินเป้าหมาย' : 'ต่ำกว่าเป้าหมาย';
    stEl.className = `text-[10px] font-bold ${simVar >= 0 ? 'text-emerald-600' : 'text-rose-500'}`;
  }
  if (rebuildButtons) renderDashboard();
}

function buildDivisionCharts(period, revKPIs, costKPIs, totalRevTarget) {
  if (typeof Chart === 'undefined') return;
  const baseFont = { family: '"Noto Sans Thai", Inter, sans-serif', size: 11 };

  // 1. Monthly Revenue vs Cost Saving
  const ctx1 = document.getElementById('chart-monthly-finance');
  if (ctx1) {
    const sumMonthly = kpis => {
      const rows = kpis.map(getScoredMonthly);
      return MONTHS_TH.map((_, i) => rows.reduce((s, r) => s + (Number(r[i]) || 0), 0));
    };
    const monthlyRev = sumMonthly(revKPIs);
    const monthlyCost = sumMonthly(costKPIs);
    const avgTarget = totalRevTarget / 12;
    chartInstances.fin = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: MONTHS_TH,
        datasets: [
          {
            label: 'รายได้โครงการ (บ.)',
            data: monthlyRev,
            backgroundColor: 'rgba(14, 165, 233, 0.86)',
            hoverBackgroundColor: '#0284c7',
            borderRadius: 7,
            order: 2
          },
          {
            label: 'ผลประหยัดต้นทุน (บ.)',
            data: monthlyCost,
            backgroundColor: 'rgba(52, 211, 153, 0.90)',
            hoverBackgroundColor: '#10b981',
            borderRadius: 7,
            order: 3
          },
          {
            label: `เป้ารายได้เฉลี่ย/เดือน`,
            data: MONTHS_TH.map(() => Math.round(avgTarget)),
            type: 'line',
            borderColor: '#f97316',
            borderDash: [6, 5],
            borderWidth: 2.5,
            pointRadius: 0,
            fill: false,
            order: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', labels: { font: baseFont, usePointStyle: true, padding: 12 } },
          tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${Number(ctx.parsed.y).toLocaleString('th-TH')} บาท` } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: baseFont } },
          y: { beginAtZero: true, grid: { color: '#e2f1f5' }, ticks: { font: baseFont, callback: v => v >= 1000 ? (v / 1000) + 'k' : v } }
        }
      }
    });
  }

  // 2. Revenue Projects Horizontal Bar
  const ctx2 = document.getElementById('chart-revenue-projects');
  if (ctx2) {
    const sorted = [...revKPIs].sort((a, b) => (Number(b.target) || 0) - (Number(a.target) || 0));
    chartInstances.revProj = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: sorted.map(k => k.name.replace('รายได้โครงการ ', '').replace('รายได้บริการ ', '').replace('รายได้การตรวจ ', '').replace('รายได้', '').trim().slice(0, 22)),
        datasets: [
          {
            label: 'ผลสะสมจริง',
            data: sorted.map(k => evaluateKPI(k, period).actual || 0),
            backgroundColor: '#14b8a6',
            hoverBackgroundColor: '#0d9488',
            borderRadius: 6
          },
          {
            label: 'เป้าหมายทั้งปี',
            data: sorted.map(k => Number(k.target) || 0),
            backgroundColor: '#bae6fd',
            borderRadius: 6
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { font: baseFont, usePointStyle: true, padding: 10 } },
          tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${Number(ctx.parsed.x).toLocaleString('th-TH')} บาท` } }
        },
        scales: {
          x: { beginAtZero: true, grid: { color: '#e2f1f5' }, ticks: { font: baseFont, callback: v => v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : v >= 1000 ? (v / 1000) + 'k' : v } },
          y: { grid: { display: false }, ticks: { font: { ...baseFont, size: 10 } } }
        }
      }
    });
  }

  // 3. Cost Saving Breakdown Doughnut
  const ctx3 = document.getElementById('chart-cost-donut');
  const wrap3 = document.getElementById('chart-cost-donut-wrap');
  if (ctx3) {
    const costVals = costKPIs.map(k => evaluateKPI(k, period).actual ?? 0);
    const hasCostData = costVals.some(v => v > 0);
    if (!hasCostData && wrap3) {
      wrap3.innerHTML = `
        <div class="h-full w-full flex flex-col items-center justify-center text-center rounded-2xl bg-[#fff5ee]/60 border border-dashed border-[#ff8f48]/40 p-6 text-slate-500">
          <i class="fa-solid fa-piggy-bank text-3xl text-[#ff8f48]/70 mb-2"></i>
          <div class="text-xs font-bold text-[#003463]">ยังไม่มีข้อมูลผลประหยัดต้นทุนในช่วงเวลานี้</div>
          <div class="text-[11px] text-slate-500 mt-1">กรอกตัวเลขในแท็บ 2 เพื่อแสดงสัดส่วนจริง (เป้าหมายรวม ${formatNumber(costKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0), 'บาท')} บ.)</div>
        </div>`;
    } else {
      chartInstances.cost = new Chart(ctx3, {
        type: 'doughnut',
        data: {
          labels: costKPIs.map(k => `${k.dept}: ${k.name.replace('ผลประหยัดจากการ', '').replace('ผลประหยัดจาก', '').replace('ผลประหยัด', '').trim().slice(0, 20)}`),
          datasets: [{
            data: costVals,
            backgroundColor: ['#0ea5e9', '#38bdf8', '#8b5cf6', '#a78bfa', '#22d3ee', '#10b981', '#fbbf24'],
            borderWidth: 3,
            borderColor: '#ffffff',
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          plugins: {
            legend: { position: 'right', labels: { font: { ...baseFont, size: 10 }, boxWidth: 12, padding: 8 } },
            tooltip: { callbacks: { label: ctx => `${ctx.label}: ${Number(ctx.parsed).toLocaleString('th-TH')} บาท` } }
          }
        }
      });
    }
  }

  // 4. 6 Strategies Progress
  const ctx4 = document.getElementById('chart-strategies');
  if (ctx4) {
    const sCodes = Object.keys(STRATEGIES);
    const sAvgs = sCodes.map(sc => {
      const aps = appData.actionPlans.filter(a => a.strategy === sc);
      return aps.length ? Math.round(aps.reduce((s, a) => s + getAPProgress(a), 0) / aps.length) : 0;
    });
    chartInstances.strat = new Chart(ctx4, {
      type: 'bar',
      data: {
        labels: sCodes.map(sc => `${sc} ${STRATEGIES[sc].name.split(' ')[0]}`),
        datasets: [{
          label: 'ความคืบหน้าเฉลี่ย (%)',
          data: sAvgs,
          backgroundColor: ['#fb7185', '#fbbf24', '#34d399', '#38bdf8', '#a78bfa', '#2dd4bf'],
          borderRadius: 10,
          barPercentage: 0.62
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => `ความคืบหน้า: ${ctx.parsed.y}% (เป้า 90%)` } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: baseFont } },
          y: { beginAtZero: true, max: 100, grid: { color: '#e2f1f5' }, ticks: { font: baseFont, callback: v => v + '%' } }
        }
      }
    });
  }
}

/* ============ DEPARTMENT DEEP-DIVE DASHBOARD ============ */
function renderDepartmentDashboard(deptCode, period) {
  const dept = DEPARTMENTS[deptCode];
  const deptKPIs = appData.kpis.filter(k => k.dept === deptCode);
  const deptAPs = appData.actionPlans.filter(a => a.dept === deptCode);

  const evals = deptKPIs.map(k => evaluateKPI(k, period));
  const measuredEvals = evals.filter(e => e.status !== 'none');
  const gCount = measuredEvals.filter(e => e.status === 'green').length;
  const passRate = measuredEvals.length ? Math.round((gCount / measuredEvals.length) * 100) : 0;

  const revKPIs = deptKPIs.filter(k => k.isRevenue);
  const revAct = revKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
  const revTgt = revKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);
  const revPct = revTgt > 0 ? (revAct / revTgt) * 100 : 0;

  const costKPIs = deptKPIs.filter(k => k.isCostSaving);
  const costAct = costKPIs.reduce((s, k) => s + (evaluateKPI(k, period).actual || 0), 0);
  const costTgt = costKPIs.reduce((s, k) => s + (Number(k.target) || 0), 0);
  const costPct = costTgt > 0 ? (costAct / costTgt) * 100 : 0;

  const apDone = deptAPs.filter(a => a.status === 'Completed').length;
  const apAvg = deptAPs.length ? Math.round(deptAPs.reduce((s, a) => s + getAPProgress(a), 0) / deptAPs.length) : 0;

  // Hospital KPIs that this department drives
  const deptAlignments = HOSPITAL_ALIGNMENT
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => item.depts.includes(deptCode));

  if (!deptSelectedKPI[deptCode] || !deptKPIs.some(k => k.id === deptSelectedKPI[deptCode])) {
    deptSelectedKPI[deptCode] = deptKPIs[0]?.id || '';
  }
  const selKPI = deptKPIs.find(k => k.id === deptSelectedKPI[deptCode]) || deptKPIs[0];

  const html = `
    <!-- Department Gradient Hero Banner -->
    <div class="rounded-3xl p-6 text-white shadow-xl relative overflow-hidden hero-mesh"
      style="background: linear-gradient(125deg, ${dept.gradFrom} 0%, ${dept.gradTo} 100%); box-shadow: 0 14px 32px -8px ${dept.color}48;">
      <div class="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/15 blur-2xl pointer-events-none"></div>
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-white/25 border border-white/30 text-xs font-extrabold">
              <i class="fa-solid ${dept.icon} mr-1"></i>${dept.code}
            </span>
            <span class="text-xs text-white/95 font-semibold">หัวหน้าแผนก: ${dept.head}</span>
          </div>
          <h2 class="text-xl sm:text-2xl font-extrabold">${dept.name}</h2>
          <p class="text-xs sm:text-sm text-white/90">${dept.role}</p>
          <div class="inline-flex items-center gap-2 mt-2 px-3.5 py-1.5 rounded-xl bg-white/20 backdrop-blur-sm border border-white/25 text-xs font-semibold">
            <i class="fa-solid fa-star text-amber-200"></i>
            <span><strong>Flagship Project:</strong> ${dept.flagship}</span>
          </div>
        </div>
        <div class="flex flex-wrap gap-2 no-print">
          <button type="button" onclick="switchMainTab('kpi-entry', { kpiDept: '${deptCode}' })"
            class="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-50 text-xs font-bold shadow-md transition">
            <i class="fa-solid fa-pen-to-square mr-1" style="color:${dept.color}"></i> กรอก KPI แผนกนี้
          </button>
          <button type="button" onclick="switchMainTab('action-plan', { apDept: '${deptCode}' })"
            class="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white border border-white/35 text-xs font-bold transition">
            <i class="fa-solid fa-list-check mr-1"></i> Action Plan (${deptAPs.length})
          </button>
        </div>
      </div>
    </div>

    <!-- Hospital KPIs Driven by This Department (Interactive Chips) -->
    <div class="surface-card rounded-3xl p-4 sm:p-5 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <i class="fa-solid fa-hospital text-sky-500"></i>
          เป้าหมายโรงพยาบาลที่แผนก${dept.shortName} มีส่วนร่วมผลักดัน (${deptAlignments.length} / 11 ด้าน)
        </h3>
        <span class="text-[10px] font-bold text-slate-400">คลิกแต่ละป้ายเพื่อเปิดดูรายละเอียดความเชื่อมโยง</span>
      </div>
      <div class="flex flex-wrap gap-2">
        ${deptAlignments.map(({ item, idx }) => {
          const ps = getPerspectiveStyle(item.perspective);
          const bd = getAlignmentKPIBreakdown(item, period);
          const deptNotPass = bd.notPassed.filter(e => e.kpi.dept === deptCode).length;
          const deptPass = bd.passed.filter(e => e.kpi.dept === deptCode).length;
          return `
            <button type="button" onclick="openAlignmentModal(${idx}, '${deptNotPass > 0 ? 'not_passed' : 'all'}')"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border ${ps.badge} hover:shadow-sm hover:-translate-y-0.5 transition">
              <i class="fa-solid ${item.icon} text-[10px]"></i>
              <span>#${String(item.no).padStart(2, '0')} ${escapeHtml(item.hospKpi.split('(')[0].trim())}</span>
              ${(deptPass + deptNotPass) > 0 ? `<span class="ml-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${deptNotPass > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'} tabular-nums">${deptNotPass > 0 ? `ไม่ผ่าน ${deptNotPass}` : `ผ่าน ${deptPass}`}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <!-- 4 Department Metric Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="surface-card card-lift rounded-3xl p-5">
        <div class="text-xs font-bold text-slate-500">KPI ผ่านเป้า (จากที่กรอกแล้ว)</div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-3xl font-extrabold text-slate-900 tabular-nums">${gCount}/${measuredEvals.length}</span>
          <span class="text-xs font-bold ${!measuredEvals.length ? 'text-slate-400' : passRate >= 80 ? 'text-emerald-600' : 'text-amber-600'}">${measuredEvals.length ? `(${passRate}%)` : '(รอข้อมูล)'}</span>
        </div>
        <div class="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full" style="width:${passRate}%; background: linear-gradient(90deg, ${dept.gradFrom}, ${dept.gradTo});"></div>
        </div>
        <p class="text-[11px] text-slate-500 mt-1.5">กรอกแล้ว ${measuredEvals.length} / ${deptKPIs.length} ตัวชี้วัด</p>
      </div>
      <div class="surface-card card-lift rounded-3xl p-5">
        <div class="text-xs font-bold text-slate-500">รายได้โครงการสะสม</div>
        <div class="mt-2 flex items-baseline gap-1.5">
          <span class="text-2xl font-extrabold text-slate-900 tabular-nums">${formatNumber(revAct, 'บาท')}</span>
          <span class="text-xs text-slate-400">บ.</span>
        </div>
        <div class="mt-3 w-full bg-sky-100 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-500" style="width:${Math.min(100, revPct)}%"></div>
        </div>
        <p class="text-[11px] text-slate-500 mt-1.5 flex justify-between"><span>เป้า ${formatNumber(revTgt, 'บาท')} บ.</span><span class="font-bold text-sky-600">${revPct.toFixed(1)}%</span></p>
      </div>
      <div class="surface-card card-lift rounded-3xl p-5">
        <div class="text-xs font-bold text-slate-500">ผลประหยัดต้นทุนสะสม</div>
        <div class="mt-2 flex items-baseline gap-1.5">
          <span class="text-2xl font-extrabold text-emerald-700 tabular-nums">${costTgt > 0 ? formatNumber(costAct, 'บาท') : '–'}</span>
          ${costTgt > 0 ? '<span class="text-xs text-slate-400">บ.</span>' : ''}
        </div>
        <div class="mt-3 w-full bg-emerald-100 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500" style="width:${costTgt > 0 ? Math.min(100, costPct) : 100}%"></div>
        </div>
        <p class="text-[11px] text-slate-500 mt-1.5 flex justify-between"><span>${costTgt > 0 ? 'เป้า ' + formatNumber(costTgt, 'บาท') + ' บ.' : 'ยังไม่มีเป้าหมายประหยัดต้นทุน'}</span><span class="font-bold text-emerald-600">${costTgt > 0 ? costPct.toFixed(1) + '%' : ''}</span></p>
      </div>
      <div class="surface-card card-lift rounded-3xl p-5">
        <div class="text-xs font-bold text-slate-500">ความคืบหน้า Action Plan</div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-3xl font-extrabold tabular-nums" style="color:${dept.color}">${apAvg}%</span>
          <span class="text-xs text-slate-400">(${apDone}/${deptAPs.length} เสร็จ)</span>
        </div>
        <div class="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full" style="width:${apAvg}%; background: linear-gradient(90deg, ${dept.gradFrom}, ${dept.gradTo});"></div>
        </div>
      </div>
    </div>

    <!-- Monthly Trend Chart for Selected Dept KPI -->
    <div class="surface-card rounded-3xl p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 class="text-sm sm:text-base font-extrabold text-slate-900">กราฟแนวโน้มรายเดือน (คลิกเปลี่ยนตัวชี้วัดได้)</h3>
          <p class="text-xs text-slate-500">${selKPI ? `เป้าหมาย 2570: ${formatTargetText(selKPI)} • ปีฐาน 2569: ${selKPI.baseline || '-'}` : ''}</p>
        </div>
        <select onchange="deptSelectedKPI['${deptCode}'] = this.value; renderDashboard();"
          class="px-3.5 py-2 rounded-xl bg-[#fff5ee]/70 border border-[#ff8f48]/35 text-xs font-bold text-[#003463] focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50 max-w-full sm:max-w-sm">
          ${deptKPIs.map(k => `<option value="${k.id}" ${selKPI && k.id === selKPI.id ? 'selected' : ''}>${escapeHtml(k.name)}</option>`).join('')}
        </select>
      </div>
      <div class="relative h-72 w-full"><canvas id="chart-dept-trend"></canvas></div>
    </div>

    <!-- Detailed Dept KPI Table -->
    <div class="surface-card rounded-3xl overflow-hidden">
      <div class="px-5 py-3.5 bg-gradient-to-r from-[#fff5ee] via-white to-slate-50 border-b border-[#003463]/10 flex items-center justify-between">
        <h3 class="text-sm font-extrabold text-[#003463]">ตัวชี้วัดทั้งหมดของ${dept.name} (${deptKPIs.length} ตัวชี้วัด)</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[780px]">
          <thead class="table-head-grad text-white text-[11px]">
            <tr>
              <th class="py-3 px-4">ตัวชี้วัด (KPI)</th>
              <th class="py-3 px-3 text-center">มุมมอง</th>
              <th class="py-3 px-3 text-center">ปีฐาน 2569</th>
              <th class="py-3 px-3 text-center">เป้าหมาย 2570</th>
              <th class="py-3 px-3 text-right">ผลปฏิบัติงาน</th>
              <th class="py-3 px-3 text-center w-36">% สำเร็จ</th>
              <th class="py-3 px-3 text-center">สถานะ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs bg-white">
            ${deptKPIs.map(k => {
              const ev = evaluateKPI(k, period);
              return `
                <tr class="hover:bg-[#fff5ee]/60 transition cursor-pointer" onclick="deptSelectedKPI['${deptCode}']='${k.id}'; renderDashboard();">
                  <td class="py-3 px-4 font-bold text-slate-800">${escapeHtml(k.name)}</td>
                  <td class="py-3 px-3 text-center text-[11px] text-slate-500">${escapeHtml(k.bsc)}</td>
                  <td class="py-3 px-3 text-center text-[11px] text-slate-500">${escapeHtml(k.baseline || '-')}</td>
                  <td class="py-3 px-3 text-center font-semibold text-slate-700 whitespace-nowrap tabular-nums">${escapeHtml(formatTargetText(k))}</td>
                  <td class="py-3 px-3 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">${ev.actual !== null ? formatNumber(ev.actual, k.unit) + ' ' + escapeHtml(k.unit || '') : '-'}</td>
                  <td class="py-3 px-3">
                    <div class="flex items-center gap-2">
                      <div class="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div class="h-full rounded-full ${ev.status === 'green' ? 'bg-emerald-500' : ev.status === 'yellow' ? 'bg-amber-400' : ev.status === 'red' ? 'bg-rose-500' : 'bg-slate-300'}" style="width:${Math.min(100, ev.pct)}%"></div>
                      </div>
                      <span class="text-[11px] font-bold tabular-nums w-12 text-right">${ev.status === 'none' ? '-' : pctText(ev.pct)}</span>
                    </div>
                  </td>
                  <td class="py-3 px-3 text-center">${getStatusBadge(ev.status)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Department Action Plans Cards -->
    <div class="surface-card rounded-3xl p-5 space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-sm sm:text-base font-extrabold text-slate-900">แผนปฏิบัติการ (Action Plan) ของแผนก (${deptAPs.length} แผน)</h3>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        ${deptAPs.map(ap => {
          const st = STRATEGIES[ap.strategy] || STRATEGIES.S1;
          const logCount = (ap.monthlyLogs || []).length;
          return `
            <div class="rounded-2xl border border-slate-200/80 bg-white p-4 card-lift flex flex-col justify-between gap-3">
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-1.5">
                    <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold border ${st.badge}">${ap.strategy}</span>
                    <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600">${escapeHtml(ap.quarter)}</span>
                    ${ap.flagship ? '<span class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200"><i class="fa-solid fa-star text-amber-400 mr-0.5"></i>Flagship</span>' : ''}
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${getAPStatusBadgeClass(ap.status)}">${getAPStatusLabelTH(ap.status)}</span>
                </div>
                <h4 class="text-sm font-extrabold text-slate-900 leading-snug">${escapeHtml(ap.title)}</h4>
                <p class="text-[11px] text-slate-600"><strong>KR:</strong> ${escapeHtml(ap.kr)}</p>
                ${ap.notes ? `<p class="text-[11px] text-slate-500 bg-slate-50 rounded-xl p-2 border border-slate-100"><i class="fa-regular fa-comment-dots mr-1 text-[#ff8f48]"></i>${escapeHtml(ap.notes)}</p>` : ''}
              </div>
              <div class="space-y-2.5 pt-2 border-t border-slate-100">
                <div class="flex items-center gap-2">
                  <div class="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div class="h-full rounded-full" style="width:${getAPProgress(ap)}%; background: linear-gradient(90deg, ${dept.gradFrom}, ${dept.gradTo});"></div>
                  </div>
                  <span class="text-xs font-extrabold tabular-nums" style="color:${dept.color}">${getAPProgress(ap)}%</span>
                </div>
                <div class="flex items-center justify-between gap-2 text-[11px] no-print">
                  <button type="button" onclick="jumpToAPTimeline('${ap.id}')" class="font-bold text-[#003463] hover:text-[#ff8f48] hover:underline">
                    <i class="fa-solid fa-clock-rotate-left mr-1"></i>เปิดดู Timeline (${logCount})
                  </button>
                  <button type="button" onclick="openActionPlanModal('${ap.id}')" class="font-bold text-slate-500 hover:text-slate-800">
                    <i class="fa-solid fa-pen mr-0.5"></i>แก้ไข
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  document.getElementById('dashboard-content').innerHTML = html;

  // Render Selected KPI Monthly Trend Chart
  if (selKPI && typeof Chart !== 'undefined') {
    const ctx = document.getElementById('chart-dept-trend');
    if (ctx) {
      const vals = getScoredMonthly(selKPI);
      const refVal = selKPI.agg === 'sum' && selKPI.direction !== 'zero' ? (Number(selKPI.target) || 0) / 12 : (Number(selKPI.target) || 0);
      chartInstances.deptTrend = new Chart(ctx, {
        type: 'line',
        data: {
          labels: MONTHS_TH,
          datasets: [
            {
              label: `${selKPI.name} (${selKPI.unit || ''})`,
              data: vals,
              borderColor: dept.color,
              backgroundColor: dept.color + '22',
              borderWidth: 3,
              pointRadius: 5,
              pointHoverRadius: 7,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: dept.color,
              pointBorderWidth: 2.5,
              tension: 0.35,
              fill: true,
              spanGaps: false
            },
            {
              label: selKPI.agg === 'sum' && selKPI.direction !== 'zero' ? 'เป้าเฉลี่ยต่อเดือน' : 'เป้าหมาย 2570',
              data: MONTHS_TH.map(() => refVal),
              borderColor: '#f59e0b',
              borderDash: [6, 5],
              borderWidth: 2,
              pointRadius: 0,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top', labels: { font: { family: '"Noto Sans Thai", Inter, sans-serif', size: 11 }, usePointStyle: true } },
            tooltip: { callbacks: { label: c => `${c.dataset.label}: ${formatNumber(c.parsed.y, selKPI.unit)} ${selKPI.unit || ''}` } }
          },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, grid: { color: '#e2f1f5' } }
          }
        }
      });
    }
  }
}

/* =========================================================================
   6. TAB 2: MONTHLY KPI ENTRY SPREADSHEET
========================================================================= */
function setKPIEntryDept(code) {
  currentKPIEntryDept = code;
  renderKPIEntrySection();
  syncRoute();
}

function renderKPIEntrySection() {
  const pillsEl = document.getElementById('kpi-entry-dept-pills');
  if (pillsEl) {
    const list = [
      { code: 'ALL', label: `ทั้งหมด (${appData.kpis.length})` },
      ...['DIV', 'PHA', 'LAB', 'XRY', 'PHT', 'NUT'].map(c => ({
        code: c,
        label: `${DEPT_LABELS[c]} (${appData.kpis.filter(k => k.dept === c).length})`
      }))
    ];
    pillsEl.innerHTML = list.map(p => `
      <button type="button" onclick="setKPIEntryDept('${p.code}')"
        class="px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
          currentKPIEntryDept === p.code
            ? 'tab-pill-active border-transparent'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-[#fff5ee] hover:text-[#003463] hover:border-[#ff8f48]/40'
        }">${p.label}</button>
    `).join('');
  }
  const fullLink = document.getElementById('kpi-entry-full-link');
  if (fullLink) fullLink.href = `kpi-entry.html#${currentKPIEntryDept}`;
  renderKPIEntryTable();
}

/* ค่าและสถานะของช่องเดือนหนึ่งช่อง ใช้ทั้งตอนสร้างตารางและตอนปรับค่าในที่เดิม */
const KPI_INPUT_CLASS = 'kpi-input w-full min-w-[54px] px-1.5 py-1.5 rounded-lg border focus:border-[#003463] focus:bg-white focus:ring-2 focus:ring-[#ff8f48]/40 text-right font-semibold tabular-nums text-[11px] outline-none transition ';
function getMonthCell(kpi, m, derived) {
  const own = kpi.monthly?.[m] ?? null;
  if (derived[m] !== null) {
    return {
      value: derived[m], auto: true, tone: 'border-transparent bg-sky-50 text-sky-800 cursor-default',
      title: `คำนวณอัตโนมัติ: ${getDerivedInfo(kpi).source}${own !== null ? ` (ค่าที่เคยกรอกเอง ${own} ยังเก็บไว้)` : ''}`
    };
  }
  const issue = checkKPIValue(kpi, own);
  if (!issue) return { value: own ?? '', auto: false, tone: 'border-transparent hover:border-[#ff8f48]/50 bg-slate-50/70', title: '' };
  const open = getUnconfirmedIssue(kpi, m);
  return open
    ? { value: own, auto: false, tone: 'border-rose-300 bg-rose-50 text-rose-700', title: `ตรวจสอบค่า: ${issue.message}${issue.level === 'block' ? ' (ยังไม่นับคะแนน)' : ''}` }
    : { value: own, auto: false, tone: 'border-amber-300 bg-amber-50/70', title: `ยืนยันแล้ว: ${issue.message}` };
}
function buildKPIReviewHTML(kpi, derived) {
  return MONTHS_TH.map((label, m) => {
    const issue = derived[m] === null ? getUnconfirmedIssue(kpi, m) : null;
    return issue ? `<button type="button" onclick="reviewKPIMonth('${kpi.id}', ${m})" title="${escapeHtml(issue.message)}"
      class="px-1.5 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-bold transition"><i class="fa-solid fa-triangle-exclamation mr-0.5"></i>ตรวจสอบ ${label}</button>` : '';
  }).join('');
}
function buildKPIStatusHTML(kpi, ev) {
  return getStatusBadge(ev.status, ev.status === 'none' ? null : (kpi.direction === 'zero' ? (ev.actual === 0 ? 'ผ่าน (0)' : 'เกิดเหตุ') : pctText(ev.pct)));
}

/* ปรับแถวในที่เดิม ไม่สร้างใหม่ เพื่อไม่ให้เคอร์เซอร์หลุดจากช่องที่กำลังกรอก */
function refreshKPIRow(kpiId) {
  const kpi = appData.kpis.find(k => k.id === kpiId);
  const tr = document.querySelector(`tr[data-kpi-row="${kpiId}"]`);
  if (!kpi || !tr) return;
  const derived = getDerivedMonthly(kpi);
  tr.querySelectorAll('input[data-month]').forEach(input => {
    const cell = getMonthCell(kpi, Number(input.dataset.month), derived);
    if (input !== document.activeElement) input.value = cell.value;
    input.readOnly = cell.auto;
    input.title = cell.title;
    input.className = KPI_INPUT_CLASS + cell.tone;
  });
  const ev = evaluateKPI(kpi, 'YTD');
  document.getElementById(`ytd-${kpiId}`).textContent = ev.actual !== null ? formatNumber(ev.actual, kpi.unit) : '-';
  document.getElementById(`status-${kpiId}`).innerHTML = buildKPIStatusHTML(kpi, ev);
  document.getElementById(`review-${kpiId}`).innerHTML = buildKPIReviewHTML(kpi, derived);
}

function renderKPIEntryStats(list) {
  const statsEl = document.getElementById('kpi-entry-stats');
  if (!statsEl) return;
  const n = { green: 0, yellow: 0, red: 0, none: 0 };
  list.forEach(k => { n[evaluateKPI(k, 'YTD').status]++; });
  statsEl.innerHTML = `
    <span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">แสดง ${list.length} ตัวชี้วัด</span>
    <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">ผ่านเป้า ${n.green}</span>
    <span class="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">เฝ้าระวัง ${n.yellow}</span>
    <span class="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">ต่ำกว่าเป้า ${n.red}</span>
    <span class="px-2.5 py-1 rounded-full bg-white text-slate-500 border border-slate-200">รอข้อมูล ${n.none}</span>
  `;
}

function renderKPIEntryTable() {
  const q = (document.getElementById('kpi-search')?.value || '').trim().toLowerCase();
  const bscF = document.getElementById('kpi-filter-bsc')?.value || 'ALL';
  const stF = document.getElementById('kpi-filter-status')?.value || 'ALL';

  const filtered = appData.kpis.filter(k => {
    if (currentKPIEntryDept !== 'ALL' && k.dept !== currentKPIEntryDept) return false;
    if (bscF !== 'ALL' && k.bsc !== bscF) return false;
    if (q && !(k.name.toLowerCase().includes(q) || k.dept.toLowerCase().includes(q) || (k.baseline || '').toLowerCase().includes(q))) return false;
    if (stF !== 'ALL' && evaluateKPI(k, 'YTD').status !== stF) return false;
    return true;
  });

  renderKPIEntryStats(filtered);

  const tbody = document.getElementById('kpi-entry-tbody');
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="17" class="py-12 text-center text-slate-400 font-semibold">ไม่พบตัวชี้วัดตามเงื่อนไขที่ค้นหา</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((k, rowIdx) => {
    const d = DEPARTMENTS[k.dept] || DEPARTMENTS.DIV;
    const ev = evaluateKPI(k, 'YTD');
    const info = getDerivedInfo(k);
    const derived = getDerivedMonthly(k);
    return `
      <tr class="hover:bg-[#fff5ee]/60 transition group" data-kpi-row="${k.id}">
        <td class="py-2.5 px-3 sticky left-0 bg-white group-hover:bg-[#fff5ee] z-10 border-r border-[#003463]/10">
          <div class="flex items-start gap-2">
            <span class="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${d.badgeClass} shrink-0 mt-0.5">${k.dept}</span>
            <div class="min-w-0">
              <div class="font-bold text-slate-800 leading-snug">${escapeHtml(k.name)}</div>
              <div class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>${escapeHtml(BSC_LABELS[k.bsc] || k.bsc)}</span>
                ${k.weight ? `<span class="text-[#003463] font-bold">• น้ำหนัก ${k.weight}</span>` : ''}
                ${k.isRevenue ? '<span class="text-sky-600 font-bold">• รายได้</span>' : ''}
                ${k.isCostSaving ? '<span class="text-emerald-600 font-bold">• ลดต้นทุน</span>' : ''}
                ${info ? `<span class="text-sky-600 font-bold" title="${escapeHtml(info.source)}">• คำนวณอัตโนมัติ</span>` : ''}
              </div>
              <div id="review-${k.id}" class="flex flex-wrap gap-1 mt-0.5">${buildKPIReviewHTML(k, derived)}</div>
            </div>
          </div>
        </td>
        <td class="py-2 px-2 text-center">
          <div class="font-bold text-slate-800 tabular-nums whitespace-nowrap text-[11px]">${escapeHtml(formatTargetText(k))}</div>
          <div class="text-[9px] text-slate-400">${k.agg === 'sum' ? 'ผลรวม' : k.agg === 'latest' ? 'ล่าสุด' : 'เฉลี่ย'}</div>
        </td>
        ${Array.from({ length: 12 }, (_, mIdx) => {
          const cell = getMonthCell(k, mIdx, derived);
          return `
            <td class="p-1">
              <input type="number" step="any" value="${cell.value}" ${cell.auto ? 'readonly' : ''} title="${escapeHtml(cell.title)}"
                data-row="${rowIdx}" data-month="${mIdx}"
                onchange="commitKPIInput(this, '${k.id}', ${mIdx})"
                onkeydown="handleKPIEnterKey(event, ${rowIdx}, ${mIdx})"
                placeholder="-"
                class="${KPI_INPUT_CLASS}${cell.tone}" />
            </td>
          `;
        }).join('')}
        <td class="py-2 px-2.5 text-right font-extrabold text-slate-900 bg-[#fff5ee]/50 border-l border-[#003463]/10 tabular-nums whitespace-nowrap" id="ytd-${k.id}">
          ${ev.actual !== null ? formatNumber(ev.actual, k.unit) : '-'}
        </td>
        <td class="py-2 px-2 text-center bg-[#fff5ee]/50" id="status-${k.id}">
          ${buildKPIStatusHTML(k, ev)}
        </td>
        <td class="py-2 px-2 text-center bg-[#fff5ee]/50">
          <div class="flex items-center justify-center gap-1">
            <button type="button" onclick="openEditKPIModal('${k.id}')" title="แก้ไข KPI"
              class="w-7 h-7 rounded-lg bg-white hover:bg-sky-50 text-sky-600 border border-slate-200 hover:border-sky-300 transition flex items-center justify-center">
              <i class="fa-solid fa-pen text-[10px]"></i>
            </button>
            <button type="button" onclick="deleteKPI('${k.id}')" title="ลบ KPI"
              class="w-7 h-7 rounded-lg bg-white hover:bg-rose-50 text-rose-500 border border-slate-200 hover:border-rose-300 transition flex items-center justify-center">
              <i class="fa-solid fa-trash text-[10px]"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function handleKPIEnterKey(e, rowIdx, mIdx) {
  if (e.key === 'Enter') {
    e.preventDefault();
    e.target.blur();
    if (!document.getElementById('modal-confirm').classList.contains('hidden')) return; // กำลังถามยืนยันค่าผิดปกติ
    const next = document.querySelector(`input[data-row="${rowIdx + 1}"][data-month="${mIdx}"]`);
    if (next) next.focus();
  }
}

function commitKPIInput(input, kpiId, monthIdx) {
  if (input.validity.badInput) {
    showToast('ตัวเลขไม่ถูกต้อง ช่องนี้ยังไม่ถูกบันทึก', 'warning');
    input.value = '';
    refreshKPIRow(kpiId);
    return;
  }
  updateKPIMonth(kpiId, monthIdx, input.value);
}

/* confirmed = ผู้ใช้กดยืนยันค่าที่ระบบเตือนว่าผิดปกติแล้ว */
function updateKPIMonth(kpiId, monthIdx, rawVal, confirmed = false) {
  const kpi = appData.kpis.find(k => k.id === kpiId);
  if (!kpi) return;
  if (getDerivedMonthly(kpi)[monthIdx] !== null) { refreshKPIRow(kpiId); return; }
  const trimmed = String(rawVal ?? '').trim();
  const val = trimmed === '' ? null : parseFloat(trimmed);
  if (Number.isNaN(val)) { refreshKPIRow(kpiId); return; }

  const issue = checkKPIValue(kpi, val);
  if (issue && !confirmed) {
    openConfirm(
      'ตรวจสอบตัวเลขก่อนบันทึก',
      `${kpi.name} เดือน ${MONTHS_TH[monthIdx]} = ${val.toLocaleString('th-TH', { maximumFractionDigits: 4 })} ${kpi.unit || ''}: ${issue.message} ถ้ากดยกเลิก ช่องนี้จะกลับเป็นค่าเดิม`,
      'ยืนยันค่านี้',
      () => updateKPIMonth(kpiId, monthIdx, val, true),
      'fa-triangle-exclamation', 'rose',
      () => refreshKPIRow(kpiId)
    );
    return;
  }

  if (!Array.isArray(kpi.monthly)) kpi.monthly = Array(12).fill(null);
  kpi.monthly[monthIdx] = val;
  const marks = { ...kpi.confirmedMonths };
  if (issue) marks[monthIdx] = val; else delete marks[monthIdx];
  kpi.confirmedMonths = marks;
  saveData('อัปเดต KPI แล้ว');

  refreshKPIRow(kpiId);
  appData.kpis.filter(getDerivedInfo).forEach(k => refreshKPIRow(k.id));
  renderKPIEntryStats([...document.querySelectorAll('tr[data-kpi-row]')].map(tr => appData.kpis.find(k => k.id === tr.dataset.kpiRow)).filter(Boolean));
  logBackendActivity('UPDATE_KPI_MONTH', 'KPI', kpi.id, `${kpi.name} (${kpi.dept}) • ${MONTHS_TH[monthIdx]} = ${val === null ? 'ล้างค่า' : val}`, {
    debounceKey: `KPI_${kpi.id}_${monthIdx}`,
    delay: 700
  });
  queueGSheetKPIUpsert(kpi, `${MONTHS_TH[monthIdx]} = ${val === null ? '-' : val}`, false);
}

/* ยืนยันค่าผิดปกติที่บันทึกไว้ก่อนหน้านี้ */
function reviewKPIMonth(kpiId, monthIdx) {
  const kpi = appData.kpis.find(k => k.id === kpiId);
  if (kpi) updateKPIMonth(kpiId, monthIdx, kpi.monthly?.[monthIdx]);
}

function syncKPIModalFields(changedField = '') {
  const dirEl = document.getElementById('kpi-direction');
  const tgtEl = document.getElementById('kpi-target');
  const aggEl = document.getElementById('kpi-agg');
  const deptEl = document.getElementById('kpi-dept');
  const wEl = document.getElementById('kpi-weight');
  const hintEl = document.getElementById('kpi-weight-hint');
  const editId = document.getElementById('kpi-id')?.value.trim() || null;
  if (!dirEl || !tgtEl || !aggEl || !deptEl || !wEl) return;

  const isZero = dirEl.value === 'zero';
  if (isZero) {
    tgtEl.value = '0';
    aggEl.value = 'sum';
  } else if (changedField === 'direction' && tgtEl.value === '0') {
    tgtEl.value = '';
  }
  tgtEl.disabled = isZero;
  aggEl.disabled = isZero;

  const isDiv = deptEl.value === 'DIV';
  if (!isDiv) wEl.value = '0';
  wEl.disabled = !isDiv;
  if (hintEl) {
    const others = appData.kpis
      .filter(k => k.dept === 'DIV' && k.id !== editId)
      .reduce((s, k) => s + (Number(k.weight) || 0), 0);
    const total = cleanFloat(others + (parseFloat(wEl.value) || 0));
    hintEl.textContent = !isDiv
      ? 'ใช้เฉพาะระดับฝ่าย (DIV)'
      : `รวมระดับฝ่าย ${total}${total === 100 ? ' (ครบ 100)' : ' (ควรรวมได้ 100)'}`;
  }
}

function openAddKPIModal() {
  document.getElementById('modal-kpi-title').innerHTML = '<i class="fa-solid fa-plus-circle"></i> เพิ่มตัวชี้วัด (KPI) ใหม่';
  document.getElementById('kpi-id').value = '';
  document.getElementById('kpi-name').value = '';
  document.getElementById('kpi-dept').value = currentKPIEntryDept === 'ALL' ? 'DIV' : currentKPIEntryDept;
  document.getElementById('kpi-bsc').value = 'Financial';
  document.getElementById('kpi-target').value = '';
  document.getElementById('kpi-unit').value = '%';
  document.getElementById('kpi-weight').value = '0';
  document.getElementById('kpi-direction').value = 'higher';
  document.getElementById('kpi-agg').value = 'avg';
  document.getElementById('kpi-baseline').value = '';
  document.getElementById('kpi-is-revenue').checked = false;
  document.getElementById('kpi-is-cost').checked = false;
  renderAlignmentPicker('kpi-align-list', 'kpi-align', [], false);
  syncKPIModalFields();
  openModal('modal-kpi');
}

function openEditKPIModal(id) {
  const k = appData.kpis.find(x => x.id === id);
  if (!k) return;
  document.getElementById('modal-kpi-title').innerHTML = '<i class="fa-solid fa-pen-to-square"></i> แก้ไขตัวชี้วัด (KPI)';
  document.getElementById('kpi-id').value = k.id;
  document.getElementById('kpi-name').value = k.name || '';
  document.getElementById('kpi-dept').value = k.dept || 'DIV';
  document.getElementById('kpi-bsc').value = k.bsc || 'Financial';
  document.getElementById('kpi-target').value = k.target ?? 0;
  document.getElementById('kpi-unit').value = k.unit || '';
  document.getElementById('kpi-weight').value = k.weight ?? 0;
  document.getElementById('kpi-direction').value = k.direction || 'higher';
  document.getElementById('kpi-agg').value = k.agg || 'avg';
  document.getElementById('kpi-baseline').value = k.baseline || '';
  document.getElementById('kpi-is-revenue').checked = Boolean(k.isRevenue);
  document.getElementById('kpi-is-cost').checked = Boolean(k.isCostSaving);
  renderAlignmentPicker('kpi-align-list', 'kpi-align', getKPIAlignCodes(k), false);
  syncKPIModalFields();
  openModal('modal-kpi');
}

function saveKPIForm(e) {
  e.preventDefault();
  const id = document.getElementById('kpi-id').value.trim();
  const res = validateKPIFormData({
    dept: document.getElementById('kpi-dept').value,
    bsc: document.getElementById('kpi-bsc').value,
    name: document.getElementById('kpi-name').value,
    target: document.getElementById('kpi-target').value,
    unit: document.getElementById('kpi-unit').value,
    direction: document.getElementById('kpi-direction').value,
    agg: document.getElementById('kpi-agg').value,
    weight: document.getElementById('kpi-weight').value,
    baseline: document.getElementById('kpi-baseline').value.trim() || '-',
    isRevenue: document.getElementById('kpi-is-revenue').checked,
    isCostSaving: document.getElementById('kpi-is-cost').checked,
    alignCodes: getCheckedValues('kpi-align')
  }, appData.kpis, id || null);
  if (!res.ok) {
    showToast(res.error, 'warning');
    const fieldEl = document.getElementById(`kpi-${res.field}`);
    if (fieldEl && !fieldEl.disabled) fieldEl.focus();
    return;
  }
  const obj = res.value;
  if (id) {
    const idx = appData.kpis.findIndex(k => k.id === id);
    if (idx !== -1) appData.kpis[idx] = { ...appData.kpis[idx], ...obj };
    showToast('แก้ไข KPI เรียบร้อยแล้ว');
    saveData('บันทึก KPI แล้ว');
    if (idx !== -1) {
      logBackendActivity('UPDATE_KPI', 'KPI', appData.kpis[idx].id, `แก้ไข KPI: ${appData.kpis[idx].name} (${appData.kpis[idx].dept})`);
      queueGSheetKPIUpsert(appData.kpis[idx], 'แก้ไขคุณสมบัติตัวชี้วัด', true);
    }
  } else {
    const newKPI = { id: `KPI-${Date.now()}`, ...obj, monthly: Array(12).fill(null) };
    appData.kpis.push(newKPI);
    showToast('เพิ่ม KPI ใหม่เรียบร้อยแล้ว');
    saveData('บันทึก KPI แล้ว');
    logBackendActivity('ADD_KPI', 'KPI', newKPI.id, `เพิ่ม KPI ใหม่: ${newKPI.name} (${newKPI.dept})`);
    queueGSheetKPIUpsert(newKPI, 'เพิ่มตัวชี้วัด KPI ใหม่', true);
  }
  updateNavCounts();
  closeModal('modal-kpi');
  renderKPIEntrySection();
}

function deleteKPI(id) {
  const k = appData.kpis.find(x => x.id === id);
  if (!k) return;
  openConfirm('ลบตัวชี้วัด KPI?', `คุณต้องการลบ "${k.name}" และข้อมูลรายเดือนทั้งหมดใช่หรือไม่`, 'ลบรายการ', () => {
    appData.kpis = appData.kpis.filter(x => x.id !== id);
    saveData('ลบ KPI แล้ว');
    logBackendActivity('DELETE_KPI', 'KPI', id, `ลบ KPI: ${k.name} (${k.dept})`);
    enqueueGSheetRequest('deleteKPI', { kpiId: id, kpiName: k.name, detail: `ลบ KPI แผนก ${k.dept}` });
    queueGSheetDerivedUpserts();
    updateNavCounts();
    renderKPIEntrySection();
    showToast('ลบ KPI เรียบร้อยแล้ว');
  });
}

function openClearMonthlyModal() {
  const scopeLabel = currentKPIEntryDept === 'ALL' ? 'ทุกแผนกทั้งหมด' : `แผนก ${currentKPIEntryDept}`;
  openConfirm(
    'ล้างตัวเลขรายเดือน?',
    `ระบบจะล้างเฉพาะตัวเลขในช่อง ม.ค.–ธ.ค. ของ${scopeLabel} เพื่อเริ่มกรอกข้อมูลจริง (ชื่อ KPI และเป้าหมายจะยังคงอยู่ครบ ส่วน KPI ระดับฝ่ายที่คำนวณอัตโนมัติจะเปลี่ยนตามข้อมูลแผนก)`,
    'ล้างตัวเลข',
    () => {
      const deptScope = currentKPIEntryDept;
      appData.kpis.forEach(k => {
        if (deptScope === 'ALL' || k.dept === deptScope) {
          k.monthly = Array(12).fill(null);
          k.confirmedMonths = {};
        }
      });
      saveData('ล้างตัวเลขรายเดือนแล้ว');
      logBackendActivity('CLEAR_MONTHLY', 'KPI', deptScope, `ล้างตัวเลขรายเดือน (${scopeLabel})`);
      enqueueGSheetRequest('clearKPIMonthly', { dept: deptScope, detail: `ล้างตัวเลขรายเดือน (${scopeLabel})` });
      gsheetDerivedSent = {};
      queueGSheetDerivedUpserts();
      renderKPIEntryTable();
      showToast('ล้างตัวเลขรายเดือนเรียบร้อยแล้ว พร้อมกรอกข้อมูลจริง');
    }
  );
}

/* =========================================================================
   7. TAB 3: ACTION PLAN + EXPANDABLE MONTHLY TIMELINE
========================================================================= */
function updateAPViewToggleButtons() {
  const tBtn = document.getElementById('ap-view-table-btn');
  const rBtn = document.getElementById('ap-view-roadmap-btn');
  if (tBtn && rBtn) {
    if (currentAPView === 'table') {
      tBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-[#003463] shadow-sm transition';
      rBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-[#003463] transition';
    } else {
      rBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-[#003463] shadow-sm transition';
      tBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-[#003463] transition';
    }
  }
}

function setActionPlanView(view) {
  currentAPView = view;
  updateAPViewToggleButtons();
  renderActionPlans();
}

function jumpToAPTimeline(apId) {
  expandedAPIds.add(apId);
  const apSearch = document.getElementById('ap-search');
  if (apSearch) apSearch.value = '';
  ['ap-filter-strategy', 'ap-filter-status', 'ap-filter-quarter'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = 'ALL';
  });
  const fg = document.getElementById('ap-only-flagship'); if (fg) fg.checked = false;
  const it = document.getElementById('ap-only-it'); if (it) it.checked = false;
  switchMainTab('action-plan', { apDept: 'ALL', apView: 'table' });
  setTimeout(() => {
    const row = document.getElementById(`ap-row-${apId}`);
    if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 120);
}

function toggleAPExpand(apId) {
  if (expandedAPIds.has(apId)) expandedAPIds.delete(apId);
  else expandedAPIds.add(apId);
  renderActionPlans();
}

function expandCollapseAllAP(expand) {
  if (expand) appData.actionPlans.forEach(a => expandedAPIds.add(a.id));
  else expandedAPIds.clear();
  renderActionPlans();
}

function setAPTimelineMonthFilter(apId, monthIdx) {
  if (apTimelineMonthFilter[apId] === monthIdx) apTimelineMonthFilter[apId] = 'ALL';
  else apTimelineMonthFilter[apId] = monthIdx;
  renderActionPlans();
}

function toggleAPTimelineSort(apId) {
  apTimelineSortOrder[apId] = (apTimelineSortOrder[apId] === 'desc') ? 'asc' : 'desc';
  renderActionPlans();
}

function getFilteredActionPlans() {
  const q = (document.getElementById('ap-search')?.value || '').trim().toLowerCase();
  const deptF = document.getElementById('ap-filter-dept')?.value || 'ALL';
  const stF = document.getElementById('ap-filter-strategy')?.value || 'ALL';
  const statusF = document.getElementById('ap-filter-status')?.value || 'ALL';
  const qF = document.getElementById('ap-filter-quarter')?.value || 'ALL';
  const onlyFlag = document.getElementById('ap-only-flagship')?.checked;
  const onlyIT = document.getElementById('ap-only-it')?.checked;

  return appData.actionPlans.filter(a => {
    if (deptF !== 'ALL' && a.dept !== deptF) return false;
    if (stF !== 'ALL' && a.strategy !== stF) return false;
    if (statusF !== 'ALL' && a.status !== statusF) return false;
    if (!quarterMatches(a.quarter, qF)) return false;
    if (onlyFlag && !a.flagship) return false;
    if (onlyIT && !a.isIT) return false;
    if (q) {
      const blob = `${a.title} ${a.kr} ${a.owner} ${a.dept} ${a.notes || ''}`.toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });
}

function renderActionPlans() {
  const list = getFilteredActionPlans();
  const total = list.length;
  const avgProg = total ? Math.round(list.reduce((s, a) => s + getAPProgress(a), 0) / total) : 0;
  const completed = list.filter(a => a.status === 'Completed').length;
  const inProg = list.filter(a => a.status === 'In Progress').length;
  const atRisk = list.filter(a => a.status === 'At Risk').length;
  const notStarted = list.filter(a => a.status === 'Not Started').length;

  document.getElementById('ap-summary-cards').innerHTML = `
    <div class="surface-card card-lift rounded-2xl p-3.5 text-center border-b-2 border-b-slate-300">
      <div class="text-[11px] font-bold text-slate-500">แผนงานที่แสดง</div>
      <div class="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">${total}</div>
    </div>
    <div class="surface-card card-lift rounded-2xl p-3.5 text-center bg-gradient-to-br from-white to-[#fff5ee] border-b-2 border-b-[#ff8f48]">
      <div class="text-[11px] font-bold text-[#003463]">ความคืบหน้าเฉลี่ย</div>
      <div class="text-2xl font-extrabold text-[#003463] tabular-nums mt-0.5">${avgProg}%</div>
    </div>
    <div class="surface-card card-lift rounded-2xl p-3.5 text-center bg-gradient-to-br from-white to-emerald-50 border-b-2 border-b-emerald-400">
      <div class="text-[11px] font-bold text-emerald-700">เสร็จสิ้น</div>
      <div class="text-2xl font-extrabold text-emerald-600 tabular-nums mt-0.5">${completed}</div>
    </div>
    <div class="surface-card card-lift rounded-2xl p-3.5 text-center bg-gradient-to-br from-white to-sky-50 border-b-2 border-b-sky-400">
      <div class="text-[11px] font-bold text-sky-700">กำลังดำเนินการ</div>
      <div class="text-2xl font-extrabold text-sky-600 tabular-nums mt-0.5">${inProg}</div>
    </div>
    <div class="surface-card card-lift rounded-2xl p-3.5 text-center bg-gradient-to-br from-white to-rose-50 border-b-2 border-b-rose-400">
      <div class="text-[11px] font-bold text-rose-700">ล่าช้า / เสี่ยง</div>
      <div class="text-2xl font-extrabold text-rose-500 tabular-nums mt-0.5">${atRisk}</div>
    </div>
    <div class="surface-card card-lift rounded-2xl p-3.5 text-center bg-gradient-to-br from-white to-violet-50 border-b-2 border-b-violet-300">
      <div class="text-[11px] font-bold text-violet-700">ยังไม่เริ่ม</div>
      <div class="text-2xl font-extrabold text-slate-600 tabular-nums mt-0.5">${notStarted}</div>
    </div>
  `;

  const area = document.getElementById('ap-content-area');
  if (currentAPView === 'roadmap') area.innerHTML = buildRoadmapHTML(list);
  else area.innerHTML = buildAPTableHTML(list);
}

function buildExpandedTimelineHTML(ap) {
  const logs = Array.isArray(ap.monthlyLogs) ? ap.monthlyLogs : [];
  const ordered = getSortedLogsWithDelta(logs);
  const planned = getPlannedMonthsForQuarter(ap.quarter);
  const filterM = apTimelineMonthFilter[ap.id] ?? 'ALL';
  const sortOrder = apTimelineSortOrder[ap.id] || 'asc';
  const editingId = apEditingLogId[ap.id] || null;
  const editingLog = editingId ? logs.find(l => l.id === editingId) : null;

  const byMonth = MONTHS_TH.map((_, mIdx) => {
    const mLogs = ordered.filter(l => Number(l.month) === mIdx);
    return { monthIdx: mIdx, logs: mLogs, latest: mLogs.length ? mLogs[mLogs.length - 1] : null };
  });

  let visibleLogs = filterM === 'ALL' ? ordered : ordered.filter(l => Number(l.month) === Number(filterM));
  if (sortOrder === 'desc') visibleLogs = [...visibleLogs].reverse();

  const draft = apTimelineDrafts[ap.id] || null;
  const defaultMonth = draft ? Number(draft.month) : (editingLog ? Number(editingLog.month) : (filterM !== 'ALL' ? Number(filterM) : (ordered.length ? Number(ordered[ordered.length - 1].month) : planMonthOf())));
  const defaultDate = draft ? draft.date : (editingLog ? editingLog.date : defaultDateForMonth(defaultMonth));
  const defaultStatus = draft ? draft.status : (editingLog ? editingLog.status : (ap.status === 'Not Started' ? 'In Progress' : ap.status));
  const defaultProg = draft ? draft.progress : (editingLog ? editingLog.progress : (ap.status === 'Not Started' && defaultStatus === 'In Progress' ? 15 : getAPProgress(ap)));
  const defaultAuthor = draft ? draft.author : (editingLog ? (editingLog.author || '') : (userProfile.name || ap.owner || ''));
  const defaultNote = draft ? draft.note : (editingLog ? (editingLog.note || '') : '');

  return `
    <div class="bg-gradient-to-br from-[#fff5ee]/70 via-white to-slate-50/70 border-t border-b border-[#003463]/15 p-4 sm:p-5 space-y-4">
      <!-- Top Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="px-2.5 py-1 rounded-xl bg-gradient-to-r from-[#003463] to-[#0b4a82] text-white text-[11px] font-bold">
            <i class="fa-solid fa-clock-rotate-left mr-1 text-[#ff8f48]"></i>Timeline รายเดือน (ปี 2570)
          </span>
          <span class="text-xs font-bold text-slate-700">${escapeHtml(ap.title)}</span>
          ${filterM !== 'ALL' ? `<button type="button" onclick="setAPTimelineMonthFilter('${ap.id}', 'ALL')" class="px-2 py-0.5 rounded-full bg-[#fff5ee] text-[#003463] border border-[#ff8f48]/40 text-[10px] font-bold hover:bg-[#ffeadc]">ล้างตัวกรอง (${MONTHS_TH[filterM]}) <i class="fa-solid fa-xmark ml-0.5"></i></button>` : ''}
        </div>
        <button type="button" onclick="toggleAPTimelineSort('${ap.id}')"
          class="px-2.5 py-1 rounded-xl bg-white border border-[#003463]/20 text-[11px] font-bold text-[#003463] hover:bg-[#fff5ee] transition">
          <i class="fa-solid fa-arrow-down-short-wide mr-1"></i>${sortOrder === 'asc' ? 'เรียง: ม.ค. → ธ.ค.' : 'เรียง: ล่าสุดก่อน'}
        </button>
      </div>

      <!-- 12-Month Visual Overview Strip -->
      <div class="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
        ${byMonth.map(m => {
          const hasLog = m.logs.length > 0 && Boolean(m.latest);
          const isPlanned = planned.has(m.monthIdx);
          const isSel = filterM !== 'ALL' && Number(filterM) === m.monthIdx;
          return `
            <button type="button" onclick="setAPTimelineMonthFilter('${ap.id}', ${m.monthIdx})"
              class="rounded-xl p-2 text-center border transition-all relative ${
                isSel
                  ? 'bg-gradient-to-br from-[#003463] to-[#0b4a82] text-white border-transparent shadow-md ring-2 ring-[#ff8f48]/50'
                  : hasLog
                  ? 'bg-white text-slate-800 border-[#003463]/30 hover:border-[#003463] shadow-sm'
                  : isPlanned
                  ? 'bg-[#fff5ee]/70 text-slate-500 border-dashed border-[#ff8f48]/45 hover:bg-white'
                  : 'bg-white/60 text-slate-400 border-slate-200 hover:bg-white'
              }">
              ${hasLog && m.logs.length > 1 ? `<span class="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-[#ff8f48] text-white text-[9px] font-bold leading-none shadow">${m.logs.length}</span>` : ''}
              <div class="text-[11px] font-bold">${MONTHS_TH[m.monthIdx]}</div>
              ${hasLog ? `
                <div class="mt-0.5 flex items-center justify-center gap-1">
                  <span class="w-1.5 h-1.5 rounded-full ${getAPStatusDotClass(m.latest.status)}"></span>
                  <span class="text-[11px] font-extrabold tabular-nums">${m.latest.progress}%</span>
                </div>
              ` : `<div class="mt-0.5 text-[10px] opacity-75">${isPlanned ? 'ในแผน' : '-'}</div>`}
            </button>
          `;
        }).join('')}
      </div>

      <!-- Split Panel: Vertical Timeline Feed + Inline Add/Edit Monthly Log Form -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div class="lg:col-span-7 bg-white rounded-2xl border border-[#003463]/15 p-4 shadow-sm max-h-[360px] overflow-y-auto">
          ${visibleLogs.length === 0 ? `
            <div class="py-8 text-center text-slate-400 text-xs">
              <i class="fa-regular fa-calendar-xmark text-2xl mb-2 block text-slate-300"></i>
              ยังไม่มีการบันทึกความคืบหน้า${filterM !== 'ALL' ? `ในเดือน ${MONTHS_FULL_TH[filterM]}` : ''}
            </div>
          ` : `
            <div class="relative pl-6 space-y-3.5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-[#003463]/40 before:via-[#ff8f48]/50 before:to-slate-200">
              ${visibleLogs.map(log => `
                <div class="relative bg-slate-50/70 hover:bg-[#fff5ee]/70 rounded-2xl border border-slate-200/70 p-3 transition">
                  <span class="absolute -left-[22px] top-3.5 w-3.5 h-3.5 rounded-full ${getAPStatusDotClass(log.status)} ring-4 ring-white shadow-sm"></span>
                  <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div class="flex items-center flex-wrap gap-1.5">
                      <span class="px-2 py-0.5 rounded-lg bg-[#003463] text-white text-[10px] font-bold">${MONTHS_TH[log.month]} 2570</span>
                      <span class="text-[10px] text-slate-500 font-medium">${escapeHtml(log.date || '-')}</span>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${getAPStatusBadgeClass(log.status)}">${getAPStatusLabelTH(log.status)}</span>
                      <span class="text-xs font-extrabold text-slate-900 tabular-nums">${log.progress}%</span>
                      ${log.delta !== null && log.delta !== 0 ? `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold ${log.delta > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${log.delta > 0 ? '+' : ''}${log.delta}%</span>` : ''}
                    </div>
                    <div class="flex items-center gap-1">
                      <button type="button" onclick="editAPMonthlyLog('${ap.id}', '${log.id}')" title="แก้ไขบันทึกนี้"
                        class="w-6 h-6 rounded-lg bg-white hover:bg-sky-50 text-sky-600 border border-slate-200 flex items-center justify-center text-[10px]">
                        <i class="fa-solid fa-pen"></i>
                      </button>
                      <button type="button" onclick="deleteAPMonthlyLog('${ap.id}', '${log.id}')" title="ลบบันทึกนี้"
                        class="w-6 h-6 rounded-lg bg-white hover:bg-rose-50 text-rose-500 border border-slate-200 flex items-center justify-center text-[10px]">
                        <i class="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </div>
                  <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(log.note)}</p>
                  <div class="text-[10px] text-slate-400 mt-1"><i class="fa-regular fa-user mr-1"></i>ผู้บันทึก: ${escapeHtml(log.author || '-')}</div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <form onsubmit="submitAPMonthlyLog(event, '${ap.id}')" data-tl-form="${ap.id}" class="lg:col-span-5 bg-white rounded-2xl border border-[#003463]/15 p-4 shadow-sm space-y-3 text-xs">
          <div class="flex items-center justify-between">
            <h4 class="font-extrabold text-[#003463] flex items-center gap-1.5">
              <i class="fa-solid ${editingLog ? 'fa-pen-to-square text-sky-500' : 'fa-circle-plus text-[#ff8f48]'}"></i>
              ${editingLog ? 'แก้ไขบันทึกประจำเดือน' : 'เพิ่มบันทึกความคืบหน้ารายเดือน'}
            </h4>
            ${editingLog ? `<button type="button" onclick="cancelEditAPMonthlyLog('${ap.id}')" class="text-[11px] font-bold text-slate-500 hover:underline">ยกเลิกแก้ไข</button>` : ''}
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <label class="font-bold text-slate-600 text-[11px]">เดือน
              <select id="log-month-${ap.id}" onchange="onTimelineMonthChange(this, 'log-date-${ap.id}', '${ap.id}')" class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50">
                ${MONTHS_FULL_TH.map((mn, i) => `<option value="${i}" ${defaultMonth === i ? 'selected' : ''}>${mn} 2570</option>`).join('')}
              </select>
            </label>
            <label class="font-bold text-slate-600 text-[11px]">วันที่บันทึก
              <input type="date" id="log-date-${ap.id}" value="${escapeHtml(defaultDate)}" required onchange="captureTimelineDraft('${ap.id}')"
                class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50" />
            </label>
            <label class="font-bold text-slate-600 text-[11px]">สถานะ
              <select id="log-status-${ap.id}" onchange="syncTimelineFormStatusProgress('${ap.id}', 'status')" class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50">
                <option value="Not Started" ${defaultStatus === 'Not Started' ? 'selected' : ''}>ยังไม่เริ่ม</option>
                <option value="In Progress" ${defaultStatus === 'In Progress' ? 'selected' : ''}>กำลังดำเนินการ</option>
                <option value="At Risk" ${defaultStatus === 'At Risk' ? 'selected' : ''}>ล่าช้า/เสี่ยง</option>
                <option value="Completed" ${defaultStatus === 'Completed' ? 'selected' : ''}>เสร็จสิ้น</option>
              </select>
            </label>
            <label class="font-bold text-slate-600 text-[11px]">ความคืบหน้า (%)
              <input type="number" min="0" max="100" id="log-prog-${ap.id}" value="${defaultProg}" required oninput="syncTimelineFormStatusProgress('${ap.id}', 'progress')"
                class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50" />
            </label>
          </div>
          <label class="block font-bold text-slate-600 text-[11px]">ผู้บันทึก
            <input type="text" id="log-author-${ap.id}" value="${escapeHtml(defaultAuthor)}" oninput="captureTimelineDraft('${ap.id}')"
              class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50" />
          </label>
          <label class="block font-bold text-slate-600 text-[11px]">รายละเอียดความคืบหน้า / อุปสรรค <span class="text-rose-500">*</span>
            <textarea id="log-note-${ap.id}" rows="2" required placeholder="ระบุกิจกรรมที่ทำสำเร็จ ผลลัพธ์ หรือปัญหาที่พบ..." oninput="captureTimelineDraft('${ap.id}')"
              class="mt-0.5 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-2 focus:ring-[#ff8f48]/50">${escapeHtml(defaultNote)}</textarea>
          </label>
          <button type="submit" class="w-full btn-primary py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-floppy-disk"></i> ${editingLog ? 'อัปเดตบันทึกนี้' : 'บันทึกลง Timeline รายเดือน'}
          </button>
        </form>
      </div>
    </div>
  `;
}

function buildAPLinksHTML(ap) {
  const kpis = getAPKPIs(ap).map(k => `<span title="${escapeHtml(k.name)}">${escapeHtml(k.id)}</span>`);
  const dims = HOSPITAL_ALIGNMENT.filter(i => getAPAlignCodes(ap).includes(i.code)).map(i => `<span title="${escapeHtml(i.hospKpi)}">${i.code}</span>`);
  if (!kpis.length && !dims.length) return '<div class="text-[11px] text-slate-400 mt-1"><i class="fa-solid fa-link-slash mr-1"></i>ยังไม่ได้เชื่อมโยง KPI หรือด้าน Alignment</div>';
  return `<div class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-link text-sky-500 mr-1"></i>${[
    kpis.length ? `KPI: ${kpis.join(', ')}` : '', dims.length ? `Alignment: ${dims.join(', ')}` : ''
  ].filter(Boolean).join(' • ')}</div>`;
}

function buildAPTableHTML(list) {
  if (list.length === 0) {
    return `<div class="surface-card rounded-3xl py-16 text-center text-slate-400 font-semibold text-sm">ไม่พบแผนงานตามเงื่อนไขที่กรอง</div>`;
  }

  return `
    <div class="surface-card rounded-3xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[1120px]">
          <thead class="table-head-grad text-white text-[11px]">
            <tr>
              <th class="py-3.5 px-2 w-10 text-center" title="ขยายดู Timeline"><i class="fa-solid fa-clock-rotate-left"></i></th>
              <th class="py-3.5 px-3 w-28">แผนก / กลยุทธ์</th>
              <th class="py-3.5 px-4">ชื่อโครงการ / Key Result / Timeline</th>
              <th class="py-3.5 px-3 w-36">ผู้รับผิดชอบ</th>
              <th class="py-3.5 px-3 text-center w-24">ช่วงเวลา</th>
              <th class="py-3.5 px-3 text-center w-36">สถานะ</th>
              <th class="py-3.5 px-3 w-44">ความคืบหน้า</th>
              <th class="py-3.5 px-3 text-center w-24">จัดการ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs bg-white">
            ${list.map(ap => {
              const d = DEPARTMENTS[ap.dept] || DEPARTMENTS.DIV;
              const st = STRATEGIES[ap.strategy] || STRATEGIES.S1;
              const expanded = expandedAPIds.has(ap.id);
              const logs = ap.monthlyLogs || [];
              const loggedMonthsCount = new Set(logs.map(l => Number(l.month))).size;
              return `
                <tr id="ap-row-${ap.id}" class="hover:bg-[#fff5ee]/60 transition ${expanded ? 'bg-[#fff5ee]/60' : ''}">
                  <td class="py-3 px-2 text-center align-top">
                    <button type="button" onclick="toggleAPExpand('${ap.id}')" title="เปิด/ปิด Timeline รายเดือน"
                      class="w-7 h-7 rounded-xl border transition flex items-center justify-center ${
                        expanded ? 'bg-[#003463] text-white border-[#003463]' : 'bg-white hover:bg-[#fff5ee] text-[#003463] border-[#003463]/20'
                      }">
                      <i class="fa-solid fa-chevron-right text-[10px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
                    </button>
                  </td>
                  <td class="py-3 px-3 align-top">
                    <div class="flex flex-col gap-1 items-start">
                      <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold border ${d.badgeClass}">${ap.dept}</span>
                      <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold border ${st.badge}">${ap.strategy}</span>
                    </div>
                  </td>
                  <td class="py-3 px-4 align-top">
                    <div class="flex items-center flex-wrap gap-1.5">
                      <span class="font-extrabold text-slate-900 text-[13px] leading-snug">${escapeHtml(ap.title)}</span>
                      ${ap.flagship ? '<span class="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold"><i class="fa-solid fa-star text-amber-400 mr-0.5"></i>Flagship</span>' : ''}
                      ${ap.isIT ? '<span class="px-1.5 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 text-[9px] font-bold"><i class="fa-solid fa-microchip mr-0.5"></i>IT</span>' : ''}
                    </div>
                    <div class="text-[11px] text-slate-600 mt-1"><strong>KR:</strong> ${escapeHtml(ap.kr || '-')}</div>
                    ${buildAPLinksHTML(ap)}
                    ${ap.notes ? `<div class="text-[11px] text-slate-500 mt-1"><i class="fa-regular fa-comment-dots text-[#ff8f48] mr-1"></i>${escapeHtml(ap.notes)}</div>` : ''}
                    <button type="button" onclick="toggleAPExpand('${ap.id}')"
                      class="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition ${
                        expanded
                          ? 'bg-[#003463] text-white border-[#003463]'
                          : 'bg-[#fff5ee] hover:bg-[#ffeadc] text-[#003463] border-[#ff8f48]/35'
                      }">
                      <i class="fa-solid fa-timeline"></i>
                      <span>${expanded ? 'ซ่อน Timeline' : `ดู Timeline (${loggedMonthsCount} เดือน • ${logs.length} บันทึก)`}</span>
                    </button>
                  </td>
                  <td class="py-3 px-3 text-[11px] text-slate-700 font-medium align-top">${escapeHtml(ap.owner || '-')}</td>
                  <td class="py-3 px-3 text-center align-top">
                    <span class="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px] whitespace-nowrap">${escapeHtml(ap.quarter)}</span>
                  </td>
                  <td class="py-3 px-3 text-center align-top">
                    <select onchange="quickUpdateAPStatus('${ap.id}', this.value)"
                      class="px-2 py-1 rounded-xl border text-[11px] font-bold cursor-pointer focus:outline-none ${getAPStatusBadgeClass(ap.status)}">
                      <option value="Not Started" ${ap.status === 'Not Started' ? 'selected' : ''}>ยังไม่เริ่ม</option>
                      <option value="In Progress" ${ap.status === 'In Progress' ? 'selected' : ''}>กำลังดำเนินการ</option>
                      <option value="At Risk" ${ap.status === 'At Risk' ? 'selected' : ''}>ล่าช้า/เสี่ยง</option>
                      <option value="Completed" ${ap.status === 'Completed' ? 'selected' : ''}>เสร็จสิ้น</option>
                    </select>
                  </td>
                  <td class="py-3 px-3 align-top">
                    <div class="flex items-center gap-2">
                      <input type="range" min="0" max="100" step="1" value="${getAPProgress(ap)}"
                        oninput="document.getElementById('ap-pct-${ap.id}').textContent = this.value + '%'"
                        onchange="quickUpdateAPProgress('${ap.id}', this.value)"
                        class="w-full ap-slider" />
                      <span id="ap-pct-${ap.id}" class="text-xs font-extrabold text-[#003463] tabular-nums w-10 text-right">${getAPProgress(ap)}%</span>
                    </div>
                  </td>
                  <td class="py-3 px-3 text-center align-top">
                    <div class="flex items-center justify-center gap-1">
                      <button type="button" onclick="openActionPlanModal('${ap.id}')" title="แก้ไขแผนงาน"
                        class="w-7 h-7 rounded-lg bg-white hover:bg-sky-50 text-sky-600 border border-slate-200 hover:border-sky-300 flex items-center justify-center transition">
                        <i class="fa-solid fa-pen text-[10px]"></i>
                      </button>
                      <button type="button" onclick="deleteActionPlan('${ap.id}')" title="ลบแผนงาน"
                        class="w-7 h-7 rounded-lg bg-white hover:bg-rose-50 text-rose-500 border border-slate-200 hover:border-rose-300 flex items-center justify-center transition">
                        <i class="fa-solid fa-trash text-[10px]"></i>
                      </button>
                    </div>
                  </td>
                </tr>
                ${expanded ? `<tr><td colspan="8" class="p-0">${buildExpandedTimelineHTML(ap)}</td></tr>` : ''}
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function buildRoadmapHTML(list) {
  if (list.length === 0) {
    return `<div class="surface-card rounded-3xl py-16 text-center text-slate-400 font-semibold text-sm">ไม่พบแผนงานตามเงื่อนไขที่กรอง</div>`;
  }
  return `
    <div class="surface-card rounded-3xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[960px]">
          <thead class="table-head-grad text-white text-xs">
            <tr>
              <th class="py-3.5 px-4 w-80">แผนงาน / แผนก</th>
              <th class="py-3.5 px-3 text-center">Q1 Foundation<br><span class="text-[10px] font-normal text-white/75">ม.ค. – มี.ค.</span></th>
              <th class="py-3.5 px-3 text-center">Q2 Implementation<br><span class="text-[10px] font-normal text-white/75">เม.ย. – มิ.ย.</span></th>
              <th class="py-3.5 px-3 text-center">Q3 Expansion<br><span class="text-[10px] font-normal text-white/75">ก.ค. – ก.ย.</span></th>
              <th class="py-3.5 px-3 text-center">Q4 Evaluation<br><span class="text-[10px] font-normal text-white/75">ต.ค. – ธ.ค.</span></th>
              <th class="py-3.5 px-3 text-center w-24">ความคืบหน้า</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs bg-white">
            ${list.map(ap => {
              const d = DEPARTMENTS[ap.dept] || DEPARTMENTS.DIV;
              const planned = getPlannedMonthsForQuarter(ap.quarter);
              return `
                <tr class="hover:bg-[#fff5ee]/60 transition cursor-pointer" onclick="jumpToAPTimeline('${ap.id}')">
                  <td class="py-3 px-4">
                    <div class="flex items-center gap-2">
                      <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border ${d.badgeClass} shrink-0">${ap.dept}</span>
                      <span class="font-bold text-slate-800 truncate">${escapeHtml(ap.title)}</span>
                      ${ap.flagship ? '<i class="fa-solid fa-star text-amber-400 text-[10px] shrink-0"></i>' : ''}
                    </div>
                  </td>
                  ${[0, 3, 6, 9].map(startM => {
                    const active = planned.has(startM);
                    const loggedHere = (ap.monthlyLogs || []).filter(l => Number(l.month) >= startM && Number(l.month) < startM + 3);
                    return `
                      <td class="py-2.5 px-2 text-center">
                        ${active ? `
                          <div class="h-8 rounded-xl flex items-center justify-center gap-1.5 text-[10px] font-bold text-white shadow-sm px-2"
                            style="background: linear-gradient(90deg, ${d.gradFrom}, ${d.gradTo}); opacity: ${ap.status === 'Not Started' ? 0.5 : 0.95};">
                            <span>${ap.status === 'Completed' ? 'เสร็จสิ้น' : loggedHere.length ? `${loggedHere.length} บันทึก` : 'ในแผน'}</span>
                          </div>
                        ` : '<div class="h-8 rounded-xl bg-slate-50 border border-dashed border-slate-200"></div>'}
                      </td>
                    `;
                  }).join('')}
                  <td class="py-3 px-3 text-center font-extrabold tabular-nums" style="color:${d.color}">${getAPProgress(ap)}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function quickUpdateAPStatus(id, status) {
  const ap = appData.actionPlans.find(a => a.id === id);
  if (!ap) return;
  const synced = normalizeAPStatusProgress(status, ap.progress, 'status');
  ap.status = synced.status;
  ap.progress = synced.progress;
  saveData('อัปเดตสถานะแผนงานแล้ว');
  logBackendActivity('UPDATE_AP', 'ActionPlan', ap.id, `${ap.title}: เปลี่ยนสถานะเป็น ${getAPStatusLabelTH(ap.status)} (${ap.progress}%)`);
  queueGSheetAPUpsert(ap, `เปลี่ยนสถานะเป็น ${getAPStatusLabelTH(ap.status)} (${ap.progress}%)`, true);
  renderActionPlans();
  showToast(`อัปเดตสถานะเป็น "${getAPStatusLabelTH(ap.status)}" (${ap.progress}%)`);
}

function quickUpdateAPProgress(id, progress) {
  const ap = appData.actionPlans.find(a => a.id === id);
  if (!ap) return;
  const synced = normalizeAPStatusProgress(ap.status, progress, 'progress');
  ap.progress = synced.progress;
  ap.status = synced.status;
  saveData('อัปเดตความคืบหน้าแล้ว');
  logBackendActivity('UPDATE_AP', 'ActionPlan', ap.id, `${ap.title}: ปรับความคืบหน้าเป็น ${ap.progress}% (${getAPStatusLabelTH(ap.status)})`, {
    debounceKey: `AP_PROG_${ap.id}`,
    delay: 600
  });
  queueGSheetAPUpsert(ap, `ปรับความคืบหน้าเป็น ${ap.progress}%`, false);
  renderActionPlans();
}

/* Monthly Timeline Log CRUD */
function submitAPMonthlyLog(e, apId) {
  e.preventDefault();
  const ap = appData.actionPlans.find(a => a.id === apId);
  if (!ap) return;
  if (!Array.isArray(ap.monthlyLogs)) ap.monthlyLogs = [];

  const month = Number(document.getElementById(`log-month-${apId}`).value) || 0;
  const date = document.getElementById(`log-date-${apId}`).value || defaultDateForMonth(month);
  const rawStatus = document.getElementById(`log-status-${apId}`).value;
  const rawProg = Math.max(0, Math.min(100, Math.round(Number(document.getElementById(`log-prog-${apId}`).value) || 0)));
  const synced = normalizeAPStatusProgress(rawStatus, rawProg, 'status');
  const status = synced.status;
  const progress = synced.progress;
  const author = document.getElementById(`log-author-${apId}`).value.trim() || userProfile.name;
  const noteEl = document.getElementById(`log-note-${apId}`);
  const note = noteEl.value.trim();
  if (!note) {
    showToast('กรุณากรอกรายละเอียดความคืบหน้า', 'warning');
    noteEl.focus();
    return;
  }

  const editId = apEditingLogId[apId];
  let savedId = editId;
  if (editId) {
    const idx = ap.monthlyLogs.findIndex(l => l.id === editId);
    if (idx !== -1) {
      ap.monthlyLogs[idx] = { ...ap.monthlyLogs[idx], month, date, status, progress, author, note };
    }
    apEditingLogId[apId] = null;
    showToast('แก้ไขบันทึกประจำเดือนเรียบร้อย');
  } else {
    savedId = `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    ap.monthlyLogs.push({
      id: savedId,
      month, date, status, progress, author, note, createdAt: Date.now()
    });
    showToast(`เพิ่มบันทึกเดือน ${MONTHS_TH[month]} เรียบร้อยแล้ว`);
  }

  // ซิงค์สถานะ/ความคืบหน้าหลักของแผนเฉพาะเมื่อบันทึกนี้เป็นรายการล่าสุดตามลำดับเวลา
  // เพื่อไม่ให้การเพิ่มบันทึกย้อนหลังทำให้ความคืบหน้าที่อัปเดตไว้แล้วถอยหลังกลับ
  const orderedAfter = getSortedLogsWithDelta(ap.monthlyLogs);
  const latestAfter = orderedAfter[orderedAfter.length - 1];
  if (latestAfter && latestAfter.id === savedId) {
    syncActionPlanFromLogs(ap);
  }
  clearTimelineDraft(apId);
  saveData('บันทึก Timeline แล้ว');
  logBackendActivity(editId ? 'UPDATE_LOG' : 'ADD_LOG', 'TimelineLog', ap.id, `${ap.title}: ${editId ? 'แก้ไข' : 'เพิ่ม'}บันทึกเดือน ${MONTHS_TH[month]} (${progress}%) — ${note}`);
  queueGSheetAPUpsert(ap, `${editId ? 'แก้ไข' : 'เพิ่ม'}บันทึก Timeline เดือน ${MONTHS_TH[month]} (${progress}%)`, true);
  renderActionPlans();
}

function editAPMonthlyLog(apId, logId) {
  clearTimelineDraft(apId);
  apEditingLogId[apId] = logId;
  renderActionPlans();
}
function cancelEditAPMonthlyLog(apId) {
  clearTimelineDraft(apId);
  apEditingLogId[apId] = null;
  renderActionPlans();
}
function deleteAPMonthlyLog(apId, logId) {
  const ap = appData.actionPlans.find(a => a.id === apId);
  if (!ap) return;
  openConfirm('ลบบันทึกประจำเดือน?', 'ต้องการลบประวัตินี้ออกจาก Timeline ใช่หรือไม่', 'ลบบันทึก', () => {
    const orderedBefore = getSortedLogsWithDelta(ap.monthlyLogs || []);
    const wasLatest = orderedBefore.length > 0 && orderedBefore[orderedBefore.length - 1].id === logId;
    ap.monthlyLogs = (ap.monthlyLogs || []).filter(l => l.id !== logId);
    if (apEditingLogId[apId] === logId) {
      apEditingLogId[apId] = null;
      clearTimelineDraft(apId);
    }
    if (wasLatest) {
      if (ap.monthlyLogs.length === 0) {
        ap.status = 'Not Started';
        ap.progress = 0;
        ap.notes = '';
      } else {
        syncActionPlanFromLogs(ap);
      }
    }
    saveData('ลบบันทึก Timeline แล้ว');
    logBackendActivity('DELETE_LOG', 'TimelineLog', ap.id, `${ap.title}: ลบบันทึก Timeline (${logId})`);
    queueGSheetAPUpsert(ap, 'ลบบันทึกออกจาก Timeline รายเดือน', true);
    renderActionPlans();
    showToast('ลบบันทึกออกจาก Timeline แล้ว');
  });
}

/* Action Plan Modal CRUD */
function toggleModalTimelineMonth() {
  const cb = document.getElementById('ap-log-timeline');
  const wrap = document.getElementById('ap-log-month-wrap');
  if (wrap) wrap.classList.toggle('hidden', !cb?.checked);
}

/* รายการ KPI ในฟอร์มแผนงาน: ของแผนกที่เลือกและระดับฝ่าย รวมตัวที่เลือกไว้แล้ว */
function renderAPKPIPicker(selected = getCheckedValues('ap-kpi')) {
  const dept = document.getElementById('ap-dept').value;
  const list = appData.kpis
    .filter(k => k.dept === dept || k.dept === 'DIV' || selected.includes(k.id))
    .sort((a, b) => (b.dept === dept) - (a.dept === dept));
  document.getElementById('ap-kpi-list').innerHTML = buildCheckList('ap-kpi', list.map(k => ({ value: k.id, label: k.name })), selected);
}

function openActionPlanModal(id = null) {
  const mSel = document.getElementById('ap-log-month');
  if (mSel && mSel.options.length === 0) {
    mSel.innerHTML = MONTHS_FULL_TH.map((m, i) => `<option value="${i}">${m} 2570</option>`).join('');
  }
  const initMonth = planMonthOf();
  if (mSel) mSel.value = String(initMonth);
  document.getElementById('ap-log-timeline').checked = false;
  document.getElementById('ap-log-month-wrap').classList.add('hidden');
  document.getElementById('ap-log-date').value = new Date().getFullYear() === PLAN_YEAR ? getLocalDateISO() : defaultDateForMonth(initMonth);

  if (id) {
    const ap = appData.actionPlans.find(a => a.id === id);
    if (!ap) return;
    document.getElementById('modal-ap-title').innerHTML = '<i class="fa-solid fa-pen-to-square"></i> แก้ไข Action Plan';
    document.getElementById('ap-id').value = ap.id;
    document.getElementById('ap-title').value = ap.title || '';
    document.getElementById('ap-kr').value = ap.kr || '';
    document.getElementById('ap-dept').value = ap.dept || 'DIV';
    document.getElementById('ap-strategy').value = ap.strategy || 'S1';
    document.getElementById('ap-priority').value = ap.priority || 'High';
    document.getElementById('ap-owner').value = ap.owner || '';
    const qSel = document.getElementById('ap-quarter');
    const qVal = String(ap.quarter || 'Q1-Q4').replace(/[–—]/g, '-');
    if (qSel && !Array.from(qSel.options).some(o => o.value === qVal)) {
      const opt = document.createElement('option');
      opt.value = qVal;
      opt.textContent = qVal.replace('-', '–');
      qSel.appendChild(opt);
    }
    if (qSel) qSel.value = qVal;
    document.getElementById('ap-status').value = ap.status || 'In Progress';
    document.getElementById('ap-progress').value = ap.progress ?? 0;
    document.getElementById('ap-progress-label').textContent = `${ap.progress ?? 0}%`;
    document.getElementById('ap-flagship').checked = Boolean(ap.flagship);
    document.getElementById('ap-is-it').checked = Boolean(ap.isIT);
    document.getElementById('ap-notes').value = ap.notes || '';
    renderAPKPIPicker(ap.kpiIds || []);
    renderAlignmentPicker('ap-align-list', 'ap-align', getAPOwnAlignCodes(ap), true);
  } else {
    document.getElementById('modal-ap-title').innerHTML = '<i class="fa-solid fa-plus-circle"></i> เพิ่ม Action Plan ใหม่';
    document.getElementById('ap-id').value = '';
    document.getElementById('ap-title').value = '';
    document.getElementById('ap-kr').value = '';
    const fd = document.getElementById('ap-filter-dept')?.value;
    document.getElementById('ap-dept').value = (fd && fd !== 'ALL') ? fd : 'PHA';
    document.getElementById('ap-strategy').value = 'S1';
    document.getElementById('ap-priority').value = 'High';
    document.getElementById('ap-owner').value = userProfile.name || '';
    document.getElementById('ap-quarter').value = 'Q1-Q4';
    document.getElementById('ap-status').value = 'Not Started';
    document.getElementById('ap-progress').value = 0;
    document.getElementById('ap-progress-label').textContent = '0%';
    document.getElementById('ap-flagship').checked = false;
    document.getElementById('ap-is-it').checked = false;
    document.getElementById('ap-notes').value = '';
    renderAPKPIPicker([]);
    renderAlignmentPicker('ap-align-list', 'ap-align', [], true);
  }
  openModal('modal-action-plan');
}

function saveActionPlanForm(e) {
  e.preventDefault();
  const id = document.getElementById('ap-id').value.trim();
  const titleEl = document.getElementById('ap-title');
  const apTitle = titleEl.value.trim();
  if (!apTitle) {
    showToast('กรุณากรอกชื่อโครงการ / Action Plan', 'warning');
    titleEl.focus();
    return;
  }
  const notes = document.getElementById('ap-notes').value.trim();
  const wantsTimeline = Boolean(document.getElementById('ap-log-timeline')?.checked);
  if (wantsTimeline && !notes) {
    showToast('กรุณากรอกหมายเหตุเพื่อบันทึกลง Timeline รายเดือน', 'warning');
    document.getElementById('ap-notes')?.focus();
    return;
  }
  const synced = normalizeAPStatusProgress(
    document.getElementById('ap-status').value,
    document.getElementById('ap-progress').value,
    'status'
  );
  const status = synced.status;
  const prog = synced.progress;

  const obj = {
    dept: document.getElementById('ap-dept').value,
    strategy: document.getElementById('ap-strategy').value,
    title: apTitle,
    kr: document.getElementById('ap-kr').value.trim() || '-',
    owner: document.getElementById('ap-owner').value.trim(),
    quarter: document.getElementById('ap-quarter').value,
    priority: document.getElementById('ap-priority').value,
    status,
    progress: prog,
    flagship: document.getElementById('ap-flagship').checked,
    isIT: document.getElementById('ap-is-it').checked,
    kpiIds: getCheckedValues('ap-kpi'),
    alignCodes: getCheckedValues('ap-align'),
    notes
  };

  let target;
  if (id) {
    const idx = appData.actionPlans.findIndex(a => a.id === id);
    if (idx !== -1) {
      appData.actionPlans[idx] = { ...appData.actionPlans[idx], ...obj };
      target = appData.actionPlans[idx];
    }
    showToast('แก้ไข Action Plan เรียบร้อยแล้ว');
  } else {
    target = { id: `AP-${Date.now()}`, ...obj, monthlyLogs: [] };
    appData.actionPlans.push(target);
    showToast('เพิ่ม Action Plan ใหม่เรียบร้อยแล้ว');
  }

  let addedTimelineMonth = null;
  if (target && wantsTimeline && notes) {
    const lm = Number(document.getElementById('ap-log-month').value) || 0;
    const ld = document.getElementById('ap-log-date').value || defaultDateForMonth(lm);
    if (!Array.isArray(target.monthlyLogs)) target.monthlyLogs = [];
    target.monthlyLogs.push({
      id: `LOG-${Date.now()}`, month: lm, date: ld, status, progress: prog,
      author: userProfile.name, note: notes, createdAt: Date.now()
    });
    addedTimelineMonth = lm;
  }

  saveData('บันทึก Action Plan แล้ว');
  if (target) {
    logBackendActivity(id ? 'UPDATE_AP' : 'ADD_AP', 'ActionPlan', target.id, `${id ? 'แก้ไข' : 'เพิ่ม'}แผนงาน: ${target.title} (${target.dept}, ${target.progress}%)`);
    if (addedTimelineMonth !== null) {
      logBackendActivity('ADD_LOG', 'TimelineLog', target.id, `${target.title}: เพิ่มบันทึกเดือน ${MONTHS_TH[addedTimelineMonth]} (${prog}%) — ${notes}`);
    }
    queueGSheetAPUpsert(target, `${id ? 'แก้ไขแผนงาน' : 'เพิ่มแผนงานใหม่'} (${target.progress}%)`, true);
  }
  updateNavCounts();
  closeModal('modal-action-plan');
  renderActionPlans();
}

function deleteActionPlan(id) {
  const ap = appData.actionPlans.find(a => a.id === id);
  if (!ap) return;
  openConfirm('ลบ Action Plan?', `คุณต้องการลบโครงการ "${ap.title}" และ Timeline ทั้งหมดใช่หรือไม่`, 'ลบแผนงาน', () => {
    appData.actionPlans = appData.actionPlans.filter(a => a.id !== id);
    expandedAPIds.delete(id);
    clearTimelineDraft(id);
    saveData('ลบ Action Plan แล้ว');
    logBackendActivity('DELETE_AP', 'ActionPlan', id, `ลบ Action Plan: ${ap.title} (${ap.dept})`);
    enqueueGSheetRequest('deleteAP', { apId: id, apTitle: ap.title, detail: `ลบ Action Plan แผนก ${ap.dept}` });
    queueGSheetDerivedUpserts();
    updateNavCounts();
    renderActionPlans();
    showToast('ลบ Action Plan เรียบร้อยแล้ว');
  });
}

/* =========================================================================
   8. EXPORT (EXCEL .XLSX / CSV / JSON) & BACKUP
========================================================================= */
function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 200);
}

function makeSheet(aoa, widths = []) {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  if (widths.length) ws['!cols'] = widths.map(wch => ({ wch }));
  return ws;
}

function buildKPISheetAOA(includeData = true) {
  const headers = [
    'รหัส KPI', 'แผนก', 'มุมมอง BSC', 'ชื่อตัวชี้วัด (KPI)', 'เป้าหมาย 2570', 'หน่วยวัด',
    'ทิศทางเป้าหมาย', 'วิธีคำนวณ', 'น้ำหนักคะแนน', 'ปีฐาน 2569',
    ...MONTHS_TH, 'ผล YTD', 'สถานะ', 'รายได้โครงการ', 'ผลประหยัดต้นทุน', 'ด้าน Alignment'
  ];
  const rows = appData.kpis.map(k => {
    const ev = evaluateKPI(k, 'YTD');
    const months = includeData
      ? getEffectiveMonthly(k).map(v => v ?? '')
      : Array(12).fill('');
    return [
      k.id, k.dept, k.bsc, k.name, k.target, k.unit || '',
      k.direction === 'zero' ? 'zero (=0)' : k.direction === 'lower' ? 'lower (≤)' : 'higher (≥)',
      k.agg || 'avg', Number(k.weight) || 0, k.baseline || '-',
      ...months,
      includeData && ev.actual !== null ? ev.actual : '',
      includeData ? ev.status : '',
      k.isRevenue ? 'Yes' : 'No',
      k.isCostSaving ? 'Yes' : 'No',
      getKPIAlignCodes(k).join(', ')
    ];
  });
  return [headers, ...rows];
}

function buildAPSheetAOA(includeProgress = true) {
  const headers = [
    'รหัสแผนงาน', 'แผนก', 'กลยุทธ์', 'ชื่อโครงการ / Action Plan', 'ผลลัพธ์ (Key Result)',
    'ผู้รับผิดชอบ', 'ช่วงเวลา', 'ความสำคัญ', 'สถานะ', 'ความคืบหน้า (%)',
    'Flagship', 'IT/Digital', 'หมายเหตุ / ความคืบหน้าล่าสุด', 'KPI ที่เกี่ยวข้อง', 'ด้าน Alignment'
  ];
  const rows = appData.actionPlans.map(a => [
    a.id, a.dept, a.strategy, a.title, a.kr || '', a.owner || '', a.quarter || 'Q1-Q4', a.priority || 'High',
    includeProgress ? a.status : 'Not Started',
    includeProgress ? Number(a.progress) || 0 : 0,
    a.flagship ? 'Yes' : 'No',
    a.isIT ? 'Yes' : 'No',
    includeProgress ? (a.notes || '') : '',
    getAPKPIs(a).map(k => k.id).join(', '),
    getAPAlignCodes(a).join(', ')
  ]);
  return [headers, ...rows];
}

function buildTimelineSheetAOA() {
  const headers = [
    'รหัสบันทึก', 'รหัสแผนงาน', 'แผนก', 'ชื่อโครงการ / Action Plan',
    'เดือน', 'วันที่บันทึก', 'สถานะ', 'ความคืบหน้า (%)', 'ผู้บันทึก', 'รายละเอียดความคืบหน้า'
  ];
  const rows = [];
  appData.actionPlans.forEach(a => {
    getSortedLogsWithDelta(a.monthlyLogs || []).forEach(l => {
      rows.push([
        l.id, a.id, a.dept, a.title,
        MONTHS_TH[Number(l.month) || 0] || 'ม.ค.',
        l.date || defaultDateForMonth(l.month),
        l.status || 'In Progress',
        Number(l.progress) || 0,
        l.author || '',
        l.note || ''
      ]);
    });
  });
  return [headers, ...rows];
}

function buildAlignmentSheetAOA(period = 'YTD') {
  const headers = [
    'ลำดับ', 'รหัส', 'มุมมอง BSC', 'Hospital KPI 2027', 'เป้าหมาย รพ.',
    'บทบาทและเป้าหมายฝ่ายสนับสนุนฯ', 'น้ำหนัก BSC', 'ประเภทพิเศษ', 'แผนกหลัก',
    'KPI อ้างอิง', 'ผลจริงล่าสุด', 'สถานะหลัก', 'จำนวน KPI เชื่อมโยง',
    'ผ่านเป้า (ตัว)', 'ยังไม่ผ่านเป้า (ตัว)', 'รายชื่อ KPI ที่ยังไม่ผ่านเป้า',
    'กลไกการผลักดัน', 'ข้อสังเกตเชิงบริหาร'
  ];
  const rows = HOSPITAL_ALIGNMENT.map(item => {
    const linked = appData.kpis.find(k => k.id === item.kpiId);
    const ev = linked ? evaluateKPI(linked, period) : { actual: null, status: 'none' };
    const bd = getAlignmentKPIBreakdown(item, period);
    const tags = [item.isStretch ? 'Stretch Target' : '', item.isProxy ? 'Proxy Indicator' : ''].filter(Boolean).join(', ') || 'Direct';
    const valStr = ev.actual !== null && linked ? `${ev.actual} ${linked.unit || ''}`.trim() : '';
    const notPassNames = bd.notPassed.map(e => `${e.kpi.id} ${e.kpi.name}`).join('; ');
    return [
      item.no, item.code, item.perspective, item.hospKpi, item.hospTarget,
      item.divRole, item.weightText, tags, item.depts.join(', '),
      item.kpiId, valStr, ev.status, bd.all.length,
      bd.passed.length, bd.notPassed.length, notPassNames,
      item.mechanism, item.execNote || ''
    ];
  });
  return [headers, ...rows];
}

function ensureXLSX() {
  if (typeof XLSX === 'undefined') {
    showToast('ไม่พบไลบรารี Excel (SheetJS) กรุณาตรวจสอบอินเทอร์เน็ต', 'error');
    return false;
  }
  return true;
}

function exportAlignmentToXLSX() {
  if (!ensureXLSX()) return;
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildAlignmentSheetAOA(period), [8, 8, 16, 30, 16, 44, 16, 16, 22, 11, 16, 10, 14, 12, 15, 50, 56, 48]), 'Hospital_Alignment_11');
  XLSX.writeFile(wb, `MedSupport_Hospital_KPI_Alignment_2570_${getLocalDateISO()}.xlsx`);
  showToast('ส่งออกตาราง Hospital KPI Alignment 11 ด้าน (.xlsx) เรียบร้อย');
}

function exportKPIsToXLSX() {
  if (!ensureXLSX()) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildKPISheetAOA(true), [12, 8, 18, 42, 14, 10, 12, 10, 10, 18, ...Array(12).fill(10), 12, 10, 13, 14, 18]), 'KPI_2570');
  XLSX.writeFile(wb, `MedSupport_KPI_2570_${getLocalDateISO()}.xlsx`);
  showToast('ส่งออกตาราง KPI (.xlsx) เรียบร้อยแล้ว');
}

function exportActionPlansToXLSX() {
  if (!ensureXLSX()) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeSheet(buildAPSheetAOA(true), [11, 8, 8, 38, 36, 22, 11, 11, 14, 14, 10, 10, 42, 22, 20]), 'ActionPlan_2570');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildTimelineSheetAOA(), [16, 11, 8, 34, 8, 12, 13, 13, 22, 48]), 'Timeline_Logs');
  XLSX.writeFile(wb, `MedSupport_ActionPlan_2570_${getLocalDateISO()}.xlsx`);
  showToast('ส่งออก Action Plan & Timeline (.xlsx) เรียบร้อยแล้ว');
}

function exportFullWorkbookXLSX() {
  if (!ensureXLSX()) return;
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  const wb = XLSX.utils.book_new();
  const guide = [
    ['คู่มือไฟล์ Excel สมุดงานรวม — Medical Support Dashboard 2027'],
    ['1. KPI_2570', 'ตัวชี้วัด เป้าหมาย และผลงานรายเดือน ม.ค.–ธ.ค. ของทุกแผนก'],
    ['2. ActionPlan_2570', 'แผนงานตามกลยุทธ์ S1–S6, ช่วงเวลา Q1–Q4, สถานะ Not Started / In Progress / At Risk / Completed'],
    ['3. Timeline_Logs', 'บันทึกความคืบหน้ารายเดือนย้อนหลังของแต่ละแผนงาน'],
    ['4. Hospital_Alignment_11', 'ตารางสรุปเชื่อมโยงเป้าหมายโรงพยาบาล 11 ด้าน (สำหรับนำเสนอผู้บริหาร)'],
    ['5. Activity_Log', `ประวัติการแก้ไขในเบราว์เซอร์นี้ (ล่าสุดไม่เกิน ${ACTIVITY_LOG_MAX} รายการ)`],
    ['6. รหัสแผนก', 'DIV, PHA, LAB, XRY, PHT, NUT']
  ];
  XLSX.utils.book_append_sheet(wb, makeSheet(buildKPISheetAOA(true), [12, 8, 18, 42, 14, 10, 12, 10, 10, 18, ...Array(12).fill(10), 12, 10, 13, 14, 18]), 'KPI_2570');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildAPSheetAOA(true), [11, 8, 8, 38, 36, 22, 11, 11, 14, 14, 10, 10, 42, 22, 20]), 'ActionPlan_2570');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildTimelineSheetAOA(), [16, 11, 8, 34, 8, 12, 13, 13, 22, 48]), 'Timeline_Logs');
  XLSX.utils.book_append_sheet(wb, makeSheet(buildAlignmentSheetAOA(period), [8, 8, 16, 30, 16, 44, 16, 16, 22, 11, 16, 10, 14, 12, 15, 50, 56, 48]), 'Hospital_Alignment_11');
  const logs = getActivityLogs().map(l => [new Date(l.at).toLocaleString('th-TH'), l.author, l.action, l.entityType, l.entityId, l.detail]);
  XLSX.utils.book_append_sheet(wb, makeSheet([['วันเวลา', 'ผู้บันทึก', 'การดำเนินการ', 'หมวดข้อมูล', 'รหัส/รายการ', 'รายละเอียด'], ...logs], [22, 24, 20, 14, 18, 70]), 'Activity_Log');
  XLSX.utils.book_append_sheet(wb, makeSheet(guide, [24, 90]), 'คำแนะนำ');
  XLSX.writeFile(wb, `MedSupport_2027_FullData_${getLocalDateISO()}.xlsx`);
  showToast('ส่งออกสมุดงาน Excel ครบ 6 ชีตเรียบร้อยแล้ว');
}

function exportKPIsToCSV() {
  const aoa = buildKPISheetAOA(true);
  const csv = '\uFEFF' + aoa.map(row => row.map(formatCsvCell).join(',')).join('\r\n');
  downloadBlob(csv, 'MedSupport_KPI_2570.csv', 'text/csv;charset=utf-8;');
  showToast('ส่งออกตาราง KPI เป็น CSV เรียบร้อย');
}

function exportActionPlansToCSV() {
  const aoa = buildAPSheetAOA(true);
  const csv = '\uFEFF' + aoa.map(row => row.map(formatCsvCell).join(',')).join('\r\n');
  downloadBlob(csv, 'MedSupport_ActionPlan_2570.csv', 'text/csv;charset=utf-8;');
  showToast('ส่งออก Action Plan เป็น CSV เรียบร้อย');
}

function exportAllJSON() {
  const payload = JSON.stringify({ exportedAt: new Date().toISOString(), ...appData }, null, 2);
  downloadBlob(payload, `MedSupport_Backup_2027_${getLocalDateISO()}.json`, 'application/json');
  showToast('สำรองข้อมูลทั้งหมดเป็นไฟล์ JSON เรียบร้อย');
}

function importAllJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!Array.isArray(parsed.kpis) || !Array.isArray(parsed.actionPlans)) throw new Error('Invalid format');
      const next = normalizeData(parsed);
      openConfirm(
        'กู้คืนข้อมูลจากไฟล์นี้?',
        `ข้อมูลปัจจุบัน (KPI ${appData.kpis.length}, แผนงาน ${appData.actionPlans.length}) จะถูกแทนที่ด้วยข้อมูลในไฟล์ (KPI ${next.kpis.length}, แผนงาน ${next.actionPlans.length}) เรียกคืนไม่ได้ ควรกดสำรองข้อมูลไว้ก่อน`,
        'แทนที่ข้อมูล',
        () => {
          appData = { kpis: next.kpis, actionPlans: next.actionPlans };
          saveData('กู้คืน JSON แล้ว');
          logBackendActivity('IMPORT_JSON', 'System', 'backup-json', `นำเข้าข้อมูลจากไฟล์ JSON (KPI ${appData.kpis.length}, Action Plan ${appData.actionPlans.length})`);
          pushAllToGSheet(false, 'กู้คืนข้อมูลจากไฟล์ JSON');
          updateNavCounts();
          switchMainTab(currentMainTab);
          showToast('กู้คืนข้อมูลจากไฟล์ JSON เรียบร้อยแล้ว');
        }
      );
    } catch (_) {
      showToast('ไฟล์ JSON ไม่ถูกต้อง กรุณาตรวจสอบไฟล์สำรอง', 'error');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function openResetModal() {
  openConfirm(
    'ล้างข้อมูลทั้งหมด?',
    'KPI และ Action Plan ทั้งหมดจะถูกลบจนว่างเปล่า รวมถึงใน Google Sheet ที่เชื่อมต่ออยู่ (ควรสำรองไฟล์ .json ไว้ก่อน)',
    'ล้างข้อมูล',
    () => {
      appData = getDefaultData();
      expandedAPIds.clear();
      saveData('ล้างข้อมูลแล้ว');
      logBackendActivity('RESET_ALL', 'System', 'all', 'ล้างข้อมูล KPI และ Action Plan ทั้งหมด');
      pushAllToGSheet(false, 'ล้างข้อมูลทั้งหมด');
      updateNavCounts();
      switchMainTab(currentMainTab);
      showToast('ล้างข้อมูลทั้งหมดเรียบร้อย');
    }
  );
}

/* =========================================================================
   9. GOOGLE SHEETS TWO-WAY INTEGRATION ("KPI ฝ่ายสนับสนุนทางการแพทย์")
========================================================================= */
function isValidGSheetUrl(url) {
  const s = String(url || '').trim();
  return /^https:\/\/script\.google(usercontent)?\.com\//i.test(s);
}

function addGSheetLog(action, message, ok = true) {
  const t = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  gsheetLogs.unshift({ time: t, action, message, ok });
  if (gsheetLogs.length > 25) gsheetLogs.length = 25;
  renderGSheetLogs();
}

function clearGSheetLogs() {
  gsheetLogs = [];
  renderGSheetLogs();
}

function renderGSheetLogs() {
  const listEl = document.getElementById('gs-sync-log-list');
  if (!listEl) return;
  if (gsheetLogs.length === 0) {
    listEl.innerHTML = `<div class="py-5 text-center text-slate-400">ยังไม่มีประวัติการซิงค์ในรอบการใช้งานนี้</div>`;
    return;
  }
  listEl.innerHTML = gsheetLogs.map(l => `
    <div class="py-2 flex items-start justify-between gap-2">
      <div class="flex items-start gap-2 min-w-0">
        <i class="fa-solid ${l.ok ? 'fa-circle-check text-emerald-500' : 'fa-circle-exclamation text-rose-500'} mt-0.5 shrink-0"></i>
        <div class="min-w-0">
          <span class="font-bold text-slate-800">${escapeHtml(l.action)}:</span>
          <span class="text-slate-600">${escapeHtml(l.message)}</span>
        </div>
      </div>
      <span class="text-[10px] text-slate-400 tabular-nums shrink-0">${escapeHtml(l.time)}</span>
    </div>
  `).join('');
}

/* จำการตั้งค่าไว้ในเบราว์เซอร์นี้ enabled = เชื่อมต่อให้อัตโนมัติเมื่อเปิดหน้า */
function saveGSheetConfig(enabled) {
  try { localStorage.setItem(GSHEET_CONFIG_KEY, JSON.stringify({ ...gsheetConfig, enabled })); } catch (_) {}
}
function loadGSheetConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(GSHEET_CONFIG_KEY));
    if (!c || !isValidGSheetUrl(c.webAppUrl)) return true;
    gsheetConfig = {
      sheetName: String(c.sheetName || DEFAULT_GSHEET_CONFIG.sheetName), webAppUrl: c.webAppUrl,
      autoSync: Boolean(c.autoSync), pollSeconds: Number(c.pollSeconds) || 0
    };
    gsheetState.sheetName = gsheetConfig.sheetName;
    return c.enabled !== false;
  } catch (_) { return true; }
}

/* ข้อมูลในเครื่องที่ยังไม่ขึ้น Sheet ต้องไม่ถูกทับด้วยการดึงอัตโนมัติ */
let gsheetInSync = false; // รอบนี้เคยตรงกับ Sheet ทั้งชุดแล้ว (ดึงหรือส่งทั้งหมดสำเร็จ)
function hasGSheetUnsynced() {
  try { return Boolean(localStorage.getItem(GSHEET_DIRTY_KEY)); } catch (_) { return true; }
}
function markGSheetInSync() {
  gsheetInSync = true;
  try { localStorage.removeItem(GSHEET_DIRTY_KEY); } catch (_) {}
}

/* รับข้อมูลจาก Sheet โดยคงฟิลด์ที่ Sheet ไม่มี (โค้ด Code.gs รุ่นเก่า) และค่าระดับฝ่ายที่กรอกเองไว้ */
function applyGSheetData(res) {
  const src = normalizeData({ kpis: res.kpis || [], actionPlans: res.actionPlans || [] });
  const keep = (next, old, fields) => {
    if (old) fields.forEach(f => { if (next[f] === undefined && old[f] !== undefined) next[f] = old[f]; });
    return next;
  };
  const oldKPIs = new Map(appData.kpis.map(k => [k.id, k]));
  const oldAPs = new Map(appData.actionPlans.map(a => [a.id, a]));
  if (Array.isArray(res.actionPlans)) appData.actionPlans = src.actionPlans.map(a => keep(a, oldAPs.get(a.id), ['kpiIds', 'alignCodes', 'progressByMonth']));
  if (Array.isArray(res.kpis)) {
    appData.kpis = src.kpis.map(k => keep(k, oldKPIs.get(k.id), ['alignCodes', 'confirmedMonths']));
    // ช่องที่คำนวณอัตโนมัติใน Sheet เป็นผลคำนวณ ไม่ใช่ค่าที่กรอกเอง จึงไม่นำมาทับค่าที่กรอกไว้
    appData.kpis.filter(getDerivedInfo).forEach(k => {
      const old = oldKPIs.get(k.id);
      const derived = getDerivedMonthly(k);
      k.monthly = k.monthly.map((v, m) => derived[m] === null ? v : (old?.monthly?.[m] ?? null));
    });
  }
}

function updateGSheetNamePreview(val) {
  const name = String(val || '').trim() || 'KPI ฝ่ายสนับสนุนทางการแพทย์';
  gsheetConfig.sheetName = name;
  if (!gsheetState.connected) gsheetState.sheetName = name;
  const headerEcho = document.getElementById('gsheet-header-name-text');
  if (headerEcho) headerEcho.textContent = name;
  document.querySelectorAll('.gs-sheet-name-echo').forEach(el => { el.textContent = name; });
  const ta = document.getElementById('gs-code-textarea');
  if (ta) ta.value = getAppsScriptCode(name);
  updateGSheetUI();
}

function updateGSheetUI() {
  const stCard = document.getElementById('gs-status-card');
  const stIcon = document.getElementById('gs-status-icon');
  const stTitle = document.getElementById('gs-status-title');
  const stDesc = document.getElementById('gs-status-desc');
  const openLink = document.getElementById('gs-open-sheet-link');
  const discBtn = document.getElementById('gs-btn-disconnect');
  const pushBtn = document.getElementById('gs-btn-push-all');
  const pullBtn = document.getElementById('gs-btn-pull');
  const shareBox = document.getElementById('gs-share-box');
  const shareTa = document.getElementById('gs-share-snippet');

  const name = gsheetState.sheetName || gsheetConfig.sheetName || 'KPI ฝ่ายสนับสนุนทางการแพทย์';
  const syncTime = gsheetState.lastSyncAt
    ? new Date(gsheetState.lastSyncAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '';

  if (stCard && stIcon && stTitle && stDesc) {
    if (gsheetState.status === 'error') {
      stCard.className = 'rounded-2xl p-4 border bg-rose-50 border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
      stIcon.className = 'w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 text-base';
      stIcon.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
      stTitle.textContent = 'เชื่อมต่อหรือซิงค์ Google Sheet ไม่สำเร็จ';
      stDesc.textContent = gsheetState.lastError || 'กรุณาตรวจสอบ Web App URL และสิทธิ์ Deploy (Anyone)';
    } else if (gsheetState.connected) {
      stCard.className = 'rounded-2xl p-4 border bg-emerald-50/90 border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
      stIcon.className = 'w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 text-base shadow-sm';
      stIcon.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
      stTitle.textContent = `เชื่อมต่อกับ "${name}" สำเร็จแล้ว`;
      stDesc.textContent = `ซิงค์อัตโนมัติ: ${gsheetConfig.autoSync ? 'เปิดใช้งาน' : 'ปิด'}${syncTime ? ` • ซิงค์ล่าสุดเมื่อ ${syncTime}` : ''}${gsheetQueue.length ? ` • รอส่ง ${gsheetQueue.length} รายการ` : ''}`;
    } else {
      stCard.className = 'rounded-2xl p-4 border bg-slate-50 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
      stIcon.className = 'w-10 h-10 rounded-xl bg-slate-200 text-slate-500 flex items-center justify-center shrink-0 text-base';
      stIcon.innerHTML = '<i class="fa-solid fa-link-slash"></i>';
      stTitle.textContent = 'ยังไม่ได้เชื่อมต่อ Google Sheet';
      stDesc.innerHTML = 'หากยังไม่มี Web App URL ให้เปิดแท็บ <strong>"2. สร้างไฟล์ &amp; โค้ด Code.gs"</strong> เพื่อสร้างไฟล์ <strong>"' + escapeHtml(name) + '"</strong> อัตโนมัติ';
    }
  }

  if (openLink) {
    const safeUrl = /^https:\/\/docs\.google\.com\/spreadsheets\//i.test(gsheetState.sheetUrl || '') ? gsheetState.sheetUrl : '';
    if (safeUrl) {
      openLink.href = safeUrl;
      openLink.classList.remove('hidden');
      openLink.classList.add('inline-flex');
    } else {
      openLink.classList.add('hidden');
      openLink.classList.remove('inline-flex');
    }
  }
  if (discBtn) discBtn.classList.toggle('hidden', !gsheetState.connected);
  if (pushBtn) pushBtn.disabled = !gsheetState.connected;
  if (pullBtn) pullBtn.disabled = !gsheetState.connected;

  if (shareBox && shareTa) {
    if (gsheetState.connected && gsheetConfig.webAppUrl) {
      shareBox.classList.remove('hidden');
      shareTa.value = `const DEFAULT_GSHEET_CONFIG = { sheetName: '${name.replace(/'/g, "\\'")}', webAppUrl: '${gsheetConfig.webAppUrl.replace(/'/g, "\\'")}', autoSync: true, pollSeconds: ${Number(gsheetConfig.pollSeconds) || 0} };`;
    } else {
      shareBox.classList.add('hidden');
    }
  }
}

function openGSheetModal(initialTab = 'connect') {
  document.getElementById('gs-sheet-name-input').value = gsheetConfig.sheetName || 'KPI ฝ่ายสนับสนุนทางการแพทย์';
  document.getElementById('gs-webapp-url-input').value = gsheetConfig.webAppUrl || '';
  document.getElementById('gs-autosync-checkbox').checked = Boolean(gsheetConfig.autoSync);
  document.getElementById('gs-poll-select').value = String(gsheetConfig.pollSeconds || 0);
  const ta = document.getElementById('gs-code-textarea');
  if (ta) ta.value = getAppsScriptCode(gsheetConfig.sheetName || 'KPI ฝ่ายสนับสนุนทางการแพทย์');
  updateGSheetNamePreview(gsheetConfig.sheetName || 'KPI ฝ่ายสนับสนุนทางการแพทย์');
  renderGSheetLogs();
  switchGSheetTab(initialTab);
  openModal('modal-gsheet-sync');
}

function switchGSheetTab(tab) {
  ['connect', 'script', 'help'].forEach(t => {
    const p = document.getElementById(`gs-panel-${t}`);
    const b = document.getElementById(`gs-tab-${t}`);
    if (p) p.classList.toggle('hidden', t !== tab);
    if (b) {
      b.className = t === tab
        ? 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#003463] text-white shadow-sm transition'
        : 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-600 border border-slate-200 hover:bg-[#fff5ee] hover:text-[#003463] transition';
    }
  });
}

function updateGSheetPrefs() {
  gsheetConfig.autoSync = Boolean(document.getElementById('gs-autosync-checkbox')?.checked);
  gsheetConfig.pollSeconds = Number(document.getElementById('gs-poll-select')?.value) || 0;
  if (gsheetConfig.webAppUrl) saveGSheetConfig(gsheetState.connected);
  restartGSheetPolling();
  updateGSheetUI();
}

function restartGSheetPolling() {
  if (gsheetPollTimer) { clearInterval(gsheetPollTimer); gsheetPollTimer = null; }
  const sec = Number(gsheetConfig.pollSeconds) || 0;
  if (gsheetState.connected && sec > 0) {
    gsheetPollTimer = setInterval(() => {
      // Skip auto-pull while user is typing in an input/textarea or viewing a modal
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      const anyModalOpen = ['modal-kpi', 'modal-action-plan', 'modal-confirm', 'modal-user-profile'].some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('hidden');
      });
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || anyModalOpen || gsheetProcessing || hasGSheetUnsynced()) return;
      pullFromGSheet(true);
    }, sec * 1000);
  }
}

async function gsheetFetchGET(action) {
  const sep = gsheetConfig.webAppUrl.includes('?') ? '&' : '?';
  const url = `${gsheetConfig.webAppUrl}${sep}action=${encodeURIComponent(action)}&sheetName=${encodeURIComponent(gsheetConfig.sheetName)}&t=${Date.now()}`;
  const res = await fetch(url, { method: 'GET', redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json || !json.ok) throw new Error(json?.error || 'Apps Script ตอบกลับไม่ถูกต้อง');
  return json;
}

async function gsheetFetchPOST(payload) {
  // ส่งเป็น text/plain เพื่อหลีกเลี่ยง CORS preflight (OPTIONS) ที่ Google Apps Script ไม่รองรับ
  const res = await fetch(gsheetConfig.webAppUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      ...payload,
      sheetName: gsheetConfig.sheetName,
      author: userProfile.name || 'ผู้ใช้งาน'
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json || !json.ok) throw new Error(json?.error || 'บันทึกข้อมูลไม่สำเร็จ');
  return json;
}

async function connectGSheetFromForm() {
  const nameInput = document.getElementById('gs-sheet-name-input')?.value.trim() || 'KPI ฝ่ายสนับสนุนทางการแพทย์';
  const urlInput = document.getElementById('gs-webapp-url-input')?.value.trim() || '';
  if (!isValidGSheetUrl(urlInput)) {
    showToast('กรุณาวาง Web App URL ที่ขึ้นต้นด้วย https://script.google.com/.../exec', 'warning');
    return;
  }
  gsheetConfig.sheetName = nameInput;
  gsheetConfig.webAppUrl = urlInput;
  gsheetConfig.autoSync = Boolean(document.getElementById('gs-autosync-checkbox')?.checked);
  gsheetConfig.pollSeconds = Number(document.getElementById('gs-poll-select')?.value) || 0;

  const btn = document.getElementById('gs-btn-connect');
  if (btn) btn.disabled = true;
  gsheetState.status = 'syncing';
  gsheetState.lastError = '';
  updateGSheetUI();

  try {
    const res = await gsheetFetchGET('ping');
    gsheetState.connected = true;
    gsheetState.status = 'connected';
    gsheetState.sheetId = res.sheetId || '';
    gsheetState.sheetUrl = res.sheetUrl || '';
    gsheetState.sheetName = res.sheetName || nameInput;
    saveGSheetConfig(true);
    gsheetInSync = false;
    markGSheetUnsynced(); // ข้อมูลในเครื่องกับใน Sheet ยังไม่ได้เทียบกัน ห้ามดึงทับจนกว่าผู้ใช้จะเลือก
    gsheetState.lastSyncAt = Date.now();
    addGSheetLog('เชื่อมต่อ', `เชื่อมต่อไฟล์ "${gsheetState.sheetName}" สำเร็จ (KPI ${res.counts?.kpis || 0}, แผนงาน ${res.counts?.actionPlans || 0})`, true);
    restartGSheetPolling();
    updateGSheetUI();

    // หากชีตเพิ่งสร้างใหม่และยังว่างเปล่า ถามให้กดส่งข้อมูลชุดปัจจุบันขึ้นทันที
    const isEmpty = (res.counts?.kpis || 0) === 0 && (res.counts?.actionPlans || 0) === 0;
    if (isEmpty) {
      showToast('เชื่อมต่อสำเร็จ! กำลังส่งข้อมูลชุดเริ่มต้นขึ้น Google Sheet...');
      await pushAllToGSheet(false, 'ส่งข้อมูลตั้งต้นขึ้นไฟล์ใหม่');
    } else {
      showToast(`เชื่อมต่อ "${gsheetState.sheetName}" แล้ว กรุณาเลือก "บันทึกข้อมูลทั้งหมดขึ้น Sheet" หรือ "ดึงข้อมูลจาก Sheet"`);
    }
  } catch (err) {
    gsheetState.connected = false;
    gsheetState.status = 'error';
    gsheetState.lastError = `${err.message} (ตรวจสอบว่า Deploy เป็น "Anyone" และใช้ลิงก์ /exec)`;
    addGSheetLog('เชื่อมต่อไม่สำเร็จ', gsheetState.lastError, false);
    showToast('เชื่อมต่อ Google Sheet ไม่สำเร็จ กรุณาตรวจสอบ URL และสิทธิ์ Deploy', 'error');
    updateGSheetUI();
  } finally {
    if (btn) btn.disabled = false;
  }
}

function disconnectGSheet() {
  openConfirm(
    'ตัดการเชื่อมต่อ Google Sheet?',
    'ข้อมูลในหน้าจอปัจจุบันและในไฟล์ Google Sheet จะไม่ถูกลบ แต่การแก้ไขหลังจากนี้จะไม่ถูกซิงค์ขึ้น Sheet จนกว่าจะเชื่อมต่อใหม่',
    'ตัดการเชื่อมต่อ',
    () => {
      gsheetState.connected = false;
      gsheetState.status = 'disconnected';
      gsheetState.sheetUrl = '';
      gsheetState.lastError = '';
      gsheetQueue = [];
      saveGSheetConfig(false);
      if (gsheetPollTimer) { clearInterval(gsheetPollTimer); gsheetPollTimer = null; }
      addGSheetLog('ตัดการเชื่อมต่อ', 'หยุดการซิงค์กับ Google Sheet แล้ว', true);
      updateGSheetUI();
      showToast('ตัดการเชื่อมต่อ Google Sheet เรียบร้อย');
    }
  );
}

function buildKPIPayload(kpi) {
  const ev = evaluateKPI(kpi, 'YTD');
  const statusText = STATUS_LABELS[ev.status] || STATUS_LABELS.none;
  return {
    ...kpi,
    monthly: getEffectiveMonthly(kpi).map(v => isFilled(v) ? Number(v) : ''),
    alignCodes: getKPIAlignCodes(kpi),
    ytd: ev.actual !== null ? ev.actual : '',
    statusText
  };
}

function buildAlignmentExportRows() {
  const period = document.getElementById('dash-period-select')?.value || 'YTD';
  return buildAlignmentSheetAOA(period).slice(1);
}

function enqueueGSheetRequest(action, payload = {}, quiet = false) {
  if (!gsheetState.connected || !gsheetConfig.autoSync) return;
  gsheetQueue.push({ action, payload, quiet });
  processGSheetQueue();
}

/* KPI ระดับฝ่ายเปลี่ยนตามข้อมูลแผนก/แผนงาน ส่งเฉพาะตัวที่ค่าเปลี่ยนจริง */
let gsheetDerivedSent = {};
function queueGSheetDerivedUpserts() {
  if (!gsheetState.connected || !gsheetConfig.autoSync) return;
  clearTimeout(gsheetDebounceTimers.DERIVED);
  gsheetDebounceTimers.DERIVED = setTimeout(() => {
    delete gsheetDebounceTimers.DERIVED;
    appData.kpis.filter(getDerivedInfo).forEach(k => {
      const payload = buildKPIPayload(k);
      const sig = JSON.stringify([payload.monthly, payload.ytd]);
      if (gsheetDerivedSent[k.id] === sig) return;
      gsheetDerivedSent[k.id] = sig;
      enqueueGSheetRequest('upsertKPI', { kpi: payload, detail: 'คำนวณอัตโนมัติจากข้อมูลแผนก' }, true);
    });
    finishGSheetSync();
  }, 900);
}
function finishGSheetSync() {
  if (gsheetInSync && !gsheetProcessing && gsheetQueue.length === 0 && Object.keys(gsheetDebounceTimers).length === 0) markGSheetInSync();
}

function queueGSheetKPIUpsert(kpi, detail = '', immediate = false) {
  if (!gsheetState.connected || !gsheetConfig.autoSync || !kpi) return;
  queueGSheetDerivedUpserts();
  const key = `KPI_${kpi.id}`;
  if (gsheetDebounceTimers[key]) { clearTimeout(gsheetDebounceTimers[key]); delete gsheetDebounceTimers[key]; }
  const send = () => {
    delete gsheetDebounceTimers[key];
    const latest = appData.kpis.find(k => k.id === kpi.id) || kpi;
    enqueueGSheetRequest('upsertKPI', { kpi: buildKPIPayload(latest), detail }, true);
  };
  if (immediate) send();
  else gsheetDebounceTimers[key] = setTimeout(send, 700);
}

function queueGSheetAPUpsert(ap, detail = '', immediate = false) {
  if (!gsheetState.connected || !gsheetConfig.autoSync || !ap) return;
  queueGSheetDerivedUpserts();
  const key = `AP_${ap.id}`;
  if (gsheetDebounceTimers[key]) { clearTimeout(gsheetDebounceTimers[key]); delete gsheetDebounceTimers[key]; }
  const send = () => {
    delete gsheetDebounceTimers[key];
    const latest = appData.actionPlans.find(a => a.id === ap.id) || ap;
    enqueueGSheetRequest('upsertAP', { ap: latest, detail }, true);
  };
  if (immediate) send();
  else gsheetDebounceTimers[key] = setTimeout(send, 600);
}

async function processGSheetQueue() {
  if (gsheetProcessing || gsheetQueue.length === 0) return;
  gsheetProcessing = true;
  gsheetState.status = 'syncing';
  updateGSheetUI();

  while (gsheetQueue.length > 0) {
    const job = gsheetQueue.shift();
    try {
      const res = await gsheetFetchPOST({ action: job.action, ...job.payload });
      gsheetState.lastSyncAt = Date.now();
      if (res.sheetUrl) gsheetState.sheetUrl = res.sheetUrl;
      if (res.sheetName) gsheetState.sheetName = res.sheetName;
      gsheetState.lastError = '';
      const msg = job.payload.detail || `ดำเนินการ ${job.action} สำเร็จ`;
      addGSheetLog('ซิงค์อัตโนมัติ', msg, true);
    } catch (err) {
      gsheetInSync = false; // มีรายการที่ส่งไม่สำเร็จ ต้องส่งทั้งหมดใหม่ก่อนจึงจะดึงอัตโนมัติได้
      gsheetState.status = 'error';
      gsheetState.lastError = err.message;
      addGSheetLog('ซิงค์ผิดพลาด', `${job.action}: ${err.message}`, false);
      if (!job.quiet) showToast(`ซิงค์ Google Sheet ไม่สำเร็จ: ${err.message}`, 'error');
    }
  }

  gsheetProcessing = false;
  finishGSheetSync();
  if (gsheetState.status !== 'error') gsheetState.status = gsheetState.connected ? 'connected' : 'disconnected';
  updateGSheetUI();
}

async function pushAllToGSheet(showFeedback = true, reason = 'บันทึกข้อมูลทั้งหมดขึ้น Google Sheet') {
  if (!gsheetState.connected) {
    if (showFeedback) {
      showToast('กรุณาเชื่อมต่อ Google Sheet ก่อนบันทึก', 'warning');
      openGSheetModal('connect');
    }
    return;
  }
  gsheetState.status = 'syncing';
  updateGSheetUI();
  const snapshot = JSON.stringify(appData);
  try {
    const res = await gsheetFetchPOST({
      action: 'syncAll',
      kpis: appData.kpis.map(buildKPIPayload),
      actionPlans: appData.actionPlans,
      alignmentRows: buildAlignmentExportRows(),
      detail: `${reason} (KPI ${appData.kpis.length}, แผนงาน ${appData.actionPlans.length})`
    });
    gsheetState.lastSyncAt = Date.now();
    gsheetState.status = 'connected';
    gsheetState.lastError = '';
    gsheetInSync = true;
    if (snapshot === JSON.stringify(appData)) markGSheetInSync();
    if (res.sheetUrl) gsheetState.sheetUrl = res.sheetUrl;
    if (res.sheetName) gsheetState.sheetName = res.sheetName;
    addGSheetLog('บันทึกทั้งหมด', `อัปเดต "${gsheetState.sheetName}" เรียบร้อย (KPI ${appData.kpis.length} • แผนงาน ${appData.actionPlans.length})`, true);
    if (showFeedback) showToast(`บันทึกข้อมูลทั้งหมดขึ้น "${gsheetState.sheetName}" เรียบร้อยแล้ว`);
  } catch (err) {
    gsheetState.status = 'error';
    gsheetState.lastError = err.message;
    addGSheetLog('บันทึกไม่สำเร็จ', err.message, false);
    if (showFeedback) showToast(`บันทึกขึ้น Google Sheet ไม่สำเร็จ: ${err.message}`, 'error');
  } finally {
    updateGSheetUI();
  }
}

function confirmPullFromGSheet() {
  if (!gsheetState.connected) {
    showToast('กรุณาเชื่อมต่อ Google Sheet ก่อนดึงข้อมูล', 'warning');
    openGSheetModal('connect');
    return;
  }
  openConfirm(
    'ดึงข้อมูลล่าสุดจาก Google Sheet?',
    `ระบบจะโหลดข้อมูลจากไฟล์ "${gsheetState.sheetName}" มาแสดงแทนข้อมูลปัจจุบันในหน้าจอ`,
    'ดึงข้อมูลลงแอป',
    () => pullFromGSheet(false),
    'fa-cloud-arrow-down',
    'teal'
  );
}

async function pullFromGSheet(silent = false) {
  if (!gsheetState.connected) return;
  if (!silent) { gsheetState.status = 'syncing'; updateGSheetUI(); }
  try {
    const res = await gsheetFetchGET('getAll');
    if (silent && hasGSheetUnsynced()) return; // ผู้ใช้แก้ข้อมูลระหว่างรอ
    applyGSheetData(res);
    if (res.sheetUrl) gsheetState.sheetUrl = res.sheetUrl;
    if (res.sheetName) gsheetState.sheetName = res.sheetName;
    gsheetState.lastSyncAt = Date.now();
    gsheetState.status = 'connected';
    gsheetState.lastError = '';
    saveData('ดึงจาก Google Sheet แล้ว', { skipAPSnapshot: true, markDirty: false });
    markGSheetInSync();
    updateNavCounts();
    renderCurrentTab();
    addGSheetLog('ดึงข้อมูล', `โหลดจาก "${gsheetState.sheetName}" แล้ว (KPI ${appData.kpis.length} • แผนงาน ${appData.actionPlans.length})`, true);
    if (!silent) showToast(`ดึงข้อมูลล่าสุดจาก "${gsheetState.sheetName}" สำเร็จ`);
  } catch (err) {
    gsheetState.status = 'error';
    gsheetState.lastError = err.message;
    addGSheetLog('ดึงไม่สำเร็จ', err.message, false);
    if (!silent) showToast(`ดึงข้อมูลจาก Google Sheet ไม่สำเร็จ: ${err.message}`, 'error');
  } finally {
    updateGSheetUI();
  }
}

function copyGSheetConfigSnippet() {
  const ta = document.getElementById('gs-share-snippet');
  if (!ta) return;
  ta.select();
  try { document.execCommand('copy'); showToast('คัดลอกค่าตั้งค่าเชื่อมต่อเรียบร้อยแล้ว'); }
  catch (_) { showToast('กรุณากด Ctrl+C เพื่อคัดลอกข้อความ', 'warning'); }
}

function copyAppsScriptCode() {
  const ta = document.getElementById('gs-code-textarea');
  if (!ta) return;
  ta.select();
  try { document.execCommand('copy'); showToast('คัดลอกโค้ด Code.gs เรียบร้อยแล้ว นำไปวางใน Google Apps Script ได้เลย'); }
  catch (_) { showToast('กรุณากด Ctrl+C เพื่อคัดลอกโค้ด', 'warning'); }
}

function downloadAppsScriptCode() {
  const code = getAppsScriptCode(gsheetConfig.sheetName || 'KPI ฝ่ายสนับสนุนทางการแพทย์');
  downloadBlob(code, 'Code.gs', 'text/plain;charset=utf-8');
  showToast('ดาวน์โหลดไฟล์ Code.gs เรียบร้อยแล้ว');
}

/* สร้างซอร์สโค้ด Google Apps Script (Code.gs) ที่สร้างไฟล์ "KPI ฝ่ายสนับสนุนทางการแพทย์" ให้อัตโนมัติ */
function getAppsScriptCode(sheetName) {
  const safeName = String(sheetName || 'KPI ฝ่ายสนับสนุนทางการแพทย์').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const lines = [
    '/**',
    ' * Google Apps Script — Medical Support Strategic Dashboard 2027',
    ' * เชื่อมต่อและสร้างไฟล์ Google Sheet ชื่อ "' + safeName + '" อัตโนมัติ',
    ' * Deploy: New deployment > Web app > Execute as: Me > Who has access: Anyone',
    ' */',
    "var DEFAULT_SHEET_NAME = '" + safeName + "';",
    "var PROP_SHEET_ID = 'MED_SUPPORT_SHEET_ID_2027';",
    "var MONTHS_TH = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];",
    '',
    "var KPI_HEADERS = ['รหัส KPI','แผนก','มุมมอง BSC','ชื่อตัวชี้วัด (KPI)','เป้าหมาย 2570','หน่วยวัด','ทิศทางเป้าหมาย','วิธีคำนวณ','น้ำหนักคะแนน','ปีฐาน 2569','ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.','ผล YTD','สถานะ','รายได้โครงการ','ผลประหยัดต้นทุน','ด้าน Alignment','ค่าที่ยืนยันแล้ว'];",
    "var AP_HEADERS = ['รหัสแผนงาน','แผนก','กลยุทธ์','ชื่อโครงการ / Action Plan','ผลลัพธ์ (Key Result)','ผู้รับผิดชอบ','ช่วงเวลา','ความสำคัญ','สถานะ','ความคืบหน้า (%)','Flagship','IT/Digital','หมายเหตุ / ความคืบหน้าล่าสุด','KPI ที่เกี่ยวข้อง','ด้าน Alignment','ความคืบหน้ารายเดือน'];",
    "var TL_HEADERS = ['รหัสบันทึก','รหัสแผนงาน','แผนก','ชื่อโครงการ / Action Plan','เดือน','วันที่บันทึก','สถานะ','ความคืบหน้า (%)','ผู้บันทึก','รายละเอียดความคืบหน้า','เวลาสร้าง'];",
    "var ALIGN_HEADERS = ['ลำดับ','รหัส','มุมมอง BSC','Hospital KPI 2027','เป้าหมาย รพ.','บทบาทและเป้าหมายฝ่ายสนับสนุนฯ','น้ำหนัก BSC','ประเภทพิเศษ','แผนกหลัก','KPI อ้างอิง','ผลจริงล่าสุด','สถานะหลัก','จำนวน KPI เชื่อมโยง','ผ่านเป้า (ตัว)','ยังไม่ผ่านเป้า (ตัว)','รายชื่อ KPI ที่ยังไม่ผ่านเป้า','กลไกการผลักดัน','ข้อสังเกตเชิงบริหาร'];",
    "var LOG_HEADERS = ['วันเวลา (ไทย)','ผู้บันทึก','การดำเนินการ','หมวดข้อมูล','รหัส/รายการ','รายละเอียด'];",
    '',
    '/** เรียกใช้ฟังก์ชันนี้ 1 ครั้งเพื่อสร้าง Google Sheet และหัวตารางครบทั้ง 5 ชีตทันที */',
    'function setupSheet() {',
    '  var ss = getOrCreateSpreadsheet_(DEFAULT_SHEET_NAME);',
    '  ensureAllTabs_(ss);',
    "  Logger.log('พร้อมใช้งาน! ชื่อไฟล์: ' + ss.getName());",
    "  Logger.log('ลิงก์ไฟล์: ' + ss.getUrl());",
    '  return ss.getUrl();',
    '}',
    '',
    'function getOrCreateSpreadsheet_(requestedName) {',
    '  var props = PropertiesService.getScriptProperties();',
    '  var savedId = props.getProperty(PROP_SHEET_ID);',
    '  if (savedId) {',
    '    try { return SpreadsheetApp.openById(savedId); } catch (e) {}',
    '  }',
    '  try {',
    '    var active = SpreadsheetApp.getActiveSpreadsheet();',
    '    if (active) {',
    '      props.setProperty(PROP_SHEET_ID, active.getId());',
    '      return active;',
    '    }',
    '  } catch (e) {}',
    '  var targetName = (requestedName && String(requestedName).trim()) ? String(requestedName).trim() : DEFAULT_SHEET_NAME;',
    '  var created = SpreadsheetApp.create(targetName);',
    '  props.setProperty(PROP_SHEET_ID, created.getId());',
    '  return created;',
    '}',
    '',
    'function ensureTab_(ss, tabName, headers, bgColor) {',
    '  var sh = ss.getSheetByName(tabName);',
    '  if (!sh) {',
    '    sh = ss.insertSheet(tabName);',
    '  }',
    '  if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());',
    '  if (sh.getLastRow() === 0) {',
    '    sh.getRange(1, 1, 1, headers.length).setValues([headers]);',
    "    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setFontColor('#FFFFFF').setBackground(bgColor || '#0f766e').setVerticalAlignment('middle');",
    '    sh.setRowHeight(1, 30);',
    '    sh.setFrozenRows(1);',
    "  } else if (String(sh.getRange(1, headers.length).getValue()) !== headers[headers.length - 1]) {",
    '    sh.getRange(1, 1, 1, headers.length).setValues([headers]);',
    '  }',
    '  return sh;',
    '}',
    '',
    'function ensureAllTabs_(ss) {',
    "  ensureTab_(ss, 'KPI_2570', KPI_HEADERS, '#0f766e');",
    "  ensureTab_(ss, 'ActionPlan_2570', AP_HEADERS, '#0284c7');",
    "  ensureTab_(ss, 'Timeline_Logs', TL_HEADERS, '#7c3aed');",
    "  ensureTab_(ss, 'Hospital_Alignment_11', ALIGN_HEADERS, '#0891b2');",
    "  ensureTab_(ss, 'Activity_Log', LOG_HEADERS, '#059669');",
    "  var def = ss.getSheetByName('Sheet1') || ss.getSheetByName('แผ่น1');",
    '  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) {',
    '    try { ss.deleteSheet(def); } catch (e) {}',
    '  }',
    '}',
    '',
    'function safeCell_(val) {',
    "  if (val === null || val === undefined) return '';",
    "  if (typeof val === 'number' || typeof val === 'boolean') return val;",
    '  var s = String(val);',
    "  if (/^[=+@]/.test(s) || (/^-/.test(s) && isNaN(Number(s)))) return \"'\" + s;",
    '  return s;',
    '}',
    '',
    'function jsonOut_(obj) {',
    '  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);',
    '}',
    '',
    'function appendActivity_(ss, author, action, category, ref, detail) {',
    "  var sh = ensureTab_(ss, 'Activity_Log', LOG_HEADERS, '#059669');",
    "  var ts = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');",
    "  sh.appendRow([ts, safeCell_(author || 'ผู้ใช้งาน'), safeCell_(action), safeCell_(category), safeCell_(ref), safeCell_(detail)]);",
    '}',
    '',
    'function monthToIdx_(raw) {',
    '  var s = String(raw || "").trim();',
    '  var i = MONTHS_TH.indexOf(s);',
    '  if (i >= 0) return i;',
    '  var n = parseInt(s, 10);',
    '  return (!isNaN(n) && n >= 1 && n <= 12) ? (n - 1) : 0;',
    '}',
    '',
    'function dirToCode_(raw) {',
    "  var s = String(raw || '').toLowerCase();",
    "  if (s.indexOf('zero') >= 0 || s.indexOf('=0') >= 0 || s.indexOf('= 0') >= 0) return 'zero';",
    "  if (s.indexOf('lower') >= 0 || s.indexOf('≤') >= 0 || s.indexOf('<') >= 0) return 'lower';",
    "  return 'higher';",
    '}',
    '',
    'function codeToDirLabel_(code) {',
    "  if (code === 'zero') return 'zero (=0)';",
    "  if (code === 'lower') return 'lower (≤)';",
    "  return 'higher (≥)';",
    '}',
    '',
    'function yesNo_(b) { return b ? "Yes" : "No"; }',
    'function parseYesNo_(v) { var s = String(v || "").toLowerCase().trim(); return s === "yes" || s === "true" || s === "1" || s === "ใช่"; }',
    '',
    '/** รายการรหัส: ว่าง = ไม่เคยกำหนด, none = กำหนดว่าไม่มี */',
    "function listToCell_(a) { return Array.isArray(a) ? safeCell_(a.join(', ') || 'none') : ''; }",
    'function cellToList_(v) {',
    "  var s = String(v || '').trim();",
    '  if (!s) return undefined;',
    "  return s === 'none' ? [] : s.split(',').map(function(x) { return x.trim(); }).filter(String);",
    '}',
    '/** ค่าต่อเดือน เช่น "m0=5; m3=7" (m0 = ม.ค.) */',
    'function mapToCell_(o) {',
    "  return Object.keys(o || {}).map(function(k) { return 'm' + k + '=' + o[k]; }).join('; ');",
    '}',
    'function cellToMap_(v) {',
    "  var s = String(v || '').trim();",
    '  if (!s) return undefined;',
    '  var out = {};',
    "  s.split(';').forEach(function(p) { var x = p.trim().match(/^m(\\d+)=(.+)$/); if (x) out[x[1]] = Number(x[2]); });",
    '  return out;',
    '}',
    '',
    'function kpiToRow_(k) {',
    '  var m = Array.isArray(k.monthly) ? k.monthly : [];',
    '  var months = [];',
    '  for (var i = 0; i < 12; i++) {',
    '    var v = m[i];',
    "    months.push((v === null || v === undefined || v === '') ? '' : Number(v));",
    '  }',
    '  return [',
    "    safeCell_(k.id), safeCell_(k.dept || 'DIV'), safeCell_(k.bsc || 'Financial'), safeCell_(k.name),",
    "    Number(k.target) || 0, safeCell_(k.unit || ''), codeToDirLabel_(k.direction), safeCell_(k.agg || 'avg'),",
    "    Number(k.weight) || 0, safeCell_(k.baseline || '-'),",
    '    months[0], months[1], months[2], months[3], months[4], months[5], months[6], months[7], months[8], months[9], months[10], months[11],',
    "    (k.ytd === null || k.ytd === undefined || k.ytd === '') ? '' : k.ytd,",
    "    safeCell_(k.statusText || ''), yesNo_(k.isRevenue), yesNo_(k.isCostSaving), listToCell_(k.alignCodes), mapToCell_(k.confirmedMonths)",
    '  ];',
    '}',
    '',
    'function apToRow_(a) {',
    '  return [',
    "    safeCell_(a.id), safeCell_(a.dept || 'DIV'), safeCell_(a.strategy || 'S1'), safeCell_(a.title),",
    "    safeCell_(a.kr || '-'), safeCell_(a.owner || ''), safeCell_(a.quarter || 'Q1-Q4'), safeCell_(a.priority || 'High'),",
    "    safeCell_(a.status || 'Not Started'), Number(a.progress) || 0, yesNo_(a.flagship), yesNo_(a.isIT), safeCell_(a.notes || ''),",
    "    listToCell_(a.kpiIds), listToCell_(a.alignCodes), mapToCell_(a.progressByMonth)",
    '  ];',
    '}',
    '',
    'function formatDateCell_(v) {',
    "  if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Asia/Bangkok', 'yyyy-MM-dd');",
    "  return String(v || '');",
    '}',
    '',
    'function readAllData_(ss) {',
    '  ensureAllTabs_(ss);',
    "  var kSh = ss.getSheetByName('KPI_2570');",
    '  var kpis = [];',
    '  if (kSh.getLastRow() > 1) {',
    '    var kVals = kSh.getRange(2, 1, kSh.getLastRow() - 1, KPI_HEADERS.length).getValues();',
    '    for (var i = 0; i < kVals.length; i++) {',
    '      var r = kVals[i];',
    "      if (!String(r[0] || '').trim() && !String(r[3] || '').trim()) continue;",
    '      var monthly = [];',
    '      for (var m = 0; m < 12; m++) {',
    '        var mv = r[10 + m];',
    "        monthly.push((mv === '' || mv === null || mv === undefined || isNaN(Number(mv))) ? null : Number(mv));",
    '      }',
    '      kpis.push({',
    "        id: String(r[0] || ('KPI-' + i)), dept: String(r[1] || 'DIV'), bsc: String(r[2] || 'Financial'), name: String(r[3] || ''),",
    "        target: Number(r[4]) || 0, unit: String(r[5] || ''), direction: dirToCode_(r[6]), agg: String(r[7] || 'avg'),",
    "        weight: Number(r[8]) || 0, baseline: String(r[9] || '-'), monthly: monthly,",
    '        isRevenue: parseYesNo_(r[24]), isCostSaving: parseYesNo_(r[25]),',
    '        alignCodes: cellToList_(r[26]), confirmedMonths: cellToMap_(r[27])',
    '      });',
    '    }',
    '  }',
    "  var tlSh = ss.getSheetByName('Timeline_Logs');",
    '  var logsByAp = {};',
    '  var totalLogs = 0;',
    '  if (tlSh.getLastRow() > 1) {',
    '    var tVals = tlSh.getRange(2, 1, tlSh.getLastRow() - 1, TL_HEADERS.length).getValues();',
    '    for (var t = 0; t < tVals.length; t++) {',
    '      var tr = tVals[t];',
    '      var apId = String(tr[1] || "").trim();',
    '      if (!apId) continue;',
    '      if (!logsByAp[apId]) logsByAp[apId] = [];',
    '      logsByAp[apId].push({',
    "        id: String(tr[0] || ('LOG-' + t)), month: monthToIdx_(tr[4]), date: formatDateCell_(tr[5]),",
    "        status: String(tr[6] || 'In Progress'), progress: Number(tr[7]) || 0,",
    "        author: String(tr[8] || ''), note: String(tr[9] || ''),",
    '        createdAt: Number(tr[10]) || undefined',
    '      });',
    '      totalLogs++;',
    '    }',
    '  }',
    "  var aSh = ss.getSheetByName('ActionPlan_2570');",
    '  var aps = [];',
    '  if (aSh.getLastRow() > 1) {',
    '    var aVals = aSh.getRange(2, 1, aSh.getLastRow() - 1, AP_HEADERS.length).getValues();',
    '    for (var j = 0; j < aVals.length; j++) {',
    '      var ar = aVals[j];',
    "      if (!String(ar[0] || '').trim() && !String(ar[3] || '').trim()) continue;",
    "      var id = String(ar[0] || ('AP-' + j));",
    '      aps.push({',
    "        id: id, dept: String(ar[1] || 'DIV'), strategy: String(ar[2] || 'S1'), title: String(ar[3] || ''),",
    "        kr: String(ar[4] || '-'), owner: String(ar[5] || ''), quarter: String(ar[6] || 'Q1-Q4'), priority: String(ar[7] || 'High'),",
    "        status: String(ar[8] || 'Not Started'), progress: Number(ar[9]) || 0,",
    "        flagship: parseYesNo_(ar[10]), isIT: parseYesNo_(ar[11]), notes: String(ar[12] || ''),",
    '        kpiIds: cellToList_(ar[13]), alignCodes: cellToList_(ar[14]), progressByMonth: cellToMap_(ar[15]),',
    '        monthlyLogs: logsByAp[id] || []',
    '      });',
    '    }',
    '  }',
    '  return { kpis: kpis, actionPlans: aps, totalLogs: totalLogs };',
    '}',
    '',
    'function replaceTabRows_(ss, tabName, headers, bgColor, rows) {',
    '  var sh = ensureTab_(ss, tabName, headers, bgColor);',
    '  if (sh.getLastRow() > 1) {',
    '    sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).clearContent();',
    '  }',
    '  if (rows && rows.length > 0) {',
    '    sh.getRange(2, 1, rows.length, headers.length).setValues(rows);',
    '  }',
    '}',
    '',
    'function doGet(e) {',
    '  try {',
    "    var p = (e && e.parameter) ? e.parameter : {};",
    "    var action = p.action || 'ping';",
    '    var ss = getOrCreateSpreadsheet_(p.sheetName || DEFAULT_SHEET_NAME);',
    '    ensureAllTabs_(ss);',
    '    var data = readAllData_(ss);',
    "    if (action === 'getAll') {",
    '      return jsonOut_({ ok: true, sheetId: ss.getId(), sheetName: ss.getName(), sheetUrl: ss.getUrl(), kpis: data.kpis, actionPlans: data.actionPlans });',
    '    }',
    '    return jsonOut_({',
    '      ok: true, sheetId: ss.getId(), sheetName: ss.getName(), sheetUrl: ss.getUrl(),',
    '      counts: { kpis: data.kpis.length, actionPlans: data.actionPlans.length, timelineLogs: data.totalLogs }',
    '    });',
    '  } catch (err) {',
    '    return jsonOut_({ ok: false, error: err.message || String(err) });',
    '  }',
    '}',
    '',
    'function doPost(e) {',
    '  var lock = LockService.getScriptLock();',
    '  try {',
    '    lock.waitLock(15000);',
    "    var body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');",
    '    var action = body.action;',
    "    var author = body.author || 'ผู้ใช้งาน';",
    '    var ss = getOrCreateSpreadsheet_(body.sheetName || DEFAULT_SHEET_NAME);',
    '    ensureAllTabs_(ss);',
    '',
    "    if (action === 'syncAll') {",
    '      var kRows = (body.kpis || []).map(kpiToRow_);',
    '      var aRows = (body.actionPlans || []).map(apToRow_);',
    '      var tRows = [];',
    '      (body.actionPlans || []).forEach(function(a) {',
    '        (a.monthlyLogs || []).forEach(function(l) {',
    '          var mName = MONTHS_TH[Number(l.month) || 0] || "ม.ค.";',
    "          tRows.push([safeCell_(l.id), safeCell_(a.id), safeCell_(a.dept), safeCell_(a.title), mName, safeCell_(l.date || ''), safeCell_(l.status || 'In Progress'), Number(l.progress) || 0, safeCell_(l.author || ''), safeCell_(l.note || ''), Number(l.createdAt) || '']);",
    '        });',
    '      });',
    "      replaceTabRows_(ss, 'KPI_2570', KPI_HEADERS, '#0f766e', kRows);",
    "      replaceTabRows_(ss, 'ActionPlan_2570', AP_HEADERS, '#0284c7', aRows);",
    "      replaceTabRows_(ss, 'Timeline_Logs', TL_HEADERS, '#7c3aed', tRows);",
    '      if (Array.isArray(body.alignmentRows)) {',
    '        var alRows = body.alignmentRows.map(function(row) { return row.map(safeCell_); });',
    "        replaceTabRows_(ss, 'Hospital_Alignment_11', ALIGN_HEADERS, '#0891b2', alRows);",
    '      }',
    "      appendActivity_(ss, author, 'SYNC_ALL', 'ทั้งหมด', ss.getName(), body.detail || ('KPI ' + kRows.length + ', AP ' + aRows.length));",
    '    }',
    "    else if (action === 'upsertKPI' && body.kpi) {",
    "      var kSh = ss.getSheetByName('KPI_2570');",
    '      var rowData = kpiToRow_(body.kpi);',
    '      var found = -1;',
    '      if (kSh.getLastRow() > 1) {',
    '        var ids = kSh.getRange(2, 1, kSh.getLastRow() - 1, 1).getValues();',
    '        for (var i = 0; i < ids.length; i++) { if (String(ids[i][0]) === String(body.kpi.id)) { found = i + 2; break; } }',
    '      }',
    '      if (found > 0) kSh.getRange(found, 1, 1, KPI_HEADERS.length).setValues([rowData]);',
    '      else kSh.appendRow(rowData);',
    "      appendActivity_(ss, author, found > 0 ? 'UPDATE_KPI' : 'ADD_KPI', 'KPI', body.kpi.id + ' ' + body.kpi.name, body.detail || '');",
    '    }',
    "    else if (action === 'deleteKPI' && body.kpiId) {",
    "      var dkSh = ss.getSheetByName('KPI_2570');",
    '      if (dkSh.getLastRow() > 1) {',
    '        var dids = dkSh.getRange(2, 1, dkSh.getLastRow() - 1, 1).getValues();',
    '        for (var d = dids.length - 1; d >= 0; d--) { if (String(dids[d][0]) === String(body.kpiId)) dkSh.deleteRow(d + 2); }',
    '      }',
    "      appendActivity_(ss, author, 'DELETE_KPI', 'KPI', body.kpiId + ' ' + (body.kpiName || ''), body.detail || '');",
    '    }',
    "    else if (action === 'clearKPIMonthly') {",
    "      var ckSh = ss.getSheetByName('KPI_2570');",
    '      var scope = body.dept || "ALL";',
    '      if (ckSh.getLastRow() > 1) {',
    '        var rows = ckSh.getRange(2, 1, ckSh.getLastRow() - 1, KPI_HEADERS.length).getValues();',
    '        for (var c = 0; c < rows.length; c++) {',
    '          if (scope === "ALL" || String(rows[c][1]) === String(scope)) {',
    '            for (var cm = 10; cm < 22; cm++) rows[c][cm] = "";',
    '            rows[c][22] = ""; rows[c][23] = "รอข้อมูล"; rows[c][27] = "";',
    '          }',
    '        }',
    '        ckSh.getRange(2, 1, rows.length, KPI_HEADERS.length).setValues(rows);',
    '      }',
    "      appendActivity_(ss, author, 'CLEAR_MONTHLY', 'KPI', scope, body.detail || '');",
    '    }',
    "    else if (action === 'upsertAP' && body.ap) {",
    "      var apSh = ss.getSheetByName('ActionPlan_2570');",
    '      var apRow = apToRow_(body.ap);',
    '      var af = -1;',
    '      if (apSh.getLastRow() > 1) {',
    '        var aids = apSh.getRange(2, 1, apSh.getLastRow() - 1, 1).getValues();',
    '        for (var ai = 0; ai < aids.length; ai++) { if (String(aids[ai][0]) === String(body.ap.id)) { af = ai + 2; break; } }',
    '      }',
    '      if (af > 0) apSh.getRange(af, 1, 1, AP_HEADERS.length).setValues([apRow]);',
    '      else apSh.appendRow(apRow);',
    "      var tlSh = ss.getSheetByName('Timeline_Logs');",
    '      var kept = [];',
    '      if (tlSh.getLastRow() > 1) {',
    '        var allTl = tlSh.getRange(2, 1, tlSh.getLastRow() - 1, TL_HEADERS.length).getValues();',
    '        for (var ti = 0; ti < allTl.length; ti++) { if (String(allTl[ti][1]) !== String(body.ap.id)) kept.push(allTl[ti]); }',
    '      }',
    '      (body.ap.monthlyLogs || []).forEach(function(l) {',
    '        var mName = MONTHS_TH[Number(l.month) || 0] || "ม.ค.";',
    "        kept.push([safeCell_(l.id), safeCell_(body.ap.id), safeCell_(body.ap.dept), safeCell_(body.ap.title), mName, safeCell_(l.date || ''), safeCell_(l.status || 'In Progress'), Number(l.progress) || 0, safeCell_(l.author || ''), safeCell_(l.note || ''), Number(l.createdAt) || '']);",
    '      });',
    "      replaceTabRows_(ss, 'Timeline_Logs', TL_HEADERS, '#7c3aed', kept);",
    "      appendActivity_(ss, author, af > 0 ? 'UPDATE_AP' : 'ADD_AP', 'ActionPlan', body.ap.id + ' ' + body.ap.title, body.detail || '');",
    '    }',
    "    else if (action === 'deleteAP' && body.apId) {",
    "      var daSh = ss.getSheetByName('ActionPlan_2570');",
    '      if (daSh.getLastRow() > 1) {',
    '        var daids = daSh.getRange(2, 1, daSh.getLastRow() - 1, 1).getValues();',
    '        for (var k = daids.length - 1; k >= 0; k--) { if (String(daids[k][0]) === String(body.apId)) daSh.deleteRow(k + 2); }',
    '      }',
    "      var dtSh = ss.getSheetByName('Timeline_Logs');",
    '      var dtKept = [];',
    '      if (dtSh.getLastRow() > 1) {',
    '        var dtAll = dtSh.getRange(2, 1, dtSh.getLastRow() - 1, TL_HEADERS.length).getValues();',
    '        for (var dk = 0; dk < dtAll.length; dk++) { if (String(dtAll[dk][1]) !== String(body.apId)) dtKept.push(dtAll[dk]); }',
    '      }',
    "      replaceTabRows_(ss, 'Timeline_Logs', TL_HEADERS, '#7c3aed', dtKept);",
    "      appendActivity_(ss, author, 'DELETE_AP', 'ActionPlan', body.apId + ' ' + (body.apTitle || ''), body.detail || '');",
    '    }',
    '',
    '    return jsonOut_({ ok: true, sheetId: ss.getId(), sheetName: ss.getName(), sheetUrl: ss.getUrl() });',
    '  } catch (err) {',
    '    return jsonOut_({ ok: false, error: err.message || String(err) });',
    '  } finally {',
    '    try { lock.releaseLock(); } catch (e) {}',
    '  }',
    '}'
  ];
  return lines.join('\n');
}

async function initGSheetIntegration() {
  let autoConnect = loadGSheetConfig();
  try {
    const params = new URLSearchParams(window.location.search);
    const paramUrl = params.get('sheetUrl')?.trim();
    if (paramUrl && isValidGSheetUrl(paramUrl)) {
      autoConnect = true;
      if (paramUrl !== gsheetConfig.webAppUrl) {
        // เปลี่ยนไปใช้ Sheet อื่น: เก็บข้อมูลในเครื่องไว้ก่อน ให้ผู้ใช้เลือกเองว่าจะส่งหรือดึง
        gsheetConfig.webAppUrl = paramUrl;
        saveGSheetConfig(true);
        if (appData.actionPlans.length || appData.kpis.some(k => (k.monthly || []).some(isFilled))) markGSheetUnsynced();
      }
    }
  } catch (_) {}
  updateGSheetUI();

  if (autoConnect && gsheetConfig.webAppUrl && isValidGSheetUrl(gsheetConfig.webAppUrl)) {
    gsheetState.status = 'syncing';
    updateGSheetUI();
    try {
      const res = await gsheetFetchGET('ping');
      gsheetState.connected = true;
      gsheetState.status = 'connected';
      gsheetState.sheetId = res.sheetId || '';
      gsheetState.sheetUrl = res.sheetUrl || '';
      gsheetState.sheetName = res.sheetName || gsheetConfig.sheetName;
      gsheetState.lastSyncAt = Date.now();
      if ((res.counts?.kpis || 0) > 0 || (res.counts?.actionPlans || 0) > 0) {
        const full = hasGSheetUnsynced() ? null : await gsheetFetchGET('getAll');
        if (full && !hasGSheetUnsynced()) {
          applyGSheetData(full);
          saveData('ดึงจาก Google Sheet แล้ว', { skipAPSnapshot: true, markDirty: false });
          markGSheetInSync();
          addGSheetLog('เชื่อมต่ออัตโนมัติ', `โหลดข้อมูลจาก "${gsheetState.sheetName}" เรียบร้อย`, true);
        } else {
          addGSheetLog('เชื่อมต่ออัตโนมัติ', 'ไม่ได้ดึงข้อมูล เพราะในเครื่องนี้มีการแก้ไขที่ยังไม่ขึ้น Sheet', true);
          showToast('มีการแก้ไขในเครื่องที่ยังไม่ขึ้น Google Sheet เปิดเมนูเครื่องมือ (⚙) → เชื่อมต่อ Google Sheet เพื่อเลือกส่งขึ้นหรือดึงลง', 'warning');
        }
      }
      updateNavCounts();
      renderCurrentTab();
      restartGSheetPolling();
    } catch (err) {
      gsheetState.status = 'error';
      gsheetState.lastError = err.message;
      addGSheetLog('เชื่อมต่ออัตโนมัติไม่สำเร็จ', err.message, false);
    }
    updateGSheetUI();
  }
}

/* =========================================================================
   10. INITIALIZATION ON WINDOW LOAD
========================================================================= */
window.addEventListener('load', () => {
  try {
    updateProfileChip();
    updateNavCounts();
    applyProfileDept();
    if (!applyRoute()) renderDashboard();
    routeReady = true;
    history.replaceState(null, '', currentRoute());
    if (legacyMergedCells) showToast(`รวมตัวเลข ${legacyMergedCells} ช่องจากหน้าลงข้อมูลแยกเข้ามาแล้ว`);
    initGSheetIntegration();
  } catch (err) {
    console.error('Initialization error:', err);
    showToast('เกิดข้อผิดพลาดระหว่างโหลดหน้าเว็บ กรุณารีเฟรชอีกครั้ง', 'error');
  }
});
