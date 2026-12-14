import { hashPassword } from "./security.js";

const DEPARTMENTS_SEED = [
  {
    id: "cardiology",
    code: "CARD",
    name: "Cardiology & Heart Care",
    icon: "fa-solid fa-heart-pulse",
    wing: "Block A • Floor 2",
    fee: 800,
    waitMinutes: 14,
    doctorsCount: 3,
    description:
      "12-lead ECG evaluation, hypertension management, chest-pain rapid assessment, and preventive cardiac checkups.",
    commonServices: [
      "ECG Screening",
      "Blood Pressure Clinic",
      "Lipid Profile Review",
      "Cardiac Follow-Ups",
    ],
  },
  {
    id: "general-medicine",
    code: "GEN",
    name: "General & Internal Medicine",
    icon: "fa-solid fa-stethoscope",
    wing: "Block A • Ground Floor",
    fee: 500,
    waitMinutes: 18,
    doctorsCount: 5,
    description:
      "Comprehensive adult healthcare, fever and infection workups, diabetes management, and preventive health consultations.",
    commonServices: [
      "General Checkups",
      "Fever & Acute Care",
      "Diabetes & Thyroid Care",
      "Annual Health Screening",
    ],
  },
  {
    id: "orthopedics",
    code: "ORTH",
    name: "Orthopedics & Joint Care",
    icon: "fa-solid fa-bone",
    wing: "Block B • Floor 1",
    fee: 700,
    waitMinutes: 12,
    doctorsCount: 2,
    description:
      "Fracture treatment, sports injury care, spine and joint consultations, and coordinated X-ray diagnostics.",
    commonServices: [
      "Fracture & Trauma Care",
      "Joint & Spine Consults",
      "Sports Injury Rehab",
      "X-Ray Evaluation",
    ],
  },
  {
    id: "pediatrics",
    code: "PED",
    name: "Pediatrics & Child Care",
    icon: "fa-solid fa-child-reaching",
    wing: "Block C • Floor 1",
    fee: 600,
    waitMinutes: 10,
    doctorsCount: 3,
    description:
      "Compassionate infant, child, and adolescent care including vaccinations, growth monitoring, and acute illness visits.",
    commonServices: [
      "Child Wellness Visits",
      "Immunizations",
      "Pediatric Fever Care",
      "Growth & Nutrition",
    ],
  },
  {
    id: "dermatology",
    code: "DERM",
    name: "Dermatology & Skin Clinic",
    icon: "fa-solid fa-hand-holding-medical",
    wing: "Block B • Floor 2",
    fee: 650,
    waitMinutes: 15,
    doctorsCount: 2,
    description:
      "Evaluation and treatment for skin, hair, and allergy conditions with ongoing prescription support.",
    commonServices: [
      "Skin Consultations",
      "Allergy Care",
      "Eczema & Acne Treatment",
      "Follow-Up Refills",
    ],
  },
  {
    id: "diagnostics",
    code: "LAB",
    name: "Central Diagnostics & Lab",
    icon: "fa-solid fa-microscope",
    wing: "Block A • Diagnostic Wing",
    fee: 350,
    waitMinutes: 8,
    doctorsCount: 4,
    description:
      "Blood work, biochemistry panels, and routine diagnostics with printed paper reports and online chart access.",
    commonServices: [
      "Complete Blood Count",
      "Blood Sugar & Lipid Panels",
      "Sample Collection Desk",
      "Printed Paper Reports",
    ],
  },
];

const DEFAULT_SLOTS = [
  { time: "10:00 AM", available: true },
  { time: "10:30 AM", available: true },
  { time: "11:00 AM", available: true },
  { time: "11:30 AM", available: true },
];

const STAFF_SEED = [
  {
    staffId: "NUR-201",
    email: "kavya.menon@medaxis.hospital",
    password: "Nurse@123",
    name: "Nurse Kavya Menon",
    role: "nurse",
    department: "Emergency & OPD Triage Desk",
    shift: "Day Shift • 08:00 AM – 04:00 PM",
  },
  {
    staffId: "NUR-202",
    email: "deepa.krishnan@medaxis.hospital",
    password: "Nurse@123",
    name: "Nurse Deepa Krishnan",
    role: "nurse",
    department: "General OPD Triage Station B",
    shift: "Day Shift • 08:00 AM – 04:00 PM",
  },
  {
    staffId: "DOC-101",
    email: "ananya.mehta@medaxis.hospital",
    password: "Doctor@123",
    name: "Dr. Ananya Mehta",
    role: "doctor",
    doctorId: "doc-mehta",
    departmentId: "cardiology",
    department: "Cardiology & Heart Care",
    room: "Room 204",
    qualifications: "MD, DM (Cardiology)",
    fee: 800,
    shift: "OPD Shift • 09:00 AM – 04:00 PM",
    imageUrl: "/doctors/dr-mehta.jpg",
    specialization: "Senior Cardiologist",
    experience: "14 yrs exp.",
    casesServed: "4,800+ Cardiac Cases",
    languages: "English, Hindi",
    bio: "Specializes in preventive cardiology, hypertension, and rapid ECG chest-pain triage.",
  },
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
    qualifications: "MBBS, MD (Internal Medicine)",
    fee: 500,
    shift: "OPD Shift • 09:00 AM – 04:00 PM",
    imageUrl: "/doctors/dr-rao.jpg",
    specialization: "Chief Physician",
    experience: "18 yrs exp.",
    casesServed: "9,200+ OPD Consults",
    languages: "English, Telugu, Hindi",
    bio: "Focuses on acute febrile illnesses, diabetes care, and adult chronic disease management.",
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
    qualifications: "MS (Orthopedics)",
    fee: 700,
    shift: "OPD Shift • 10:00 AM – 05:00 PM",
    imageUrl: "/doctors/dr-kapoor.jpg",
    specialization: "Orthopedic Surgeon",
    experience: "12 yrs exp.",
    casesServed: "3,400+ Joint Procedures",
    languages: "English, Hindi, Punjabi",
    bio: "Experienced in sports trauma, fracture stabilization, and spine pain clinics.",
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
    qualifications: "MD (Pediatrics)",
    fee: 600,
    shift: "OPD Shift • 09:30 AM – 04:30 PM",
    imageUrl: "/doctors/dr-nair.jpg",
    specialization: "Lead Pediatrician",
    experience: "11 yrs exp.",
    casesServed: "5,100+ Child Visits",
    languages: "English, Malayalam, Hindi",
    bio: "Dedicated to newborn wellness, immunizations, and pediatric respiratory care.",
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
    qualifications: "MD (Dermatology)",
    fee: 650,
    shift: "OPD Shift • 10:00 AM – 05:00 PM",
    imageUrl: "/doctors/dr-kulkarni.jpg",
    specialization: "Consultant Dermatologist",
    experience: "9 yrs exp.",
    casesServed: "3,900+ Skin Consults",
    languages: "English, Marathi, Hindi",
    bio: "Treats eczema, allergies, acne, and chronic dermatological care plans.",
  },
  {
    staffId: "REC-301",
    email: "priya.desai@medaxis.hospital",
    password: "Desk@123",
    name: "Priya Desai",
    role: "receptionist",
    department: "Main Atrium Front Desk",
    shift: "Day Shift • 08:00 AM – 04:00 PM",
  },
  {
    staffId: "REC-302",
    email: "rohan.k@medaxis.hospital",
    password: "Desk@123",
    name: "Rohan Kulkarni",
    role: "receptionist",
    department: "Diagnostics & Outpatient Billing Desk",
    shift: "Day Shift • 08:00 AM – 04:00 PM",
  },
  {
    staffId: "LAB-401",
    email: "arjun.patel@medaxis.hospital",
    password: "Lab@123",
    name: "Lab Tech Arjun Patel",
    role: "lab",
    department: "Central Diagnostics & Biochemistry Wing",
    shift: "Day Shift • 07:30 AM – 03:30 PM",
  },
  {
    staffId: "LAB-402",
    email: "neha.verma@medaxis.hospital",
    password: "Lab@123",
    name: "Lab Tech Neha Verma",
    role: "lab",
    department: "Hematology & Sample Collection Bay",
    shift: "Morning Shift • 07:00 AM – 03:00 PM",
  },
  {
    staffId: "PHM-501",
    email: "meera.krishnan@medaxis.hospital",
    password: "Pharma@123",
    name: "Pharmacist Meera Krishnan",
    role: "pharmacist",
    department: "In-House Pharmacy & POS Dispensing",
    shift: "Day Shift • 08:00 AM – 04:00 PM",
  },
  {
    staffId: "PHM-502",
    email: "sanjay.nair@medaxis.hospital",
    password: "Pharma@123",
    name: "Pharmacist Sanjay Nair",
    role: "pharmacist",
    department: "Clinical Refill & Cold-Chain Store",
    shift: "Evening Shift • 02:00 PM – 10:00 PM",
  },
  {
    staffId: "ADM-601",
    email: "vikramaditya.rao@medaxis.hospital",
    password: "Admin@123",
    name: "Director Vikramaditya Rao",
    role: "admin",
    department: "Hospital Operations & Medical Superintendent",
    shift: "Executive Shift • 08:00 AM – 06:00 PM",
  },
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

const LAB_CATALOG_SEED = [
  ["CBC-01", "Complete Blood Count (CBC)", "Hematology", "EDTA Whole Blood", 450, "45 mins", "Hb 13.5–17.5 g/dL", "Hematology 5-Part Counter"],
  ["LIP-04", "Fasting Lipid Profile & HbA1c", "Biochemistry", "Venous Blood (Fasting)", 950, "2 hrs", "LDL < 100 mg/dL", "Biochemistry AutoAnalyzer"],
  ["ECG-12", "12-Lead Resting ECG", "Cardiology Lab", "Cardiac Lead Tracing", 400, "15 mins", "60–100 bpm Sinus", "12-Lead Digital ECG Console"],
  ["TROP-I", "High-Sensitivity Troponin-I", "Biochemistry STAT", "Serum STAT Marker", 1100, "30 mins", "< 14 ng/L", "STAT Cardiac Immunoassay"],
  ["CMP-02", "Liver & Kidney Metabolic Panel", "Biochemistry", "Serum Chemistry", 850, "90 mins", "Creatinine 0.7–1.3 mg/dL", "Biochemistry AutoAnalyzer"],
  ["TSH-01", "Thyroid Profile (TSH, Free T3/T4)", "Immunoassay", "Serum Immunoassay", 600, "2 hrs", "TSH 0.4–4.0 mIU/L", "Chemiluminescence Analyzer"],
  ["XRY-01", "Digital X-Ray (Chest / Orthopedic)", "Radiology", "Digital Radiology", 700, "30 mins", "Intact cortex", "Digital DR X-Ray Unit"],
];

const PHARMACY_STOCK_SEED = [
  ["MED-101", "Amlodipine 5 mg", "Cardiovascular", 180, 40, 120, "BATCH-AM09", "2027-08"],
  ["MED-102", "Atorvastatin 10 mg", "Lipid Lowering", 145, 35, 160, "BATCH-AT11", "2027-06"],
  ["MED-103", "Paracetamol 650 mg", "Analgesic", 320, 60, 45, "BATCH-PA04", "2028-01"],
  ["MED-104", "Metformin 500 mg SR", "Endocrine", 24, 30, 95, "BATCH-MT19", "2027-04"],
  ["MED-105", "Pantoprazole 40 mg", "Gastro", 190, 40, 110, "BATCH-PN07", "2027-10"],
  ["MED-110", "Aspirin 75 mg", "Antiplatelet", 140, 30, 60, "BATCH-AS12", "2027-09"],
  ["MED-114", "Azithromycin 500 mg", "Antibiotic", 0, 25, 190, "BATCH-AZ01", "2027-01"],
];

const PATIENTS_SEED = [
  {
    mrn: "MRN-2026-0418",
    fullName: "Aarav Sharma",
    phone: "+91 98765 43210",
    email: "aarav.sharma@example.com",
    dob: "1992-07-14",
    gender: "Male",
    bloodGroup: "O+",
    allergies: "Penicillin, Dust Mites",
    emergencyContact: "Priya Sharma (+91 98765 11223)",
    hasEmergencyDebt: false,
  },
  {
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
  {
    mrn: "MRN-2026-0504",
    fullName: "Rohan Deshmukh",
    phone: "+91 98111 22334",
    email: "rohan.d@example.com",
    dob: "1992-11-05",
    gender: "Male",
    bloodGroup: "AB+",
    allergies: "None listed",
    emergencyContact: "Meera Deshmukh (+91 98111 77889)",
    hasEmergencyDebt: false,
  },
  {
    mrn: "MRN-2026-0519",
    fullName: "Vivaan Kulkarni",
    phone: "+91 97650 44112",
    email: "vivaan.k@example.com",
    dob: "2019-02-20",
    gender: "Male",
    bloodGroup: "O+",
    allergies: "Peanuts",
    emergencyContact: "Snehal Kulkarni (+91 97650 99001)",
    hasEmergencyDebt: false,
  },
  {
    mrn: "MRN-2026-0391",
    fullName: "Suresh Nair",
    phone: "+91 98450 55667",
    email: "suresh.nair@example.com",
    dob: "1970-05-09",
    gender: "Male",
    bloodGroup: "B+",
    allergies: "Aspirin",
    emergencyContact: "Latha Nair (+91 98450 11220)",
    hasEmergencyDebt: false,
  },
  {
    mrn: "MRN-2026-0477",
    fullName: "Lakshmi Narayanan",
    phone: "+91 98940 77881",
    email: "lakshmi.n@example.com",
    dob: "1981-09-23",
    gender: "Female",
    bloodGroup: "A-",
    allergies: "None listed",
    emergencyContact: "Ravi Narayanan (+91 98940 12345)",
    hasEmergencyDebt: false,
  },
  {
    mrn: "MRN-2026-0531",
    fullName: "Harish Menon",
    phone: "+91 98230 66778",
    email: "harish.menon@example.com",
    dob: "1987-01-12",
    gender: "Male",
    bloodGroup: "O+",
    allergies: "None listed",
    emergencyContact: "Anitha Menon (+91 98230 11122)",
    hasEmergencyDebt: false,
  },
];

/**
 * Seeds the SQLite database idempotently if empty.
 */
export function seedDatabase(db) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM departments").get();
  if (row.count > 0) return;

  db.exec("BEGIN");
  try {
    const insertDept = db.prepare(`
      INSERT INTO departments (id, code, name, icon, wing, fee, wait_minutes, doctors_count, description, common_services_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of DEPARTMENTS_SEED) {
      insertDept.run(
        d.id,
        d.code,
        d.name,
        d.icon,
        d.wing,
        d.fee,
        d.waitMinutes,
        d.doctorsCount,
        d.description,
        JSON.stringify(d.commonServices),
      );
    }

    const insertStaff = db.prepare(`
      INSERT INTO staff_accounts (
        staff_id, email, password_hash, name, role, department, department_id,
        doctor_id, room, qualifications, fee, shift, active, image_url,
        specialization, experience, cases_served, languages, bio, default_slots_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of STAFF_SEED) {
      insertStaff.run(
        s.staffId,
        s.email,
        hashPassword(s.password),
        s.name,
        s.role,
        s.department,
        s.departmentId || null,
        s.doctorId || null,
        s.room || null,
        s.qualifications || null,
        s.fee || null,
        s.shift,
        s.imageUrl || null,
        s.specialization || null,
        s.experience || null,
        s.casesServed || null,
        s.languages || null,
        s.bio || null,
        s.role === "doctor" ? JSON.stringify(DEFAULT_SLOTS) : "[]",
      );
    }

    const insertCatalog = db.prepare(`
      INSERT INTO lab_catalog (code, name, department, sample_type, fee, turnaround, reference_range, analyzer_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of LAB_CATALOG_SEED) {
      insertCatalog.run(...item);
    }

    const insertStock = db.prepare(`
      INSERT INTO pharmacy_stock (code, name, category, stock_units, reorder_level, unit_price, batch_no, expiry_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const med of PHARMACY_STOCK_SEED) {
      insertStock.run(...med);
    }

    const defaultPatientHash = hashPassword("Patient@123");
    const insertPatient = db.prepare(`
      INSERT INTO patients (mrn, full_name, phone, email, password_hash, dob, gender, blood_group, allergies, emergency_contact, has_emergency_debt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of PATIENTS_SEED) {
      insertPatient.run(
        p.mrn,
        p.fullName,
        p.phone,
        p.email,
        defaultPatientHash,
        p.dob,
        p.gender,
        p.bloodGroup,
        p.allergies,
        p.emergencyContact,
        p.hasEmergencyDebt ? 1 : 0,
      );
    }

    // Seed core appointments
    const insertApt = db.prepare(`
      INSERT INTO appointments (id, patient_mrn, doctor_id, doctor_name, department_id, department_name, room, date, time, visit_type, status, token, chief_complaint, needs_doctor_assignment, fee, consultation_paid, doctor_notes, recommendations_json, follow_up_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertApt.run(
      "apt-101",
      "MRN-2026-0418",
      "doc-mehta",
      "Dr. Ananya Mehta",
      "cardiology",
      "Cardiology & Heart Care",
      "Room 204",
      "2026-12-09",
      "10:30 AM",
      "SCHEDULED",
      "CHECKED_IN",
      "CARD-014",
      "Blood pressure follow-up & ECG review",
      0,
      800,
      1,
      null,
      null,
      null,
    );
    insertApt.run(
      "apt-094",
      "MRN-2026-0418",
      "doc-rao",
      "Dr. Raghavendra Rao",
      "general-medicine",
      "General & Internal Medicine",
      "Room 102",
      "2026-11-18",
      "11:00 AM",
      "SCHEDULED",
      "COMPLETED",
      "GEN-009",
      "Seasonal viral fever & fatigue",
      0,
      500,
      1,
      "Lungs clear on auscultation. Continue antipyretics SOS and repeat CBC if fever returns.",
      JSON.stringify([
        "Drink 2.5–3 L of fluids daily until fever settles.",
        "Monitor temperature every 8 hours.",
      ]),
      "Repeat visit only if fever recurs after 5 days",
    );
    insertApt.run(
      "apt-205",
      "MRN-2026-0495",
      "doc-rao",
      "Dr. Raghavendra Rao",
      "general-medicine",
      "General & Internal Medicine",
      "Room 102",
      "2026-12-09",
      "10:45 AM",
      "SCHEDULED",
      "CHECKED_IN",
      "GEN-022",
      "High fever since yesterday evening with body ache & chills",
      0,
      500,
      1,
      null,
      null,
      null,
    );

    // Seed live hospital queue
    const insertQueue = db.prepare(`
      INSERT INTO hospital_queue (id, appointment_id, token, patient_mrn, patient_name, age_gender, blood_group, department_id, department_name, doctor_id, doctor_name, room, priority, triage_status, stage, needs_doctor_assignment, visit_type, chief_complaint, allergies, checked_in_at, wait_minutes, latest_vitals_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertQueue.run(
      "q-101",
      "apt-101",
      "CARD-014",
      "MRN-2026-0418",
      "Aarav Sharma",
      "34 yrs • Male",
      "O+",
      "cardiology",
      "Cardiology & Heart Care",
      "doc-mehta",
      "Dr. Ananya Mehta",
      "Room 204",
      "URGENT",
      "READY_FOR_DOCTOR",
      "Triage Cleared • Ready for Dr. Ananya Mehta",
      0,
      "SCHEDULED",
      "Blood pressure follow-up & mild chest tightness",
      "Penicillin, Dust Mites",
      "10:15 AM",
      6,
      JSON.stringify({ bp: "128/82 mmHg", heartRate: "78 bpm", tempC: "36.8 °C", spo2: "99%" }),
    );
    insertQueue.run(
      "q-102",
      "apt-205",
      "GEN-022",
      "MRN-2026-0495",
      "Divya Subramanian",
      "29 yrs • Female",
      "A+",
      "general-medicine",
      "General & Internal Medicine",
      "doc-rao",
      "Dr. Raghavendra Rao",
      "Room 102",
      "PENDING",
      "AWAITING_TRIAGE",
      "Waiting at Nurse Triage Desk",
      0,
      "SCHEDULED",
      "High fever since yesterday evening with body ache & chills",
      "Sulfa drugs",
      "10:25 AM",
      14,
      null,
    );
    insertQueue.run(
      "q-103",
      "apt-303",
      "ORTH-009",
      "MRN-2026-0504",
      "Rohan Deshmukh",
      "34 yrs • Male",
      "AB+",
      "orthopedics",
      "Orthopedics & Joint Care",
      "doc-kapoor",
      "Dr. Vikram Kapoor",
      "Room 118",
      "PENDING",
      "AWAITING_TRIAGE",
      "Waiting at Nurse Triage Desk",
      0,
      "SCHEDULED",
      "Twisted right ankle after morning stairs slip, moderate swelling",
      "None listed",
      "10:32 AM",
      11,
      null,
    );
    insertQueue.run(
      "q-107",
      "apt-305",
      "TRI-004",
      "MRN-2026-0531",
      "Harish Menon",
      "39 yrs • Male",
      "O+",
      null,
      "General Symptom Triage",
      null,
      "Pending Nurse Assignment",
      "Triage Desk A",
      "PENDING",
      "AWAITING_TRIAGE",
      "Unsure of Specialist • Triage Nurse Assessment",
      1,
      "WALK_IN",
      "Persistent dizziness and chest discomfort since morning",
      "None listed",
      "10:40 AM",
      10,
      null,
    );

    // Seed lab orders
    const insertLab = db.prepare(`
      INSERT INTO lab_orders (id, patient_mrn, appointment_id, test_name, test_code, ordered_by, ordered_date, department, fee, is_paid, status, sample_barcode, collected_by, collected_at, result_value, reference_range, clinical_flag, verified_by, verified_at, summary)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertLab.run(
      "lab-201",
      "MRN-2026-0418",
      "apt-101",
      "Fasting Lipid Profile & HbA1c",
      "LIP-04",
      "Dr. Ananya Mehta",
      "2026-12-09",
      "Biochemistry",
      950,
      0,
      "AWAITING_PAYMENT",
      null,
      null,
      null,
      null,
      "LDL < 100 mg/dL",
      null,
      null,
      null,
      "Ordered today; settle at Front Desk Reception before sample collection.",
    );
    insertLab.run(
      "lab-202",
      "MRN-2026-0418",
      "apt-094",
      "Complete Blood Count (CBC)",
      "CBC-01",
      "Dr. Raghavendra Rao",
      "2026-11-18",
      "Hematology",
      450,
      1,
      "REPORT_READY",
      "BC-2026-1118-01",
      "Lab Tech Arjun Patel",
      "2026-11-18 11:25 AM",
      "Hb 14.1 g/dL • WBC 7.4 ×10³/µL • Platelets 260 ×10³/µL",
      "Hb 13.5–17.5 g/dL",
      "Normal",
      "Lab Tech Arjun Patel",
      "2026-11-18 12:10 PM",
      "All hematology counts within normal reference intervals.",
    );
    insertLab.run(
      "lab-303",
      "MRN-2026-0504",
      "apt-303",
      "Digital X-Ray (Chest / Orthopedic)",
      "XRY-01",
      "Dr. Vikram Kapoor",
      "2026-12-09",
      "Radiology",
      700,
      1,
      "READY_FOR_SAMPLE",
      null,
      null,
      null,
      null,
      "Intact cortex",
      null,
      null,
      null,
      "Counter fee cleared; ready for radiology capture.",
    );

    // Seed prescriptions
    const insertRx = db.prepare(`
      INSERT INTO prescriptions (id, patient_mrn, appointment_id, doctor_id, doctor_name, department, issued_date, diagnosis, status, dispense_status, dispense_fee, is_dispense_paid, refills_remaining, refill_status, items_json, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertRx.run(
      "rx-401",
      "MRN-2026-0418",
      "apt-081",
      "doc-mehta",
      "Dr. Ananya Mehta",
      "Cardiology & Heart Care",
      "2026-10-10",
      "Essential Hypertension & Preventive Lipid Support",
      "ACTIVE",
      "DISPENSED",
      280,
      1,
      3,
      "AVAILABLE",
      JSON.stringify([
        { code: "MED-101", name: "Amlodipine 5 mg", dosage: "1 Tablet", frequency: "Once daily morning", duration: "30 Days", unitPrice: 120 },
        { code: "MED-102", name: "Atorvastatin 10 mg", dosage: "1 Tablet", frequency: "Once nightly", duration: "30 Days", unitPrice: 160 },
      ]),
      "Continue daily without skipping doses; eligible for direct pharmacy refill.",
    );

    // Seed invoices
    const insertInvoice = db.prepare(`
      INSERT INTO invoices (id, patient_mrn, date, category, description, counter, amount, status, paid_method, paid_date, linked_order_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertInvoice.run(
      "INV-901",
      "MRN-2026-0418",
      "2026-12-09",
      "CONSULTATION",
      "OPD Consultation — Dr. Ananya Mehta (Cardiology)",
      "Front Desk Reception",
      800,
      "PAID",
      "UPI",
      "2026-12-09",
      "apt-101",
    );
    insertInvoice.run(
      "INV-902",
      "MRN-2026-0418",
      "2026-12-09",
      "LAB",
      "Fasting Lipid Profile & HbA1c (LIP-04)",
      "Front Desk Reception",
      950,
      "UNPAID",
      null,
      null,
      "lab-201",
    );
    insertInvoice.run(
      "INV-903",
      "MRN-2026-0418",
      "2026-11-18",
      "PHARMACY",
      "Pharmacy POS — Hypertension Refill",
      "Hospital Pharmacy POS",
      280,
      "PAID",
      "Cash",
      "2026-11-18",
      "rx-401",
    );

    // Seed leave requests
    const insertLeave = db.prepare(`
      INSERT INTO leave_requests (id, staff_id, staff_name, role, department, leave_type, start_date, end_date, reason, status, requested_at, reviewed_by, reviewed_at, reviewer_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, '')
    `);
    insertLeave.run(
      "lv-101",
      "DOC-105",
      "Dr. Sneha Kulkarni",
      "doctor",
      "Dermatology & Skin Clinic",
      "Conference / CME",
      "2026-12-12",
      "2026-12-13",
      "Attending annual National Clinical Dermatology Symposium (no afternoon OPD overlap).",
      "PENDING",
      "2026-12-09 09:30 AM",
    );
    insertLeave.run(
      "lv-102",
      "LAB-402",
      "Lab Tech Neha Verma",
      "lab",
      "Hematology & Sample Collection Bay",
      "Casual / Personal Leave",
      "2026-12-11",
      "2026-12-11",
      "Family personal engagement — requesting 1 day casual leave.",
      "PENDING",
      "2026-12-09 10:05 AM",
    );

    // Seed triage log & consultations & admin audit log
    db.prepare(`
      INSERT INTO triage_log (id, patient_mrn, patient_name, token, department_name, doctor_name, priority, allergies, recorded_at, nurse_name, bp, heart_rate, temp_c, spo2, weight_kg, pain_score, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "tlog-202",
      "MRN-2026-0418",
      "Aarav Sharma",
      "CARD-014",
      "Cardiology & Heart Care",
      "Dr. Ananya Mehta",
      "URGENT",
      "Penicillin, Dust Mites",
      "2026-12-09 10:18 AM",
      "Nurse Kavya Menon",
      "128/82 mmHg",
      "78 bpm",
      "36.8 °C",
      "99%",
      "72 kg",
      "2 / 10",
      "Alert, mild exertional tightness reported. Routed as Urgent.",
    );

    db.prepare(`
      INSERT INTO doctor_consultations (id, appointment_id, token, patient_mrn, patient_name, doctor_id, doctor_name, department_name, room, completed_at, diagnosis, clinical_notes, recommendations_json, follow_up_note, medicines_json, ordered_labs_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "cons-194",
      "apt-094",
      "GEN-009",
      "MRN-2026-0418",
      "Aarav Sharma",
      "doc-rao",
      "Dr. Raghavendra Rao",
      "General & Internal Medicine",
      "Room 102",
      "2026-11-18 11:10 AM",
      "Mild upper respiratory viral recovery; adequate hydration advised",
      "Lungs clear on auscultation. Continue antipyretics SOS and repeat CBC if fever returns.",
      JSON.stringify(["Drink 2.5–3 L of fluids daily.", "Monitor temperature every 8 hours."]),
      "Repeat visit only if fever recurs after 5 days",
      JSON.stringify([{ name: "Paracetamol 650 mg", dosage: "1 Tablet", frequency: "SOS every 6–8 hours", duration: "5 Days" }]),
      JSON.stringify(["Complete Blood Count (CBC)"]),
    );

    const insertAudit = db.prepare(`
      INSERT INTO admin_audit_log (id, category, actor, title, summary, timestamp)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertAudit.run(
      "adm-log-101",
      "Admin Governance",
      "Director Vikramaditya Rao",
      "Morning OPD Wing Readiness Verified",
      "All 6 clinical wings opened cleanly for Day Shift; emergency chest-pain backup room assigned to Room 204.",
      "2026-12-09 08:05 AM",
    );
    insertAudit.run(
      "adm-log-102",
      "Admin Governance",
      "Deputy Admin Rashmi Hegde",
      "Pharmacy & Lab Escalation Thresholds Reviewed",
      "Auto-flag enabled for formulary stock under 30 units and unpaid lab orders holding specimen bays.",
      "2026-12-09 08:40 AM",
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
