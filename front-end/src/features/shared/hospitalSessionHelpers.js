export const ACCOUNTS_STORAGE_KEY = "medaxis_patient_accounts_v4";
export const SESSION_STORAGE_KEY = "medaxis_active_session_v1";
export const QUEUE_STORAGE_KEY = "medaxis_hospital_queue_v4";
export const TRIAGE_LOG_STORAGE_KEY = "medaxis_triage_log_v2";
export const CONSULTATIONS_STORAGE_KEY = "medaxis_doctor_consultations_v1";
export const DOCTOR_DELAYS_STORAGE_KEY = "medaxis_doctor_delays_v1";
export const CUSTOM_SLOTS_STORAGE_KEY = "medaxis_custom_doctor_slots_v1";
export const PHARMACY_STOCK_STORAGE_KEY = "medaxis_pharmacy_stock_v1";
export const STAFF_ROSTER_STORAGE_KEY = "medaxis_staff_roster_v1";
export const ADMIN_AUDIT_STORAGE_KEY = "medaxis_admin_audit_v1";
export const LEAVE_REQUESTS_STORAGE_KEY = "medaxis_staff_leave_requests_v1";
export const DEPT_FEES_STORAGE_KEY = "medaxis_department_fees_v1";

export const AVG_CONSULT_MINUTES = 12;

export const OVERFLOW_SLOT_PRESETS = [
  "12:00 PM",
  "12:30 PM",
  "01:00 PM",
  "02:30 PM",
];

export const DOCTOR_DELAY_PRESETS = [0, 15, 30, 45];

export const DOCTOR_DELAY_REASONS = [
  "Extended complex consult",
  "Emergency ICU round",
  "Procedure / ECG review overrun",
  "Post-lab urgent review",
];

export const LAB_TEST_CATALOG = [
  {
    code: "CBC-01",
    name: "Complete Blood Count (CBC)",
    fee: 450,
    sampleType: "EDTA Whole Blood",
  },
  {
    code: "LIP-04",
    name: "Fasting Lipid Profile & HbA1c",
    fee: 950,
    sampleType: "Venous Blood (Fasting)",
  },
  {
    code: "ECG-12",
    name: "12-Lead Resting ECG",
    fee: 400,
    sampleType: "Cardiac Lead Tracing",
  },
  {
    code: "TROP-I",
    name: "High-Sensitivity Troponin-I",
    fee: 1100,
    sampleType: "Serum STAT Marker",
  },
  {
    code: "CMP-02",
    name: "Liver & Kidney Metabolic Panel",
    fee: 850,
    sampleType: "Serum Chemistry",
  },
  {
    code: "TSH-01",
    name: "Thyroid Profile (TSH, Free T3/T4)",
    fee: 600,
    sampleType: "Serum Immunoassay",
  },
  {
    code: "XRY-01",
    name: "Digital X-Ray (Chest / Orthopedic)",
    fee: 700,
    sampleType: "Digital Radiology",
  },
];

export const LAB_PARAMETER_TEMPLATES = {
  "CBC-01": [
    { metric: "Hemoglobin", value: "14.1 g/dL", range: "13.5 – 17.5", flag: "Normal" },
    { metric: "WBC Count", value: "7.4 ×10³/µL", range: "4.5 – 11.0", flag: "Normal" },
    { metric: "Platelets", value: "260 ×10³/µL", range: "150 – 450", flag: "Normal" },
  ],
  "LIP-04": [
    { metric: "Total Cholesterol", value: "184 mg/dL", range: "< 200 mg/dL", flag: "Normal" },
    { metric: "LDL Cholesterol", value: "92 mg/dL", range: "< 100 mg/dL", flag: "Normal" },
    { metric: "HbA1c", value: "5.5%", range: "< 5.7%", flag: "Normal" },
  ],
  "ECG-12": [
    { metric: "Rhythm", value: "Normal Sinus Rhythm", range: "60 – 100 bpm", flag: "Normal" },
    { metric: "QTc Interval", value: "412 ms", range: "< 460 ms", flag: "Normal" },
  ],
  "TROP-I": [
    { metric: "High-Sensitivity Troponin-I", value: "9 ng/L", range: "< 14 ng/L", flag: "Normal" },
  ],
  "CMP-02": [
    { metric: "Fasting Plasma Glucose", value: "102 mg/dL", range: "70 – 99 mg/dL", flag: "High" },
    { metric: "Serum Creatinine", value: "0.95 mg/dL", range: "0.7 – 1.3 mg/dL", flag: "Normal" },
    { metric: "SGPT / ALT", value: "28 U/L", range: "7 – 56 U/L", flag: "Normal" },
  ],
  "TSH-01": [
    { metric: "TSH", value: "2.4 mIU/L", range: "0.4 – 4.0 mIU/L", flag: "Normal" },
    { metric: "Free T4", value: "1.2 ng/dL", range: "0.8 – 1.8 ng/dL", flag: "Normal" },
  ],
  "XRY-01": [
    { metric: "Bony Alignment", value: "No cortical fracture line seen", range: "Intact cortex", flag: "Normal" },
    { metric: "Soft Tissue Swelling", value: "Mild lateral malleolus edema", range: "None", flag: "High" },
  ],
};

/**
 * Returns default parameter rows for entering lab results cleanly by test code.
 */
export function getDefaultLabFindings(testCode) {
  const rows = LAB_PARAMETER_TEMPLATES[testCode];
  if (Array.isArray(rows) && rows.length > 0) {
    return rows.map((row) => ({ ...row }));
  }
  return [
    { metric: "Primary Reading", value: "Within normal limits", range: "Normal reference", flag: "Normal" },
  ];
}

export const COMMON_MEDICINE_PRESETS = [
  {
    name: "Amlodipine 5 mg",
    dosage: "1 Tablet",
    frequency: "Once daily after breakfast",
    duration: "30 Days",
  },
  {
    name: "Atorvastatin 10 mg",
    dosage: "1 Tablet",
    frequency: "Once daily at bedtime",
    duration: "30 Days",
  },
  {
    name: "Paracetamol 650 mg",
    dosage: "1 Tablet",
    frequency: "SOS every 6–8 hours for fever",
    duration: "5 Days",
  },
  {
    name: "Metformin 500 mg SR",
    dosage: "1 Tablet",
    frequency: "Once daily after dinner",
    duration: "30 Days",
  },
  {
    name: "Pantoprazole 40 mg",
    dosage: "1 Capsule",
    frequency: "Once daily before breakfast",
    duration: "14 Days",
  },
  {
    name: "Aspirin 75 mg (EC)",
    dosage: "1 Tablet",
    frequency: "Once daily after lunch",
    duration: "30 Days",
  },
];

export const INITIAL_PHARMACY_STOCK = [
  {
    code: "MED-101",
    name: "Amlodipine 5 mg",
    category: "Cardiology",
    stockUnits: 148,
    reorderLevel: 30,
    unitPrice: 180,
    batchNo: "BATCH-AM26",
    expiryDate: "2027-08",
  },
  {
    code: "MED-102",
    name: "Atorvastatin 10 mg",
    category: "Cardiology",
    stockUnits: 132,
    reorderLevel: 30,
    unitPrice: 240,
    batchNo: "BATCH-AT19",
    expiryDate: "2027-07",
  },
  {
    code: "MED-103",
    name: "Telmisartan 40 mg",
    category: "Cardiology",
    stockUnits: 84,
    reorderLevel: 25,
    unitPrice: 240,
    batchNo: "BATCH-TM11",
    expiryDate: "2027-05",
  },
  {
    code: "MED-104",
    name: "Bisoprolol 2.5 mg",
    category: "Cardiology",
    stockUnits: 22,
    reorderLevel: 30,
    unitPrice: 220,
    batchNo: "BATCH-BS04",
    expiryDate: "2027-03",
  },
  {
    code: "MED-105",
    name: "Rosuvastatin 10 mg",
    category: "Cardiology",
    stockUnits: 64,
    reorderLevel: 25,
    unitPrice: 240,
    batchNo: "BATCH-RS09",
    expiryDate: "2027-09",
  },
  {
    code: "MED-106",
    name: "Paracetamol 650 mg",
    category: "Analgesic",
    stockUnits: 240,
    reorderLevel: 50,
    unitPrice: 60,
    batchNo: "BATCH-PC72",
    expiryDate: "2027-11",
  },
  {
    code: "MED-107",
    name: "Metformin 500 mg SR",
    category: "Metabolic",
    stockUnits: 18,
    reorderLevel: 30,
    unitPrice: 140,
    batchNo: "BATCH-MF31",
    expiryDate: "2027-04",
  },
  {
    code: "MED-108",
    name: "Pantoprazole 40 mg",
    category: "Gastro",
    stockUnits: 96,
    reorderLevel: 30,
    unitPrice: 120,
    batchNo: "BATCH-PP18",
    expiryDate: "2027-10",
  },
  {
    code: "MED-109",
    name: "Aspirin 75 mg (EC)",
    category: "Antiplatelet",
    stockUnits: 74,
    reorderLevel: 25,
    unitPrice: 90,
    batchNo: "BATCH-AS12",
    expiryDate: "2027-06",
  },
  {
    code: "MED-110",
    name: "Amoxicillin-Clavulanate 625 mg",
    category: "Antibiotic",
    stockUnits: 14,
    reorderLevel: 25,
    unitPrice: 310,
    batchNo: "BATCH-AX05",
    expiryDate: "2027-02",
  },
  {
    code: "MED-111",
    name: "Cotrimoxazole DS (Sulfa)",
    category: "Antibiotic",
    stockUnits: 42,
    reorderLevel: 20,
    unitPrice: 110,
    batchNo: "BATCH-CT08",
    expiryDate: "2027-05",
  },
  {
    code: "MED-112",
    name: "Ibuprofen 400 mg",
    category: "Analgesic",
    stockUnits: 115,
    reorderLevel: 35,
    unitPrice: 85,
    batchNo: "BATCH-IB22",
    expiryDate: "2027-09",
  },
  {
    code: "MED-113",
    name: "Salbutamol Nebulizer Solution 2.5 mg",
    category: "Respiratory",
    stockUnits: 46,
    reorderLevel: 20,
    unitPrice: 160,
    batchNo: "BATCH-SB14",
    expiryDate: "2027-07",
  },
  {
    code: "MED-114",
    name: "Azithromycin 500 mg",
    category: "Antibiotic",
    stockUnits: 0,
    reorderLevel: 25,
    unitPrice: 190,
    batchNo: "BATCH-AZ01",
    expiryDate: "2027-01",
  },
];

export function loadInitialPharmacyStock() {
  return safeReadStorage(PHARMACY_STOCK_STORAGE_KEY, INITIAL_PHARMACY_STOCK);
}

export const ACTIVE_APPOINTMENT_STATUSES = [
  "BOOKED",
  "CONFIRMED",
  "CHECKED_IN",
  "IN_CONSULTATION",
];

export const MAX_ACTIVE_APPOINTMENTS = 3;

export const MIN_BOOKING_DATE = "2026-12-08";

export const GENERAL_TRIAGE_FEE = 500;

export const TRIAGE_WALKIN_SLOTS = [
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
];

export const PRIORITY_OPTIONS = ["EMERGENCY", "URGENT", "STANDARD", "FOLLOW_UP"];

export function formatPriorityLabel(priority) {
  if (!priority || priority === "PENDING") return "PRIORITY PENDING";
  return priority.replace(/_/g, " ");
}

export const DEFAULT_PATIENT_LOGIN = {
  email: "aarav.sharma@example.com",
  phone: "+91 98765 43210",
  mrn: "MRN-2026-0418",
  password: "Patient@123",
};

export const DEFAULT_NURSE_LOGIN = {
  staffId: "NUR-201",
  email: "kavya.menon@medaxis.hospital",
  password: "Nurse@123",
  name: "Nurse Kavya Menon",
  role: "nurse",
  department: "Emergency & OPD Triage Desk",
  shift: "Day Shift • 08:00 AM – 04:00 PM",
};

export const DEFAULT_DOCTOR_LOGIN = {
  staffId: "DOC-101",
  email: "ananya.mehta@medaxis.hospital",
  password: "Doctor@123",
  name: "Dr. Ananya Mehta",
  role: "doctor",
  doctorId: "doc-mehta",
  departmentId: "cardiology",
  department: "Cardiology & Heart Care",
  room: "Room 204",
  shift: "OPD Shift • 09:00 AM – 04:00 PM",
};

export const DEFAULT_RECEPTIONIST_LOGIN = {
  staffId: "REC-301",
  email: "priya.desai@medaxis.hospital",
  password: "Desk@123",
  name: "Priya Desai",
  role: "receptionist",
  department: "Main Atrium Front Desk",
  shift: "Day Shift • 08:00 AM – 04:00 PM",
};

export const DEFAULT_LAB_LOGIN = {
  staffId: "LAB-401",
  email: "arjun.patel@medaxis.hospital",
  password: "Lab@123",
  name: "Lab Tech Arjun Patel",
  role: "lab",
  department: "Central Diagnostics & Biochemistry Wing",
  shift: "Day Shift • 07:30 AM – 03:30 PM",
};

export const DEFAULT_PHARMACIST_LOGIN = {
  staffId: "PHM-501",
  email: "meera.krishnan@medaxis.hospital",
  password: "Pharma@123",
  name: "Pharmacist Meera Krishnan",
  role: "pharmacist",
  department: "In-House Pharmacy & POS Dispensing",
  shift: "Day Shift • 08:00 AM – 04:00 PM",
};

export const DEFAULT_ADMIN_LOGIN = {
  staffId: "ADM-601",
  email: "vikramaditya.rao@medaxis.hospital",
  password: "Admin@123",
  name: "Director Vikramaditya Rao",
  role: "admin",
  department: "Hospital Operations & Medical Superintendent",
  shift: "Executive Shift • 08:00 AM – 06:00 PM",
};

export const STAFF_ACCOUNTS = [
  DEFAULT_NURSE_LOGIN,
  {
    staffId: "NUR-202",
    email: "deepa.krishnan@medaxis.hospital",
    password: "Nurse@123",
    name: "Nurse Deepa Krishnan",
    role: "nurse",
    department: "General OPD Triage Station B",
    shift: "Day Shift • 08:00 AM – 04:00 PM",
  },
  DEFAULT_DOCTOR_LOGIN,
  {
    staffId: "DOC-102",
    email: "raghavendra.rao@medaxis.hospital",
    password: "Doctor@123",
    name: "Dr. Raghavendra Rao",
    role: "doctor",
    doctorId: "doc-rao",
    departmentId: "general-medicine",
    department: "General & Internal Medicine",
    room: "Room 102",
    shift: "OPD Shift • 09:00 AM – 04:00 PM",
  },
  {
    staffId: "DOC-103",
    email: "vikram.kapoor@medaxis.hospital",
    password: "Doctor@123",
    name: "Dr. Vikram Kapoor",
    role: "doctor",
    doctorId: "doc-kapoor",
    departmentId: "orthopedics",
    department: "Orthopedics & Joint Care",
    room: "Room 118",
    shift: "OPD Shift • 10:00 AM – 05:00 PM",
  },
  {
    staffId: "DOC-104",
    email: "priya.nair@medaxis.hospital",
    password: "Doctor@123",
    name: "Dr. Priya Nair",
    role: "doctor",
    doctorId: "doc-nair",
    departmentId: "pediatrics",
    department: "Pediatrics & Child Care",
    room: "Room 131",
    shift: "OPD Shift • 09:30 AM – 04:30 PM",
  },
  {
    staffId: "DOC-105",
    email: "sneha.kulkarni@medaxis.hospital",
    password: "Doctor@123",
    name: "Dr. Sneha Kulkarni",
    role: "doctor",
    doctorId: "doc-kulkarni",
    departmentId: "dermatology",
    department: "Dermatology & Skin Clinic",
    room: "Room 212",
    shift: "OPD Shift • 10:00 AM – 05:00 PM",
  },
  DEFAULT_RECEPTIONIST_LOGIN,
  {
    staffId: "REC-302",
    email: "rohan.k@medaxis.hospital",
    password: "Desk@123",
    name: "Rohan Kulkarni",
    role: "receptionist",
    department: "Diagnostics & Outpatient Billing Desk",
    shift: "Day Shift • 08:00 AM – 04:00 PM",
  },
  DEFAULT_LAB_LOGIN,
  {
    staffId: "LAB-402",
    email: "neha.verma@medaxis.hospital",
    password: "Lab@123",
    name: "Lab Tech Neha Verma",
    role: "lab",
    department: "Hematology & Sample Collection Bay",
    shift: "Morning Shift • 07:00 AM – 03:00 PM",
  },
  DEFAULT_PHARMACIST_LOGIN,
  {
    staffId: "PHM-502",
    email: "sanjay.nair@medaxis.hospital",
    password: "Pharma@123",
    name: "Pharmacist Sanjay Nair",
    role: "pharmacist",
    department: "Clinical Refill & Cold-Chain Store",
    shift: "Evening Shift • 02:00 PM – 10:00 PM",
  },
  DEFAULT_ADMIN_LOGIN,
  {
    staffId: "ADM-602",
    email: "rashmi.hegde@medaxis.hospital",
    password: "Admin@123",
    name: "Deputy Admin Rashmi Hegde",
    role: "admin",
    department: "OPD Wing & Duty Roster Controller",
    shift: "Day Shift • 09:00 AM – 05:00 PM",
  },
];

export const INITIAL_ADMIN_AUDIT_LOG = [
  {
    id: "adm-log-101",
    category: "Admin Governance",
    actor: "Director Vikramaditya Rao",
    title: "Morning OPD Wing Readiness Verified",
    summary:
      "All 6 clinical wings opened cleanly for Day Shift; emergency chest-pain backup room assigned to Room 204.",
    timestamp: "2026-12-09 08:05 AM",
  },
  {
    id: "adm-log-102",
    category: "Admin Governance",
    actor: "Deputy Admin Rashmi Hegde",
    title: "Pharmacy & Lab Escalation Thresholds Reviewed",
    summary:
      "Auto-flag enabled for formulary stock under 30 units and unpaid lab orders holding specimen bays.",
    timestamp: "2026-12-09 08:40 AM",
  },
];

export function loadInitialStaffRoster() {
  const defaultList = STAFF_ACCOUNTS.map((staff) => ({
    ...staff,
    active: staff.active !== false,
  }));
  return safeReadStorage(STAFF_ROSTER_STORAGE_KEY, defaultList);
}

export function loadInitialAdminAuditLog() {
  return safeReadStorage(ADMIN_AUDIT_STORAGE_KEY, INITIAL_ADMIN_AUDIT_LOG);
}

export const LEAVE_TYPE_OPTIONS = [
  "Sick Leave",
  "Casual / Personal Leave",
  "Emergency Leave",
  "Conference / CME",
];

export const INITIAL_LEAVE_REQUESTS = [
  {
    id: "lv-101",
    staffId: "DOC-105",
    staffName: "Dr. Sneha Kulkarni",
    role: "doctor",
    department: "Dermatology & Skin Clinic",
    leaveType: "Conference / CME",
    startDate: "2026-12-12",
    endDate: "2026-12-13",
    reason:
      "Attending annual National Clinical Dermatology Symposium (no afternoon OPD overlap).",
    status: "PENDING",
    requestedAt: "2026-12-09 09:30 AM",
    reviewedBy: null,
    reviewedAt: null,
    reviewerNote: "",
  },
  {
    id: "lv-102",
    staffId: "LAB-402",
    staffName: "Lab Tech Neha Verma",
    role: "lab",
    department: "Hematology & Sample Collection Bay",
    leaveType: "Casual / Personal Leave",
    startDate: "2026-12-11",
    endDate: "2026-12-11",
    reason: "Family personal engagement — requesting 1 day casual leave.",
    status: "PENDING",
    requestedAt: "2026-12-09 10:05 AM",
    reviewedBy: null,
    reviewedAt: null,
    reviewerNote: "",
  },
];

export function loadInitialLeaveRequests() {
  return safeReadStorage(LEAVE_REQUESTS_STORAGE_KEY, INITIAL_LEAVE_REQUESTS);
}

export function safeReadStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function safeWriteStorage(key, value) {
  try {
    if (value === null || value === undefined) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage failures in restricted browser environments
  }
}

export function normalizePhoneDigits(value = "") {
  const digits = String(value).replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

const DEPT_TOKEN_PREFIX = {
  cardiology: "CARD",
  "general-medicine": "GEN",
  orthopedics: "ORTH",
  pediatrics: "PED",
  dermatology: "DERM",
  diagnostics: "LAB",
};

export function computeAgeLabel(dob = "") {
  const birthYear = Number(String(dob || "").slice(0, 4));
  return Number.isFinite(birthYear) && birthYear > 1900
    ? `${Math.max(1, 2026 - birthYear)} yrs`
    : "Adult";
}

export function generateUniqueMrn(accounts = []) {
  let mrn = `MRN-2026-${Math.floor(1000 + Math.random() * 8999)}`;
  while (accounts.some((acc) => acc.patient.mrn === mrn)) {
    mrn = `MRN-2026-${Math.floor(1000 + Math.random() * 8999)}`;
  }
  return mrn;
}

export function generateQueueToken(departmentId, existingQueue = []) {
  const prefix = DEPT_TOKEN_PREFIX[departmentId] || "TRI";
  const matchingNums = existingQueue
    .map((item) => {
      const match = String(item.token || "").match(/^([A-Z]+)-(\d+)$/);
      return match && match[1] === prefix ? Number(match[2]) : null;
    })
    .filter((num) => Number.isFinite(num));

  const base =
    matchingNums.length > 0 ? Math.max(...matchingNums) + 1 : prefix === "TRI" ? 5 : 21;
  let candidate = `${prefix}-${String(base).padStart(3, "0")}`;
  let step = base;
  while (existingQueue.some((item) => item.token === candidate)) {
    step += 1;
    candidate = `${prefix}-${String(step).padStart(3, "0")}`;
  }
  return candidate;
}

/**
 * Settles one or more invoices on a patient account, unlocking all linked lab orders
 * and marking linked consultation appointments as paid.
 */
export function applyPaymentsToAccount(
  acc,
  invoiceIds = [],
  paymentMethod = "UPI",
  counterOverride = null,
) {
  const idSet = new Set(invoiceIds);
  const matchingInvoices = acc.invoices.filter(
    (item) => idSet.has(item.id) && item.status === "UNPAID",
  );
  if (matchingInvoices.length === 0) return acc;

  const settledInvoiceIds = new Set(matchingInvoices.map((item) => item.id));
  const unlockedLabIds = new Set(
    matchingInvoices.flatMap((inv) => [
      ...(Array.isArray(inv.linkedLabIds) ? inv.linkedLabIds : []),
      ...(inv.linkedLabId ? [inv.linkedLabId] : []),
    ]),
  );
  const paidAptIds = new Set(
    matchingInvoices
      .map((inv) => inv.linkedAppointmentId)
      .filter(Boolean),
  );

  return {
    ...acc,
    invoices: acc.invoices.map((item) =>
      settledInvoiceIds.has(item.id)
        ? {
            ...item,
            status: "PAID",
            counter:
              counterOverride ||
              (item.category === "PHARMACY"
                ? "Pharmacy POS"
                : "Front Desk Reception"),
            paidMethod: paymentMethod,
          }
        : item,
    ),
    labOrders:
      unlockedLabIds.size > 0
        ? acc.labOrders.map((lab) =>
            unlockedLabIds.has(lab.id)
              ? {
                  ...lab,
                  isPaid: true,
                  status: "READY_FOR_SAMPLE",
                  summary:
                    "Payment settled at Front Desk Reception. Ready for Lab sample collection.",
                }
              : lab,
          )
        : acc.labOrders,
    appointments:
      paidAptIds.size > 0
        ? acc.appointments.map((apt) =>
            paidAptIds.has(apt.id)
              ? { ...apt, consultationPaid: true }
              : apt,
          )
        : acc.appointments,
  };
}

export function applyPaymentToAccount(
  acc,
  invoiceId,
  paymentMethod = "UPI",
  counterOverride = null,
) {
  return applyPaymentsToAccount(acc, [invoiceId], paymentMethod, counterOverride);
}

export function formatUnit(raw, suffix) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  return trimmed.toLowerCase().includes(suffix.toLowerCase())
    ? trimmed
    : `${trimmed} ${suffix}`;
}

export function stripVitalUnit(raw = "") {
  return String(raw)
    .replace(/\s*(mmHg|bpm|°C|%|kg|\/\s*10)\s*$/i, "")
    .trim();
}

export function validateAndBuildVitalEntry({
  bp,
  heartRate,
  tempC,
  spo2,
  weightKg,
  painScore,
  notes,
  defaultNote = "Triage assessment completed.",
  nurseName,
  visitRef,
}) {
  const cleanedBp = formatUnit(bp, "mmHg");
  const cleanedHr = formatUnit(heartRate, "bpm");
  const cleanedTemp = formatUnit(tempC, "°C");
  const cleanedSpo2 = formatUnit(spo2, "%").replace(" %", "%");
  const cleanedWeight = formatUnit(weightKg, "kg");
  const painNum = String(painScore || "").trim();
  const cleanedPain = painNum.includes("/") ? painNum : `${painNum} / 10`;

  if (
    !cleanedBp ||
    !cleanedHr ||
    !cleanedTemp ||
    !cleanedSpo2 ||
    !cleanedWeight
  ) {
    return {
      ok: false,
      error: "Please record Blood Pressure, Heart Rate, Temp, SpO2, and Weight.",
    };
  }

  const vitalValidation = validateVitalInputs({
    bp,
    heartRate,
    tempC,
    spo2,
    weightKg,
    painScore,
  });
  if (!vitalValidation.ok) {
    return vitalValidation;
  }

  const stampLabel = `2026-12-09 ${new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  return {
    ok: true,
    stampLabel,
    vitalEntry: {
      id: `vit-${Date.now()}`,
      date: stampLabel,
      visitRef,
      nurseName,
      bp: cleanedBp,
      heartRate: cleanedHr,
      tempC: cleanedTemp,
      spo2: cleanedSpo2,
      weightKg: cleanedWeight,
      painScore: cleanedPain,
      notes: String(notes || "").trim() || defaultNote,
    },
  };
}

export function validateMedicineRows(medicines = []) {
  const nonEmptyRows = (medicines || []).filter(
    (med) =>
      String(med?.name || "").trim() ||
      String(med?.dosage || "").trim() ||
      String(med?.frequency || "").trim() ||
      String(med?.duration || "").trim(),
  );

  for (const row of nonEmptyRows) {
    if (
      !String(row.name || "").trim() ||
      !String(row.dosage || "").trim() ||
      !String(row.frequency || "").trim() ||
      !String(row.duration || "").trim()
    ) {
      return {
        ok: false,
        error:
          "Every prescribed medicine must include Name, Dosage, Schedule, and Duration.",
      };
    }
  }

  return {
    ok: true,
    items: nonEmptyRows.map((med) => ({
      name: String(med.name).trim(),
      dosage: String(med.dosage).trim(),
      frequency: String(med.frequency).trim(),
      duration: String(med.duration).trim(),
    })),
  };
}

export function findAllergyMedConflicts(allergies = "", medicines = []) {
  const allergyText = String(allergies || "").toLowerCase();
  if (!allergyText || allergyText === "none listed") return "";

  const hits = [];
  if (
    allergyText.includes("aspirin") &&
    medicines.some((m) =>
      String(m?.name || "")
        .toLowerCase()
        .includes("aspirin"),
    )
  ) {
    hits.push("Aspirin / NSAID sensitivity");
  }
  if (
    allergyText.includes("penicillin") &&
    medicines.some((m) =>
      /(amoxicillin|ampicillin|penicillin)/i.test(String(m?.name || "")),
    )
  ) {
    hits.push("Penicillin-class beta-lactam");
  }
  if (
    allergyText.includes("sulfa") &&
    medicines.some((m) =>
      /(sulfa|sulfamethoxazole|cotrimoxazole)/i.test(String(m?.name || "")),
    )
  ) {
    hits.push("Sulfonamide allergy");
  }

  return hits.length > 0
    ? `Contraindication Warning: selected medicine may conflict with documented allergy (${allergies}).`
    : "";
}

export function evaluateVitalAlerts(vitals) {
  if (!vitals) return [];
  const { bp, heartRate, tempC, spo2, painScore } = vitals;
  const alerts = [];

  const bpMatch = String(bp || "").match(/(\d+)\s*\/\s*(\d+)/);
  if (bpMatch) {
    const systolic = Number(bpMatch[1]);
    const diastolic = Number(bpMatch[2]);
    if (systolic >= 140 || diastolic >= 90) {
      alerts.push(`Elevated BP (${systolic}/${diastolic} mmHg)`);
    } else if (systolic < 90 || diastolic < 60) {
      alerts.push(`Low BP (${systolic}/${diastolic} mmHg)`);
    }
  }

  const hrVal = Number.parseFloat(String(heartRate || ""));
  if (Number.isFinite(hrVal) && (hrVal >= 100 || hrVal < 55)) {
    alerts.push(`Abnormal HR (${hrVal} bpm)`);
  }

  const tempVal = Number.parseFloat(String(tempC || ""));
  if (Number.isFinite(tempVal) && tempVal >= 38.0) {
    alerts.push(`Fever (${tempVal} °C)`);
  }

  const spo2Val = Number.parseFloat(String(spo2 || ""));
  if (Number.isFinite(spo2Val) && spo2Val <= 94) {
    alerts.push(`Low SpO2 (${spo2Val}%)`);
  }

  const painVal = Number.parseFloat(String(painScore || ""));
  if (Number.isFinite(painVal) && painVal >= 7) {
    alerts.push(`Severe Pain (${painVal}/10)`);
  }

  return alerts;
}

export function validateVitalInputs({
  bp,
  heartRate,
  tempC,
  spo2,
  weightKg,
  painScore,
}) {
  const bpMatch = String(bp || "")
    .trim()
    .match(/^(\d{2,3})\s*\/\s*(\d{2,3})(\s*mmHg)?$/i);
  if (
    !bpMatch ||
    Number(bpMatch[1]) < 50 ||
    Number(bpMatch[1]) > 260 ||
    Number(bpMatch[2]) < 30 ||
    Number(bpMatch[2]) > 160
  ) {
    return {
      ok: false,
      error: "Enter Blood Pressure as Systolic/Diastolic (e.g., 120/80).",
    };
  }

  const hr = Number.parseFloat(String(heartRate || ""));
  if (!Number.isFinite(hr) || hr < 30 || hr > 240) {
    return { ok: false, error: "Enter a valid Heart Rate in bpm (30–240)." };
  }

  const temp = Number.parseFloat(String(tempC || ""));
  if (!Number.isFinite(temp) || temp < 33 || temp > 43) {
    return {
      ok: false,
      error: "Enter a valid Body Temperature in °C (33.0–43.0).",
    };
  }

  const spo2Val = Number.parseFloat(String(spo2 || ""));
  if (!Number.isFinite(spo2Val) || spo2Val < 50 || spo2Val > 100) {
    return { ok: false, error: "Enter a valid SpO2 percentage (50–100%)." };
  }

  const weight = Number.parseFloat(String(weightKg || ""));
  if (!Number.isFinite(weight) || weight < 1 || weight > 300) {
    return { ok: false, error: "Enter a valid Weight in kg (1–300)." };
  }

  const pain = Number.parseFloat(String(painScore || ""));
  if (!Number.isFinite(pain) || pain < 0 || pain > 10) {
    return { ok: false, error: "Enter a Pain Score between 0 and 10." };
  }

  return { ok: true };
}

export function findMatchingPatientAccount(accounts, identifier) {
  const cleaned = String(identifier || "").trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  const digits = normalizePhoneDigits(cleaned);

  return (
    accounts.find(({ patient }) => {
      const emailMatch = patient.email.toLowerCase() === lower;
      const mrnMatch = patient.mrn.toLowerCase() === lower;
      const phoneMatch =
        digits.length >= 7 && normalizePhoneDigits(patient.phone) === digits;
      return emailMatch || mrnMatch || phoneMatch;
    }) || null
  );
}

export function getBookingRestriction({
  appointments,
  hasEmergencyDebt,
  doctorId,
  date,
  time,
}) {
  if (hasEmergencyDebt) {
    return {
      blocked: true,
      reason:
        "Please clear your pending emergency care invoice in Billing before booking routine visits.",
    };
  }

  if (!date || date < MIN_BOOKING_DATE) {
    return {
      blocked: true,
      reason: `Please pick a visit date on or after ${MIN_BOOKING_DATE}. Past dates cannot be booked.`,
    };
  }

  const activeAppointments = appointments.filter((apt) =>
    ACTIVE_APPOINTMENT_STATUSES.includes(apt.status),
  );

  if (activeAppointments.length >= MAX_ACTIVE_APPOINTMENTS) {
    return {
      blocked: true,
      reason: `Active limit reached (${MAX_ACTIVE_APPOINTMENTS}/${MAX_ACTIVE_APPOINTMENTS} upcoming visits). Cancel or complete an existing appointment before booking another slot.`,
    };
  }

  if (doctorId) {
    const sameDoctorOnDate = activeAppointments.find(
      (apt) => apt.doctorId === doctorId && apt.date === date,
    );
    if (sameDoctorOnDate) {
      return {
        blocked: true,
        reason: `You already hold an appointment with ${sameDoctorOnDate.doctorName} on ${date} (${sameDoctorOnDate.time}). Use Reschedule in Upcoming Appointments to pick a different time.`,
      };
    }
  } else {
    const sameTriageOnDate = activeAppointments.find(
      (apt) => !apt.doctorId && apt.date === date,
    );
    if (sameTriageOnDate) {
      return {
        blocked: true,
        reason: `You already hold a General Triage visit on ${date} (${sameTriageOnDate.time}) awaiting specialist assignment.`,
      };
    }
  }

  if (time) {
    const exactSlotTaken =
      Boolean(doctorId) &&
      activeAppointments.some(
        (apt) =>
          apt.doctorId === doctorId && apt.date === date && apt.time === time,
      );
    if (exactSlotTaken) {
      return {
        blocked: true,
        reason: "This slot is already reserved. Please pick another open time slot.",
      };
    }

    const sameTimeConflict = activeAppointments.find(
      (apt) => apt.date === date && apt.time === time,
    );
    if (sameTimeConflict) {
      return {
        blocked: true,
        reason: `Time conflict: you already have a visit with ${sameTimeConflict.doctorName} on ${date} at ${time}.`,
      };
    }
  }

  return { blocked: false, reason: "" };
}

export const INITIAL_PATIENT = {
  mrn: "MRN-2026-0418",
  fullName: "Aarav Sharma",
  phone: "+91 98765 43210",
  email: "aarav.sharma@example.com",
  dob: "1994-06-14",
  gender: "Male",
  bloodGroup: "O+",
  allergies: "Penicillin, Dust Mites",
  emergencyContact: "Meera Sharma (+91 98765 11223)",
  hasEmergencyDebt: false,
};

const INITIAL_APPOINTMENTS = [
  {
    id: "apt-101",
    doctorId: "doc-mehta",
    doctorName: "Dr. Ananya Mehta",
    departmentId: "cardiology",
    departmentName: "Cardiology & Heart Care",
    room: "Room 204",
    date: "2026-12-08",
    time: "10:30 AM",
    visitType: "SCHEDULED",
    status: "CHECKED_IN",
    token: "CARD-014",
    chiefComplaint: "Routine blood pressure follow-up & mild chest tightness",
    fee: 800,
    consultationPaid: true,
  },
  {
    id: "apt-102",
    doctorId: "doc-rao",
    doctorName: "Dr. Raghavendra Rao",
    departmentId: "general-medicine",
    departmentName: "General & Internal Medicine",
    room: "Room 102",
    date: "2026-12-12",
    time: "09:45 AM",
    visitType: "SCHEDULED",
    status: "CONFIRMED",
    token: null,
    chiefComplaint: "Annual metabolic & vitamin D checkup",
    fee: 500,
    consultationPaid: true,
  },
  {
    id: "apt-094",
    doctorId: "doc-rao",
    doctorName: "Dr. Raghavendra Rao",
    departmentId: "general-medicine",
    departmentName: "General & Internal Medicine",
    room: "Room 102",
    date: "2026-11-18",
    time: "10:45 AM",
    visitType: "SCHEDULED",
    status: "COMPLETED",
    token: "GEN-009",
    chiefComplaint: "Persistent viral fever & fatigue",
    diagnosis: "Mild upper respiratory viral recovery; adequate hydration advised",
    clinicalNotes:
      "Lungs clear on auscultation. Continue antipyretics SOS and repeat CBC if fever returns.",
    recommendations: [
      "Drink 2.5–3 L of fluids daily (warm water, ORS, clear soups) until fever settles.",
      "Monitor body temperature every 8 hours; return to OPD if fever persists beyond 3 days.",
      "Avoid strenuous physical exertion for 5 days and ensure adequate rest.",
    ],
    followUpNote: "Repeat visit only if fever recurs after 5 days",
    fee: 500,
    consultationPaid: true,
  },
  {
    id: "apt-081",
    doctorId: "doc-mehta",
    doctorName: "Dr. Ananya Mehta",
    departmentId: "cardiology",
    departmentName: "Cardiology & Heart Care",
    room: "Room 204",
    date: "2026-10-10",
    time: "11:00 AM",
    visitType: "SCHEDULED",
    status: "COMPLETED",
    token: "CARD-004",
    chiefComplaint: "Elevated morning blood pressure readings & mild fatigue",
    diagnosis:
      "Stage 1 Essential Hypertension — lifestyle modification & baseline statin initiated",
    clinicalNotes:
      "12-lead ECG normal sinus rhythm. Reviewed home BP diary; start low-dose daily regimen and recheck fasting lipids in 8 weeks.",
    recommendations: [
      "Keep daily dietary sodium under 2g and avoid processed or high-salt snacks.",
      "Do 30 minutes of brisk walking at least 5 days per week.",
      "Maintain a morning & evening seated blood pressure log for your follow-up review.",
    ],
    followUpNote: "Follow-up cardiology review scheduled for Dec 08, 2026",
    prescribedMedicines: [
      {
        name: "Amlodipine 5 mg",
        dosage: "1 Tablet",
        frequency: "Once daily after breakfast",
        duration: "30 Days",
      },
      {
        name: "Atorvastatin 10 mg",
        dosage: "1 Tablet",
        frequency: "Once daily at bedtime",
        duration: "30 Days",
      },
    ],
    fee: 800,
    consultationPaid: true,
  },
];

const INITIAL_QUEUE = {
  token: "CARD-014",
  departmentName: "Cardiology & Heart Care",
  doctorName: "Dr. Ananya Mehta",
  room: "Room 204",
  priority: "URGENT",
  stage: "Triage Vitals Logged • Next for Doctor",
  patientsAhead: 1,
  estimatedWaitMinutes: 9,
  checkedInAt: "10:12 AM",
};

const INITIAL_VITALS_HISTORY = [
  {
    id: "vit-202",
    date: "2026-12-08 10:18 AM",
    visitRef: "CARD-014",
    nurseName: "Nurse Kavya Menon",
    bp: "128/82 mmHg",
    heartRate: "78 bpm",
    tempC: "36.8 °C",
    spo2: "99%",
    weightKg: "72 kg",
    painScore: "2 / 10",
    notes: "Alert, mild exertional tightness reported. Routed as Urgent.",
  },
  {
    id: "vit-188",
    date: "2026-11-18 10:35 AM",
    visitRef: "GEN-009",
    nurseName: "Nurse Deepa Krishnan",
    bp: "118/76 mmHg",
    heartRate: "86 bpm",
    tempC: "38.1 °C",
    spo2: "98%",
    weightKg: "72.5 kg",
    painScore: "3 / 10",
    notes: "Low-grade fever for 2 days. Standard triage priority.",
  },
  {
    id: "vit-154",
    date: "2026-10-10 10:42 AM",
    visitRef: "CARD-004",
    nurseName: "Nurse Kavya Menon",
    bp: "138/88 mmHg",
    heartRate: "80 bpm",
    tempC: "36.7 °C",
    spo2: "99%",
    weightKg: "73 kg",
    painScore: "1 / 10",
    notes: "Baseline ECG clean. Scheduled cardiology hypertension follow-up.",
  },
];

const INITIAL_LAB_ORDERS = [
  {
    id: "lab-502",
    testCode: "LIP-04",
    testName: "Fasting Lipid Profile & HbA1c",
    orderedBy: "Dr. Ananya Mehta",
    orderedDate: "2026-12-08",
    status: "AWAITING_PAYMENT",
    fee: 950,
    isPaid: false,
    verifiedBy: null,
    verifiedAt: null,
    findings: [],
    summary: "Sample collection unlocks once test payment is completed.",
  },
  {
    id: "lab-501",
    testCode: "CBC-01",
    testName: "Complete Blood Count (CBC)",
    orderedBy: "Dr. Raghavendra Rao",
    orderedDate: "2026-11-18",
    status: "REPORT_READY",
    fee: 450,
    isPaid: true,
    verifiedBy: "Lab Tech Arjun Patel",
    verifiedAt: "2026-11-18 02:15 PM",
    findings: [
      { metric: "Hemoglobin", value: "14.4 g/dL", range: "13.5 – 17.5", flag: "Normal" },
      { metric: "WBC Count", value: "11.8 ×10³/µL", range: "4.5 – 11.0", flag: "High" },
      { metric: "Platelets", value: "245 ×10³/µL", range: "150 – 450", flag: "Normal" },
    ],
    summary: "Mildly elevated WBC consistent with resolving viral response.",
  },
];

const INITIAL_PRESCRIPTIONS = [
  {
    id: "rx-301",
    issuedDate: "2026-12-08",
    doctorName: "Dr. Ananya Mehta",
    department: "Cardiology",
    diagnosis: "Essential Hypertension Maintenance",
    validUntil: "2027-03-08",
    maxRefills: 3,
    refillsUsed: 1,
    status: "ACTIVE",
    items: [
      {
        name: "Amlodipine 5 mg",
        dosage: "1 Tablet",
        frequency: "Once daily after breakfast",
        duration: "30 Days",
      },
      {
        name: "Atorvastatin 10 mg",
        dosage: "1 Tablet",
        frequency: "Once daily at bedtime",
        duration: "30 Days",
      },
    ],
  },
  {
    id: "rx-284",
    issuedDate: "2026-11-18",
    doctorName: "Dr. Raghavendra Rao",
    department: "General Medicine",
    diagnosis: "Acute Viral Pyrexia",
    validUntil: "2026-11-25",
    maxRefills: 0,
    refillsUsed: 0,
    status: "COMPLETED",
    items: [
      {
        name: "Paracetamol 650 mg",
        dosage: "1 Tablet",
        frequency: "SOS every 6–8 hours for fever",
        duration: "5 Days",
      },
    ],
  },
];

const INITIAL_INVOICES = [
  {
    id: "INV-2026-884",
    date: "2026-12-08",
    category: "LAB",
    description: "Fasting Lipid Profile & HbA1c (Ordered by Dr. Ananya Mehta)",
    amount: 950,
    status: "UNPAID",
    counter: "Front Desk Reception",
    linkedLabId: "lab-502",
  },
  {
    id: "INV-2026-883",
    date: "2026-12-08",
    category: "CONSULTATION",
    description: "Cardiology Consultation — Dr. Ananya Mehta (CARD-014)",
    amount: 800,
    status: "PAID",
    counter: "Front Desk",
    paidMethod: "UPI",
  },
  {
    id: "INV-2026-879",
    date: "2026-12-08",
    category: "PHARMACY",
    description: "Refill #1 — Amlodipine 5 mg & Atorvastatin 10 mg",
    amount: 420,
    status: "PAID",
    counter: "Pharmacy POS",
    paidMethod: "Card",
  },
  {
    id: "INV-2026-790",
    date: "2026-11-18",
    category: "LAB",
    description: "Complete Blood Count (CBC-01)",
    amount: 450,
    status: "PAID",
    counter: "Front Desk",
    paidMethod: "Cash",
  },
];

export const INITIAL_PATIENT_ACCOUNTS = [
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: INITIAL_PATIENT,
    appointments: INITIAL_APPOINTMENTS,
    liveQueue: INITIAL_QUEUE,
    vitalsHistory: INITIAL_VITALS_HISTORY,
    labOrders: INITIAL_LAB_ORDERS,
    prescriptions: INITIAL_PRESCRIPTIONS,
    invoices: INITIAL_INVOICES,
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0495",
      fullName: "Divya Subramanian",
      phone: "+91 98220 33445",
      email: "divya.s@example.com",
      dob: "1997-03-18",
      gender: "Female",
      bloodGroup: "A+",
      allergies: "Sulfa drugs",
      emergencyContact: "Karthik Subramanian (+91 98220 99881)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-205",
        doctorId: "doc-rao",
        doctorName: "Dr. Raghavendra Rao",
        departmentId: "general-medicine",
        departmentName: "General & Internal Medicine",
        room: "Room 102",
        date: "2026-12-09",
        time: "10:45 AM",
        visitType: "SCHEDULED",
        status: "CHECKED_IN",
        token: "GEN-022",
        chiefComplaint:
          "High fever since yesterday evening with body ache & chills",
        fee: 500,
        consultationPaid: true,
      },
    ],
    liveQueue: {
      token: "GEN-022",
      departmentName: "General & Internal Medicine",
      doctorName: "Dr. Raghavendra Rao",
      room: "Room 102",
      priority: "PENDING",
      stage: "Waiting at Nurse Triage Desk",
      patientsAhead: 2,
      estimatedWaitMinutes: 14,
      checkedInAt: "10:25 AM",
    },
    vitalsHistory: [],
    labOrders: [],
    prescriptions: [
      {
        id: "rx-292",
        issuedDate: "2026-12-09",
        doctorName: "Dr. Raghavendra Rao",
        department: "General Medicine",
        diagnosis: "Acute Febrile URI (Sulfa Review Required)",
        validUntil: "2026-12-16",
        maxRefills: 0,
        refillsUsed: 0,
        status: "ACTIVE",
        dispenseStatus: "READY_TO_DISPENSE",
        dispensedBy: null,
        dispensedAt: null,
        items: [
          {
            name: "Cotrimoxazole DS (Sulfa)",
            dosage: "1 Tablet",
            frequency: "Twice daily after meals",
            duration: "5 Days",
          },
          {
            name: "Paracetamol 650 mg",
            dosage: "1 Tablet",
            frequency: "SOS every 6–8 hours for fever",
            duration: "5 Days",
          },
        ],
      },
    ],
    invoices: [
      {
        id: "INV-2026-P415",
        date: "2026-12-09",
        category: "PHARMACY",
        description: "Prescription Medicines (Cotrimoxazole DS, Paracetamol 650 mg)",
        amount: 320,
        status: "PAID",
        counter: "Pharmacy POS",
        paidMethod: "UPI",
        linkedRxId: "rx-292",
      },
    ],
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0391",
      fullName: "Suresh Nair",
      phone: "+91 98450 77214",
      email: "suresh.nair@example.com",
      dob: "1968-04-22",
      gender: "Male",
      bloodGroup: "B+",
      allergies: "Aspirin",
      emergencyContact: "Radha Nair (+91 98450 11890)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-301",
        doctorId: "doc-mehta",
        doctorName: "Dr. Ananya Mehta",
        departmentId: "cardiology",
        departmentName: "Cardiology & Heart Care",
        room: "Room 204",
        date: "2026-12-09",
        time: "10:04 AM",
        visitType: "WALK_IN",
        status: "CHECKED_IN",
        token: "EMER-003",
        chiefComplaint: "Acute retrosternal chest discomfort & diaphoresis",
        fee: 800,
        consultationPaid: true,
      },
      {
        id: "apt-280",
        doctorId: "doc-mehta",
        doctorName: "Dr. Ananya Mehta",
        departmentId: "cardiology",
        departmentName: "Cardiology & Heart Care",
        room: "Room 204",
        date: "2026-10-18",
        time: "11:15 AM",
        visitType: "SCHEDULED",
        status: "COMPLETED",
        token: "CARD-002",
        chiefComplaint: "Exertional dyspnea & uncontrolled blood pressure",
        diagnosis: "Uncontrolled Hypertension — avoid NSAIDs/Aspirin sensitivity",
        clinicalNotes:
          "History of bronchospasm on low-dose aspirin noted in allergy banner; initiated ARB therapy.",
        recommendations: [
          "Avoid aspirin/NSAID medications completely.",
          "Report immediately for sudden chest discomfort or SpO2 drop.",
        ],
        followUpNote: "Routine lipid & ECG check in 8 weeks",
        fee: 800,
        consultationPaid: true,
      },
    ],
    liveQueue: {
      token: "EMER-003",
      departmentName: "Cardiology & Heart Care",
      doctorName: "Dr. Ananya Mehta",
      room: "Room 204",
      priority: "EMERGENCY",
      stage: "Priority Care • Room 204 Next",
      patientsAhead: 0,
      estimatedWaitMinutes: 2,
      checkedInAt: "10:04 AM",
    },
    vitalsHistory: [
      {
        id: "vit-201",
        date: "2026-12-09 10:06 AM",
        visitRef: "EMER-003",
        nurseName: "Nurse Kavya Menon",
        bp: "162/98 mmHg",
        heartRate: "108 bpm",
        tempC: "36.9 °C",
        spo2: "93%",
        weightKg: "79 kg",
        painScore: "8 / 10",
        notes: "Diaphoretic, oxygen support started. Immediate cardiac priority.",
      },
    ],
    labOrders: [
      {
        id: "lab-478",
        testCode: "ECG-12",
        testName: "12-Lead Resting ECG",
        orderedBy: "Dr. Ananya Mehta",
        orderedDate: "2026-10-18",
        status: "REPORT_READY",
        fee: 400,
        isPaid: true,
        verifiedBy: "Lab Tech Arjun Patel",
        verifiedAt: "2026-10-18 11:40 AM",
        findings: [
          {
            metric: "Rhythm",
            value: "Sinus Tachycardia",
            range: "60 – 100 bpm",
            flag: "High",
          },
          {
            metric: "ST Segment",
            value: "Borderline lateral depression",
            range: "Isoelectric",
            flag: "High",
          },
        ],
        summary: "Baseline resting tracing saved for serial comparison.",
      },
    ],
    prescriptions: [
      {
        id: "rx-271",
        issuedDate: "2026-10-18",
        doctorName: "Dr. Ananya Mehta",
        department: "Cardiology",
        diagnosis: "Uncontrolled Hypertension",
        validUntil: "2027-01-18",
        maxRefills: 2,
        refillsUsed: 0,
        status: "ACTIVE",
        dispenseStatus: "DISPENSED",
        dispensedBy: "Pharmacist Meera Krishnan",
        dispensedAt: "2026-10-18 12:15 PM",
        items: [
          {
            name: "Telmisartan 40 mg",
            dosage: "1 Tablet",
            frequency: "Once daily in the morning",
            duration: "30 Days",
          },
        ],
      },
    ],
    invoices: [
      {
        id: "INV-2026-P401",
        date: "2026-10-18",
        category: "PHARMACY",
        description: "Prescription Medicines (Telmisartan 40 mg)",
        amount: 240,
        status: "PAID",
        counter: "Pharmacy POS",
        paidMethod: "Card",
        linkedRxId: "rx-271",
      },
    ],
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0477",
      fullName: "Lakshmi Narayanan",
      phone: "+91 98401 55920",
      email: "lakshmi.n@example.com",
      dob: "1980-08-11",
      gender: "Female",
      bloodGroup: "O-",
      allergies: "Latex",
      emergencyContact: "Srinivas Narayanan (+91 98401 88210)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-302",
        doctorId: "doc-rao",
        doctorName: "Dr. Raghavendra Rao",
        departmentId: "general-medicine",
        departmentName: "General & Internal Medicine",
        room: "Room 102",
        date: "2026-12-09",
        time: "09:58 AM",
        visitType: "SCHEDULED",
        status: "IN_CONSULTATION",
        token: "GEN-021",
        chiefComplaint: "Persistent fasting hyperglycemia & dizziness",
        fee: 500,
        consultationPaid: true,
      },
    ],
    liveQueue: {
      token: "GEN-021",
      departmentName: "General & Internal Medicine",
      doctorName: "Dr. Raghavendra Rao",
      room: "Room 102",
      priority: "URGENT",
      stage: "Room 102 • Consulting",
      patientsAhead: 0,
      estimatedWaitMinutes: 0,
      checkedInAt: "09:58 AM",
    },
    vitalsHistory: [
      {
        id: "vit-199",
        date: "2026-12-09 10:02 AM",
        visitRef: "GEN-021",
        nurseName: "Nurse Deepa Krishnan",
        bp: "144/90 mmHg",
        heartRate: "92 bpm",
        tempC: "36.6 °C",
        spo2: "98%",
        weightKg: "68 kg",
        painScore: "2 / 10",
        notes: "Random CBG 264 mg/dL flagged to Dr. Rao.",
      },
    ],
    labOrders: [
      {
        id: "lab-508",
        testCode: "CMP-02",
        testName: "Liver & Kidney Metabolic Panel",
        orderedBy: "Dr. Raghavendra Rao",
        orderedDate: "2026-12-09",
        status: "SAMPLE_COLLECTED",
        fee: 850,
        isPaid: true,
        sampleBarcode: "SMP-477-01",
        sampleCollectedBy: "Lab Tech Arjun Patel",
        sampleCollectedAt: "2026-12-09 10:15 AM",
        verifiedBy: null,
        verifiedAt: null,
        findings: [],
        summary: "Serum chemistry sample collected (SMP-477-01). Pending analyzer verification.",
      },
    ],
    prescriptions: [
      {
        id: "rx-268",
        issuedDate: "2026-11-20",
        doctorName: "Dr. Raghavendra Rao",
        department: "General Medicine",
        diagnosis: "Type 2 Diabetes Maintenance",
        validUntil: "2027-02-20",
        maxRefills: 3,
        refillsUsed: 2,
        status: "ACTIVE",
        dispenseStatus: "REFILL_QUEUED",
        refillRequestedAt: "2026-12-09 10:05 AM",
        items: [
          {
            name: "Metformin 500 mg SR",
            dosage: "1 Tablet",
            frequency: "Once daily after dinner",
            duration: "30 Days",
          },
        ],
      },
      {
        id: "rx-245",
        issuedDate: "2026-10-12",
        doctorName: "Dr. Raghavendra Rao",
        department: "General Medicine",
        diagnosis: "Mild Essential Hypertension",
        validUntil: "2027-01-12",
        maxRefills: 2,
        refillsUsed: 1,
        status: "ACTIVE",
        dispenseStatus: "DISPENSED",
        dispensedBy: "Pharmacist Meera Krishnan",
        dispensedAt: "2026-11-20 04:10 PM",
        counselingNotes: "Checked morning blood pressure log; continue 1 tab daily.",
        items: [
          {
            name: "Amlodipine 5 mg",
            dosage: "1 Tablet",
            frequency: "Once daily after breakfast",
            duration: "30 Days",
          },
        ],
      },
    ],
    invoices: [
      {
        id: "INV-2026-P419",
        date: "2026-12-09",
        category: "PHARMACY",
        description: "Direct Pharmacy Refill Request — Type 2 Diabetes Maintenance",
        amount: 280,
        status: "UNPAID",
        counter: "Pharmacy POS Counter",
        linkedRxId: "rx-268",
        isRefill: true,
      },
      {
        id: "INV-2026-P398",
        date: "2026-11-20",
        category: "PHARMACY",
        description: "Direct Pharmacy Refill — Amlodipine 5 mg",
        amount: 240,
        status: "PAID",
        counter: "Pharmacy POS",
        paidMethod: "Cash",
        linkedRxId: "rx-245",
      },
    ],
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0312",
      fullName: "Meenakshi Iyer",
      phone: "+91 98111 44560",
      email: "meenakshi.iyer@example.com",
      dob: "1964-11-05",
      gender: "Female",
      bloodGroup: "A-",
      allergies: "Codeine",
      emergencyContact: "Subramanyam Iyer (+91 98111 77880)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-244",
        doctorId: "doc-mehta",
        doctorName: "Dr. Ananya Mehta",
        departmentId: "cardiology",
        departmentName: "Cardiology & Heart Care",
        room: "Room 204",
        date: "2026-11-12",
        time: "10:15 AM",
        visitType: "SCHEDULED",
        status: "COMPLETED",
        token: "CARD-008",
        chiefComplaint: "Intermittent palpitations and mild dyspnea on exertion",
        diagnosis: "Paroxysmal Atrial Fibrillation — rate controlled on beta-blocker",
        clinicalNotes:
          "Holter summary reviewed; rate well-controlled at 74 bpm. Continue low-dose beta-blocker and repeat ECG in 3 months.",
        recommendations: [
          "Avoid excess caffeine and maintain steady hydration.",
          "Seek prompt ER care if palpitations persist beyond 20 minutes.",
        ],
        followUpNote: "Routine Cardiology ECG follow-up in 90 days",
        fee: 800,
        consultationPaid: true,
      },
    ],
    liveQueue: null,
    vitalsHistory: [
      {
        id: "vit-172",
        date: "2026-11-12 09:58 AM",
        visitRef: "CARD-008",
        nurseName: "Nurse Kavya Menon",
        bp: "126/78 mmHg",
        heartRate: "76 bpm",
        tempC: "36.7 °C",
        spo2: "98%",
        weightKg: "61 kg",
        painScore: "0 / 10",
        notes: "Regular pulse at rest; prior palpitations settled.",
      },
    ],
    labOrders: [
      {
        id: "lab-441",
        testCode: "ECG-12",
        testName: "12-Lead Resting ECG",
        orderedBy: "Dr. Ananya Mehta",
        orderedDate: "2026-11-12",
        status: "REPORT_READY",
        fee: 400,
        isPaid: true,
        verifiedBy: "Lab Tech Arjun Patel",
        verifiedAt: "2026-11-12 10:45 AM",
        findings: [
          {
            metric: "Rhythm",
            value: "Controlled Sinus Rhythm",
            range: "60 – 100 bpm",
            flag: "Normal",
          },
          {
            metric: "QTc Interval",
            value: "418 ms",
            range: "< 460 ms",
            flag: "Normal",
          },
        ],
        summary: "No acute ischemic changes; normal sinus rhythm restored.",
      },
    ],
    prescriptions: [
      {
        id: "rx-255",
        issuedDate: "2026-11-12",
        doctorName: "Dr. Ananya Mehta",
        department: "Cardiology",
        diagnosis: "Paroxysmal Atrial Fibrillation",
        validUntil: "2027-02-12",
        maxRefills: 3,
        refillsUsed: 1,
        status: "ACTIVE",
        dispenseStatus: "REFILL_QUEUED",
        refillRequestedAt: "2026-12-09 09:40 AM",
        items: [
          {
            name: "Bisoprolol 2.5 mg",
            dosage: "1 Tablet",
            frequency: "Once daily in the morning",
            duration: "30 Days",
          },
        ],
      },
    ],
    invoices: [
      {
        id: "INV-2026-P412",
        date: "2026-12-09",
        category: "PHARMACY",
        description: "Direct Pharmacy Refill Request — Paroxysmal Atrial Fibrillation",
        amount: 420,
        status: "UNPAID",
        counter: "Pharmacy POS Counter",
        linkedRxId: "rx-255",
        isRefill: true,
      },
    ],
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0289",
      fullName: "Harish Menon",
      phone: "+91 98332 19044",
      email: "harish.menon@example.com",
      dob: "1976-01-27",
      gender: "Male",
      bloodGroup: "B-",
      allergies: "None listed",
      emergencyContact: "Neha Menon (+91 98332 66112)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-219",
        doctorId: "doc-rao",
        doctorName: "Dr. Raghavendra Rao",
        departmentId: "general-medicine",
        departmentName: "General & Internal Medicine",
        room: "Room 102",
        date: "2026-10-28",
        time: "10:00 AM",
        visitType: "SCHEDULED",
        status: "COMPLETED",
        token: "GEN-014",
        chiefComplaint: "Annual metabolic screening & thyroid fatigue review",
        diagnosis: "Subclinical Hypothyroidism & Mild Mixed Dyslipidemia",
        clinicalNotes:
          "Ordered baseline TSH and lipid panel; lifestyle diet + bedtime statin started.",
        recommendations: [
          "Repeat fasting lipids & TSH in 12 weeks.",
          "30 minutes aerobic exercise 5 days/week.",
        ],
        followUpNote: "Review quarterly metabolic panel",
        fee: 500,
        consultationPaid: true,
      },
    ],
    liveQueue: null,
    vitalsHistory: [
      {
        id: "vit-159",
        date: "2026-10-28 09:45 AM",
        visitRef: "GEN-014",
        nurseName: "Nurse Deepa Krishnan",
        bp: "124/80 mmHg",
        heartRate: "72 bpm",
        tempC: "36.8 °C",
        spo2: "99%",
        weightKg: "77 kg",
        painScore: "0 / 10",
        notes: "Vitals stable for annual health workup.",
      },
    ],
    labOrders: [
      {
        id: "lab-418",
        testCode: "LIP-04",
        testName: "Fasting Lipid Profile & HbA1c",
        orderedBy: "Dr. Ananya Mehta",
        orderedDate: "2026-10-28",
        status: "REPORT_READY",
        fee: 950,
        isPaid: true,
        verifiedBy: "Lab Tech Arjun Patel",
        verifiedAt: "2026-10-28 12:30 PM",
        findings: [
          {
            metric: "LDL Cholesterol",
            value: "148 mg/dL",
            range: "< 100 mg/dL",
            flag: "High",
          },
          {
            metric: "HbA1c",
            value: "5.6%",
            range: "< 5.7%",
            flag: "Normal",
          },
        ],
        summary: "Borderline elevated LDL; preventive lipid lowering advised.",
      },
    ],
    prescriptions: [
      {
        id: "rx-240",
        issuedDate: "2026-10-28",
        doctorName: "Dr. Ananya Mehta",
        department: "Cardiology",
        diagnosis: "Mild Mixed Dyslipidemia",
        validUntil: "2027-01-28",
        maxRefills: 2,
        refillsUsed: 0,
        status: "ACTIVE",
        dispenseStatus: "PENDING_DISPENSE",
        items: [
          {
            name: "Rosuvastatin 10 mg",
            dosage: "1 Tablet",
            frequency: "Once daily at bedtime",
            duration: "30 Days",
          },
        ],
      },
    ],
    invoices: [
      {
        id: "INV-2026-P410",
        date: "2026-12-09",
        category: "PHARMACY",
        description: "Prescription Medicines (Rosuvastatin 10 mg — Dr. Ananya Mehta)",
        amount: 240,
        status: "UNPAID",
        counter: "Pharmacy POS Counter",
        linkedRxId: "rx-240",
      },
    ],
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0504",
      fullName: "Rohan Deshmukh",
      phone: "+91 98210 66213",
      email: "rohan.deshmukh@example.com",
      dob: "1992-05-09",
      gender: "Male",
      bloodGroup: "AB+",
      allergies: "None listed",
      emergencyContact: "Pooja Deshmukh (+91 98210 77812)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-303",
        doctorId: "doc-kapoor",
        doctorName: "Dr. Vikram Kapoor",
        departmentId: "orthopedics",
        departmentName: "Orthopedics & Joint Care",
        room: "Room 118",
        date: "2026-12-09",
        time: "10:32 AM",
        visitType: "SCHEDULED",
        status: "CHECKED_IN",
        token: "ORTH-009",
        chiefComplaint: "Twisted right ankle after morning stairs slip, moderate swelling",
        fee: 700,
        consultationPaid: true,
      },
    ],
    liveQueue: {
      token: "ORTH-009",
      departmentName: "Orthopedics & Joint Care",
      doctorName: "Dr. Vikram Kapoor",
      room: "Room 118",
      priority: "PENDING",
      stage: "Waiting at Nurse Triage Desk",
      patientsAhead: 1,
      estimatedWaitMinutes: 11,
      checkedInAt: "10:32 AM",
    },
    vitalsHistory: [],
    labOrders: [
      {
        id: "lab-509",
        testCode: "XRY-01",
        testName: "Digital X-Ray (Chest / Orthopedic)",
        orderedBy: "Dr. Vikram Kapoor",
        orderedDate: "2026-12-09",
        status: "READY_FOR_SAMPLE",
        fee: 700,
        isPaid: true,
        verifiedBy: null,
        verifiedAt: null,
        findings: [],
        summary: "Fee settled at Reception. Patient ready for right ankle X-ray imaging.",
      },
    ],
    prescriptions: [
      {
        id: "rx-296",
        issuedDate: "2026-12-09",
        doctorName: "Dr. Vikram Kapoor",
        department: "Orthopedics & Joint Care",
        diagnosis: "Acute Ankle Sprain — Analgesia & Gastro Cover",
        validUntil: "2026-12-23",
        maxRefills: 0,
        refillsUsed: 0,
        status: "ACTIVE",
        dispenseStatus: "READY_TO_DISPENSE",
        dispensedBy: null,
        dispensedAt: null,
        items: [
          {
            name: "Ibuprofen 400 mg",
            dosage: "1 Tablet",
            frequency: "Twice daily after meals for pain/swelling",
            duration: "7 Days",
          },
          {
            name: "Pantoprazole 40 mg",
            dosage: "1 Capsule",
            frequency: "Once daily before breakfast",
            duration: "14 Days",
          },
        ],
      },
    ],
    invoices: [
      {
        id: "INV-2026-P421",
        date: "2026-12-09",
        category: "PHARMACY",
        description: "Prescription Medicines (Ibuprofen 400 mg, Pantoprazole 40 mg)",
        amount: 290,
        status: "PAID",
        counter: "Pharmacy POS",
        paidMethod: "Cash",
        linkedRxId: "rx-296",
      },
    ],
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0519",
      fullName: "Vivaan Kulkarni",
      phone: "+91 98604 33120",
      email: "vivaan.parent@example.com",
      dob: "2019-07-14",
      gender: "Male",
      bloodGroup: "O+",
      allergies: "Peanuts",
      emergencyContact: "Aditi Kulkarni (+91 98604 33120)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-304",
        doctorId: "doc-nair",
        doctorName: "Dr. Priya Nair",
        departmentId: "pediatrics",
        departmentName: "Pediatrics & Child Care",
        room: "Room 131",
        date: "2026-12-09",
        time: "10:36 AM",
        visitType: "SCHEDULED",
        status: "CHECKED_IN",
        token: "PED-011",
        chiefComplaint: "Dry cough & wheeze review after nebulization",
        fee: 600,
        consultationPaid: true,
      },
    ],
    liveQueue: {
      token: "PED-011",
      departmentName: "Pediatrics & Child Care",
      doctorName: "Dr. Priya Nair",
      room: "Room 131",
      priority: "PENDING",
      stage: "Waiting at Nurse Triage Desk",
      patientsAhead: 1,
      estimatedWaitMinutes: 8,
      checkedInAt: "10:36 AM",
    },
    vitalsHistory: [],
    labOrders: [
      {
        id: "lab-510",
        testCode: "CBC-01",
        testName: "Complete Blood Count (CBC)",
        orderedBy: "Dr. Priya Nair",
        orderedDate: "2026-12-09",
        status: "SAMPLE_COLLECTED",
        fee: 450,
        isPaid: true,
        sampleBarcode: "SMP-519-01",
        sampleCollectedBy: "Lab Tech Neha Verma",
        sampleCollectedAt: "2026-12-09 10:28 AM",
        verifiedBy: null,
        verifiedAt: null,
        findings: [],
        summary: "Pediatric EDTA sample barcoded (SMP-519-01). Running 5-part differential cell counter.",
      },
    ],
    prescriptions: [
      {
        id: "rx-294",
        issuedDate: "2026-12-09",
        doctorName: "Dr. Priya Nair",
        department: "Pediatrics & Child Care",
        diagnosis: "Reactive Airway & Bacterial Bronchitis Cover",
        validUntil: "2026-12-19",
        maxRefills: 0,
        refillsUsed: 0,
        status: "ACTIVE",
        dispenseStatus: "PENDING_DISPENSE",
        dispensedBy: null,
        dispensedAt: null,
        items: [
          {
            name: "Amoxicillin-Clavulanate 625 mg",
            dosage: "1 Tablet",
            frequency: "Twice daily after food",
            duration: "5 Days",
          },
          {
            name: "Salbutamol Nebulizer Solution 2.5 mg",
            dosage: "1 Respule",
            frequency: "Nebulize every 8 hours as needed",
            duration: "7 Days",
          },
        ],
      },
    ],
    invoices: [
      {
        id: "INV-2026-P418",
        date: "2026-12-09",
        category: "PHARMACY",
        description: "Prescription Medicines (Amoxicillin-Clavulanate, Salbutamol)",
        amount: 470,
        status: "UNPAID",
        counter: "Pharmacy POS Counter",
        linkedRxId: "rx-294",
      },
    ],
  },
  {
    password: DEFAULT_PATIENT_LOGIN.password,
    patient: {
      mrn: "MRN-2026-0531",
      fullName: "Kiran Verma",
      phone: "+91 98990 14250",
      email: "kiran.verma@example.com",
      dob: "1985-02-19",
      gender: "Male",
      bloodGroup: "B+",
      allergies: "None listed",
      emergencyContact: "Swati Verma (+91 98990 88770)",
      hasEmergencyDebt: false,
    },
    appointments: [
      {
        id: "apt-305",
        doctorId: null,
        doctorName: "Triage Nurse Will Assign",
        departmentId: null,
        departmentName: "General Symptom Triage",
        room: "Triage Desk A",
        needsDoctorAssignment: true,
        date: "2026-12-09",
        time: "10:40 AM",
        visitType: "TRIAGE_ASSESSMENT",
        status: "CHECKED_IN",
        token: "TRI-004",
        chiefComplaint: "Dull upper abdominal & left rib pain; unsure which department",
        fee: 500,
        consultationPaid: false,
      },
    ],
    liveQueue: null,
    vitalsHistory: [],
    labOrders: [
      {
        id: "lab-511",
        testCode: "ECG-12",
        testName: "12-Lead Resting ECG",
        orderedBy: "Dr. Raghavendra Rao",
        orderedDate: "2026-12-09",
        status: "SAMPLE_COLLECTED",
        fee: 400,
        isPaid: true,
        sampleBarcode: "SMP-531-01",
        sampleCollectedBy: "Lab Tech Arjun Patel",
        sampleCollectedAt: "2026-12-09 10:42 AM",
        verifiedBy: null,
        verifiedAt: null,
        findings: [],
        summary: "12-lead resting ECG strip acquired (SMP-531-01). Awaiting rate, rhythm, and QTc verification.",
      },
    ],
    prescriptions: [],
    invoices: [],
  },
];

export const INITIAL_HOSPITAL_QUEUE = [
  {
    id: "q-102",
    appointmentId: "apt-205",
    token: "GEN-022",
    patientMrn: "MRN-2026-0495",
    patientName: "Divya Subramanian",
    ageGender: "29 yrs • Female",
    bloodGroup: "A+",
    departmentId: "general-medicine",
    departmentName: "General & Internal Medicine",
    doctorId: "doc-rao",
    doctorName: "Dr. Raghavendra Rao",
    room: "Room 102",
    priority: "PENDING",
    triageStatus: "AWAITING_TRIAGE",
    stage: "Waiting at Nurse Triage Desk",
    chiefComplaint: "High fever since yesterday evening with body ache & chills",
    allergies: "Sulfa drugs",
    checkedInAt: "10:25 AM",
    waitMinutes: 14,
    latestVitals: null,
  },
  {
    id: "q-103",
    appointmentId: "apt-303",
    token: "ORTH-009",
    patientMrn: "MRN-2026-0504",
    patientName: "Rohan Deshmukh",
    ageGender: "34 yrs • Male",
    bloodGroup: "AB+",
    departmentId: "orthopedics",
    departmentName: "Orthopedics & Joint Care",
    doctorId: "doc-kapoor",
    doctorName: "Dr. Vikram Kapoor",
    room: "Room 118",
    priority: "PENDING",
    triageStatus: "AWAITING_TRIAGE",
    stage: "Waiting at Nurse Triage Desk",
    chiefComplaint: "Twisted right ankle after morning stairs slip, moderate swelling",
    allergies: "None listed",
    checkedInAt: "10:32 AM",
    waitMinutes: 11,
    latestVitals: null,
  },
  {
    id: "q-104",
    appointmentId: "apt-304",
    token: "PED-011",
    patientMrn: "MRN-2026-0519",
    patientName: "Vivaan Kulkarni",
    ageGender: "7 yrs • Male",
    bloodGroup: "O+",
    departmentId: "pediatrics",
    departmentName: "Pediatrics & Child Care",
    doctorId: "doc-nair",
    doctorName: "Dr. Priya Nair",
    room: "Room 131",
    priority: "PENDING",
    triageStatus: "AWAITING_TRIAGE",
    stage: "Waiting at Nurse Triage Desk",
    chiefComplaint: "Dry cough & wheeze review after nebulization",
    allergies: "Peanuts",
    checkedInAt: "10:36 AM",
    waitMinutes: 8,
    latestVitals: null,
  },
  {
    id: "q-107",
    appointmentId: "apt-305",
    token: "TRI-004",
    patientMrn: "MRN-2026-0531",
    patientName: "Kiran Verma",
    ageGender: "41 yrs • Male",
    bloodGroup: "B+",
    departmentId: null,
    departmentName: "Unassigned / Symptom Triage",
    doctorId: null,
    doctorName: "Pending Nurse Assignment",
    room: "Triage Desk A",
    needsDoctorAssignment: true,
    priority: "PENDING",
    triageStatus: "AWAITING_TRIAGE",
    stage: "Awaiting Vitals & Specialist Assignment",
    chiefComplaint:
      "Dull upper abdominal & left rib pain; unsure which department",
    allergies: "None listed",
    checkedInAt: "10:40 AM",
    waitMinutes: 10,
    latestVitals: null,
  },
  {
    id: "q-101",
    appointmentId: "apt-301",
    token: "EMER-003",
    patientMrn: "MRN-2026-0391",
    patientName: "Suresh Nair",
    ageGender: "58 yrs • Male",
    bloodGroup: "B+",
    departmentId: "cardiology",
    departmentName: "Cardiology & Heart Care",
    doctorId: "doc-mehta",
    doctorName: "Dr. Ananya Mehta",
    room: "Room 204",
    priority: "EMERGENCY",
    triageStatus: "READY_FOR_DOCTOR",
    stage: "Priority Care • Room 204 Next",
    chiefComplaint: "Acute retrosternal chest discomfort & diaphoresis",
    allergies: "Aspirin",
    checkedInAt: "10:04 AM",
    waitMinutes: 2,
    latestVitals: {
      id: "vit-201",
      date: "2026-12-09 10:06 AM",
      visitRef: "EMER-003",
      nurseName: "Nurse Kavya Menon",
      bp: "162/98 mmHg",
      heartRate: "108 bpm",
      tempC: "36.9 °C",
      spo2: "93%",
      weightKg: "79 kg",
      painScore: "8 / 10",
      notes: "Diaphoretic, oxygen support started. Immediate cardiac priority.",
    },
  },
  {
    id: "q-105",
    appointmentId: "apt-101",
    token: "CARD-014",
    patientMrn: "MRN-2026-0418",
    patientName: "Aarav Sharma",
    ageGender: "32 yrs • Male",
    bloodGroup: "O+",
    departmentId: "cardiology",
    departmentName: "Cardiology & Heart Care",
    doctorId: "doc-mehta",
    doctorName: "Dr. Ananya Mehta",
    room: "Room 204",
    priority: "URGENT",
    triageStatus: "READY_FOR_DOCTOR",
    stage: "Triage Vitals Logged • Next for Doctor",
    chiefComplaint: "Routine blood pressure follow-up & mild chest tightness",
    allergies: "Penicillin, Dust Mites",
    checkedInAt: "10:12 AM",
    waitMinutes: 9,
    latestVitals: INITIAL_VITALS_HISTORY[0],
  },
  {
    id: "q-106",
    appointmentId: "apt-302",
    token: "GEN-021",
    patientMrn: "MRN-2026-0477",
    patientName: "Lakshmi Narayanan",
    ageGender: "46 yrs • Female",
    bloodGroup: "O-",
    departmentId: "general-medicine",
    departmentName: "General & Internal Medicine",
    doctorId: "doc-rao",
    doctorName: "Dr. Raghavendra Rao",
    room: "Room 102",
    priority: "URGENT",
    triageStatus: "IN_CONSULTATION",
    stage: "Room 102 • Consulting",
    chiefComplaint: "Persistent fasting hyperglycemia & dizziness",
    allergies: "Latex",
    checkedInAt: "09:58 AM",
    waitMinutes: 6,
    latestVitals: {
      id: "vit-199",
      date: "2026-12-09 10:02 AM",
      visitRef: "GEN-021",
      nurseName: "Nurse Deepa Krishnan",
      bp: "144/90 mmHg",
      heartRate: "92 bpm",
      tempC: "36.6 °C",
      spo2: "98%",
      weightKg: "68 kg",
      painScore: "2 / 10",
      notes: "Random CBG 264 mg/dL flagged to Dr. Rao.",
    },
  },
];

export const INITIAL_TRIAGE_LOG = [
  {
    id: "tlog-201",
    patientMrn: "MRN-2026-0391",
    patientName: "Suresh Nair",
    token: "EMER-003",
    departmentName: "Cardiology & Heart Care",
    doctorName: "Dr. Ananya Mehta",
    priority: "EMERGENCY",
    allergies: "Aspirin",
    recordedAt: "2026-12-09 10:06 AM",
    nurseName: "Nurse Kavya Menon",
    bp: "162/98 mmHg",
    heartRate: "108 bpm",
    tempC: "36.9 °C",
    spo2: "93%",
    weightKg: "79 kg",
    painScore: "8 / 10",
    notes: "Diaphoretic, oxygen support started. Immediate cardiac priority.",
  },
  {
    id: "tlog-202",
    patientMrn: "MRN-2026-0418",
    patientName: "Aarav Sharma",
    token: "CARD-014",
    departmentName: "Cardiology & Heart Care",
    doctorName: "Dr. Ananya Mehta",
    priority: "URGENT",
    allergies: "Penicillin, Dust Mites",
    recordedAt: "2026-12-08 10:18 AM",
    nurseName: "Nurse Kavya Menon",
    bp: "128/82 mmHg",
    heartRate: "78 bpm",
    tempC: "36.8 °C",
    spo2: "99%",
    weightKg: "72 kg",
    painScore: "2 / 10",
    notes: "Alert, mild exertional tightness reported. Routed as Urgent.",
  },
  {
    id: "tlog-199",
    patientMrn: "MRN-2026-0477",
    patientName: "Lakshmi Narayanan",
    token: "GEN-021",
    departmentName: "General & Internal Medicine",
    doctorName: "Dr. Raghavendra Rao",
    priority: "URGENT",
    allergies: "Latex",
    recordedAt: "2026-12-09 10:02 AM",
    nurseName: "Nurse Deepa Krishnan",
    bp: "144/90 mmHg",
    heartRate: "92 bpm",
    tempC: "36.6 °C",
    spo2: "98%",
    weightKg: "68 kg",
    painScore: "2 / 10",
    notes: "Random CBG 264 mg/dL flagged to Dr. Rao.",
  },
];

export const INITIAL_DOCTOR_CONSULTATIONS = [
  {
    id: "cons-194",
    appointmentId: "apt-094",
    token: "GEN-009",
    patientMrn: "MRN-2026-0418",
    patientName: "Aarav Sharma",
    doctorId: "doc-rao",
    doctorName: "Dr. Raghavendra Rao",
    departmentName: "General & Internal Medicine",
    room: "Room 102",
    completedAt: "2026-11-18 11:10 AM",
    diagnosis: "Mild upper respiratory viral recovery; adequate hydration advised",
    clinicalNotes:
      "Lungs clear on auscultation. Continue antipyretics SOS and repeat CBC if fever returns.",
    recommendations: [
      "Drink 2.5–3 L of fluids daily (warm water, ORS, clear soups) until fever settles.",
      "Monitor body temperature every 8 hours; return to OPD if fever persists beyond 3 days.",
    ],
    followUpNote: "Repeat visit only if fever recurs after 5 days",
    medicines: [
      {
        name: "Paracetamol 650 mg",
        dosage: "1 Tablet",
        frequency: "SOS every 6–8 hours for fever",
        duration: "5 Days",
      },
    ],
    orderedLabs: ["Complete Blood Count (CBC)"],
  },
  {
    id: "cons-181",
    appointmentId: "apt-081",
    token: "CARD-004",
    patientMrn: "MRN-2026-0418",
    patientName: "Aarav Sharma",
    doctorId: "doc-mehta",
    doctorName: "Dr. Ananya Mehta",
    departmentName: "Cardiology & Heart Care",
    room: "Room 204",
    completedAt: "2026-10-10 11:28 AM",
    diagnosis:
      "Stage 1 Essential Hypertension — lifestyle modification & baseline statin initiated",
    clinicalNotes:
      "12-lead ECG normal sinus rhythm. Reviewed home BP diary; start low-dose daily regimen and recheck fasting lipids in 8 weeks.",
    recommendations: [
      "Keep daily dietary sodium under 2g and avoid processed or high-salt snacks.",
      "Do 30 minutes of brisk walking at least 5 days per week.",
    ],
    followUpNote: "Follow-up cardiology review scheduled for Dec 08, 2026",
    medicines: [
      {
        name: "Amlodipine 5 mg",
        dosage: "1 Tablet",
        frequency: "Once daily after breakfast",
        duration: "30 Days",
      },
      {
        name: "Atorvastatin 10 mg",
        dosage: "1 Tablet",
        frequency: "Once daily at bedtime",
        duration: "30 Days",
      },
    ],
    orderedLabs: [],
  },
];

export function loadInitialConsultations() {
  const stored = safeReadStorage(CONSULTATIONS_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return INITIAL_DOCTOR_CONSULTATIONS;
}

export function loadInitialAccounts() {
  const stored = safeReadStorage(ACCOUNTS_STORAGE_KEY, null);
  if (
    Array.isArray(stored) &&
    stored.length > 0 &&
    stored.every((acc) => acc?.patient?.mrn && typeof acc.password === "string")
  ) {
    return stored;
  }
  return INITIAL_PATIENT_ACCOUNTS;
}

export function loadInitialQueue() {
  const stored = safeReadStorage(QUEUE_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored.map((item) =>
      item.triageStatus === "AWAITING_TRIAGE" && !item.priority
        ? { ...item, priority: "PENDING" }
        : item,
    );
  }
  return INITIAL_HOSPITAL_QUEUE;
}

export function loadInitialTriageLog() {
  const stored = safeReadStorage(TRIAGE_LOG_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return INITIAL_TRIAGE_LOG;
}

export function loadInitialSession(accounts) {
  const stored = safeReadStorage(SESSION_STORAGE_KEY, null);
  if (
    stored?.isAuthenticated &&
    stored.role === "patient" &&
    accounts.some((acc) => acc.patient.mrn === stored.activeMrn)
  ) {
    return stored;
  }
  if (
    stored?.isAuthenticated &&
    stored.role &&
    stored.role !== "patient" &&
    STAFF_ACCOUNTS.some(
      (staff) => staff.staffId === stored.staffId && staff.role === stored.role,
    )
  ) {
    return stored;
  }
  return { isAuthenticated: false, role: null, activeMrn: null, staffId: null };
}

const QUEUE_PRIORITY_RANK = {
  EMERGENCY: 0,
  URGENT: 1,
  STANDARD: 2,
  FOLLOW_UP: 3,
  PENDING: 4,
};

/**
 * Sorts a doctor's room queue with active consultations first, awaiting triage last,
 * and priority + "Next for Doctor" handoff tiebreakers in between.
 */
export function sortDoctorQueue(queue = []) {
  return [...queue].sort((a, b) => {
    if (
      a.triageStatus === "IN_CONSULTATION" &&
      b.triageStatus !== "IN_CONSULTATION"
    ) {
      return -1;
    }
    if (
      b.triageStatus === "IN_CONSULTATION" &&
      a.triageStatus !== "IN_CONSULTATION"
    ) {
      return 1;
    }
    if (
      a.triageStatus === "AWAITING_TRIAGE" &&
      b.triageStatus !== "AWAITING_TRIAGE"
    ) {
      return 1;
    }
    if (
      b.triageStatus === "AWAITING_TRIAGE" &&
      a.triageStatus !== "AWAITING_TRIAGE"
    ) {
      return -1;
    }
    const prioDiff =
      (QUEUE_PRIORITY_RANK[a.priority] ?? 9) -
      (QUEUE_PRIORITY_RANK[b.priority] ?? 9);
    if (prioDiff !== 0) return prioDiff;

    const aNext = Boolean(a.stage && a.stage.startsWith("Next for Doctor"));
    const bNext = Boolean(b.stage && b.stage.startsWith("Next for Doctor"));
    if (aNext !== bNext) return aNext ? -1 : 1;
    return 0;
  });
}

/**
 * Parses a 12-hour clock label (e.g. "10:30 AM") into minutes since midnight.
 */
export function parseClockMinutes(timeStr) {
  const match = String(timeStr || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const mins = Number(match[2]);
  if (hours < 1 || hours > 12 || mins < 0 || mins > 59) return null;

  const period = match[3].toUpperCase();
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + mins;
}

/**
 * Formats minutes since midnight cleanly as "HH:MM AM/PM".
 */
export function formatClockMinutes(totalMins) {
  const wrapped = ((Number(totalMins) || 0) % (24 * 60) + 24 * 60) % (24 * 60);
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

/**
 * Shifts a 12-hour clock label (e.g. "10:30 AM") by positive integer minutes.
 */
export function addMinutesToTimeString(timeStr, offsetMinutes) {
  const offset = Number(offsetMinutes) || 0;
  const baseMins = parseClockMinutes(timeStr);
  if (baseMins === null || offset <= 0) return timeStr || "Now";
  return formatClockMinutes(baseMins + offset);
}

/**
 * Normalizes stored delay state for a single doctor.
 */
export function getDoctorScheduleStatus(doctorDelays = {}, doctorId) {
  const raw = doctorId ? doctorDelays?.[doctorId] : null;
  const status = raw?.status || "ON_TIME";
  const delayMinutes =
    status === "ON_TIME" ? 0 : Math.max(0, Number(raw?.delayMinutes) || 0);
  return {
    doctorId: doctorId || null,
    status,
    delayMinutes,
    reason: raw?.reason || "",
    updatedAt: raw?.updatedAt || null,
    updatedBy: raw?.updatedBy || null,
    isDelayed: delayMinutes > 0 || status === "PAUSED",
  };
}

/**
 * Computes real-time queue position, estimated wait minutes, and target call time
 * combining patients ahead in the doctor's room queue with live doctor delay status.
 */
export function computeQueueWaitMetrics({ entry, hospitalQueue = [], doctorDelays = {} }) {
  const delayInfo = getDoctorScheduleStatus(doctorDelays, entry.doctorId);
  const activeDelay =
    delayInfo.status === "PAUSED"
      ? Math.max(delayInfo.delayMinutes, 20)
      : delayInfo.delayMinutes;

  if (entry.triageStatus === "IN_CONSULTATION") {
    return {
      patientsAhead: 0,
      waitMinutes: 0,
      doctorDelayMinutes: delayInfo.delayMinutes,
      doctorDelayReason: delayInfo.reason,
      doctorStatus: delayInfo.status,
      expectedCallTime: entry.checkedInAt || "Now",
    };
  }

  let patientsAhead = 0;
  let waitMinutes = 10;

  if (!entry.doctorId) {
    const unassignedAwaiting = hospitalQueue.filter(
      (q) => q.triageStatus === "AWAITING_TRIAGE" && !q.doctorId,
    );
    const idx = Math.max(
      0,
      unassignedAwaiting.findIndex((q) => q.id === entry.id),
    );
    patientsAhead = idx;
    waitMinutes = 8 + idx * 5;
  } else {
    const docQueue = sortDoctorQueue(
      hospitalQueue.filter((q) => q.doctorId === entry.doctorId),
    );
    const inConsultCount = docQueue.filter(
      (q) => q.triageStatus === "IN_CONSULTATION",
    ).length;
    const readyList = docQueue.filter(
      (q) => q.triageStatus === "READY_FOR_DOCTOR",
    );
    const awaitingList = docQueue.filter(
      (q) => q.triageStatus === "AWAITING_TRIAGE",
    );

    if (entry.triageStatus === "READY_FOR_DOCTOR") {
      const readyIdx = Math.max(
        0,
        readyList.findIndex((q) => q.id === entry.id),
      );
      patientsAhead = inConsultCount + readyIdx;
      if (entry.priority === "EMERGENCY") {
        waitMinutes = Math.max(2, inConsultCount * 3);
      } else {
        waitMinutes = Math.max(
          4,
          inConsultCount * 8 +
            readyIdx * AVG_CONSULT_MINUTES +
            (readyIdx === 0 ? 4 : 6) +
            activeDelay,
        );
      }
    } else {
      const triageIdx = Math.max(
        0,
        awaitingList.findIndex((q) => q.id === entry.id),
      );
      patientsAhead = inConsultCount + readyList.length + triageIdx;
      waitMinutes = Math.max(
        8,
        inConsultCount * 8 +
          readyList.length * AVG_CONSULT_MINUTES +
          6 +
          triageIdx * 5 +
          activeDelay,
      );
    }
  }

  return {
    patientsAhead,
    waitMinutes,
    doctorDelayMinutes: delayInfo.delayMinutes,
    doctorDelayReason: delayInfo.reason,
    doctorStatus: delayInfo.status,
    expectedCallTime: addMinutesToTimeString(
      entry.checkedInAt || "10:30 AM",
      waitMinutes,
    ),
  };
}

/**
 * Summarizes live doctor workload, next available wait estimate, and schedule status.
 */
export function computeDoctorLoadSummary({
  doctorId,
  hospitalQueue = [],
  doctorDelays = {},
  getDoctorSlots,
}) {
  const queueItems = hospitalQueue.filter((q) => q.doctorId === doctorId);
  const inConsultationCount = queueItems.filter(
    (q) => q.triageStatus === "IN_CONSULTATION",
  ).length;
  const readyCount = queueItems.filter(
    (q) => q.triageStatus === "READY_FOR_DOCTOR",
  ).length;
  const delayInfo = getDoctorScheduleStatus(doctorDelays, doctorId);
  const openSlots = getDoctorSlots
    ? getDoctorSlots(doctorId).filter((s) => s.available).length
    : 0;
  const activeDelay =
    delayInfo.status === "PAUSED"
      ? Math.max(delayInfo.delayMinutes, 20)
      : delayInfo.delayMinutes;
  const estNextWaitMinutes =
    inConsultationCount * 8 + readyCount * AVG_CONSULT_MINUTES + activeDelay;

  return {
    waitingCount: queueItems.length,
    inConsultation: inConsultationCount > 0,
    openSlots,
    delayInfo,
    estNextWaitMinutes,
  };
}
