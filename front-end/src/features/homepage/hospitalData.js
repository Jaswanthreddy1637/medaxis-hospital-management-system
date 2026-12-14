export const HOSPITAL_STATS = [
  {
    value: "18+ Yrs",
    label: "Serving Families Since 2008",
    icon: "fa-solid fa-award",
  },
  {
    value: "120,000+",
    label: "Patients Treated",
    icon: "fa-solid fa-hospital-user",
  },
  {
    value: "45+",
    label: "Specialist Doctors",
    icon: "fa-solid fa-user-doctor",
  },
  {
    value: "180 Beds",
    label: "Including 24 ICU & Trauma Bays",
    icon: "fa-solid fa-bed-pulse",
  },
];

export const ABOUT_HOSPITAL = {
  established: "Established 2008 • NABH-Aligned Multispecialty Care",
  headline: "Built around timely care, honest billing, and clinical excellence",
  summary:
    "MedAxis General Hospital brings 6 specialized clinical wings, 24/7 emergency triage, an NABL-aligned central diagnostic laboratory, and an in-house pharmacy together on one campus—serving over 120,000 outpatient and emergency patients across the region.",
  highlights: [
    "19 dedicated consultation suites & 24/7 emergency resuscitation bays",
    "Average emergency nurse triage response under 5 minutes",
    "Same-day lab reporting with both online portal access and printed paper copies",
    "Integrated in-house pharmacy with direct refill verification and dosage guidance",
  ],
};

export const HOSPITAL_GALLERY = [
  {
    id: "campus-entrance",
    src: "/hospital/medaxis-campus.jpg",
    alt: "MedAxis General Hospital main entrance canopy and outpatient campus exterior",
    caption: "Main Campus & Emergency Atrium",
    detail: "Block A • 180 Inpatient & ICU Beds",
  },
  {
    id: "diagnostics-lab",
    src: "/hospital/diagnostics-lab.jpg",
    alt: "MedAxis Hospital central diagnostic laboratory sample processing workstation",
    caption: "Central Diagnostics & Pathology",
    detail: "Under 4-hour routine panel turnaround",
  },
  {
    id: "clinical-suite",
    src: "/hospital/clinical-suite.jpg",
    alt: "Modern clinical procedure and critical care suite inside MedAxis Hospital",
    caption: "Surgical & Critical Care Suites",
    detail: "Equipped 24/7 emergency intervention bays",
  },
];

export const HOSPITAL_NEWS = [
  {
    id: "news-cardiac-wing",
    tag: "Hospital Expansion",
    date: "Dec 04, 2026",
    imageUrl: "/news/cardiac-triage.jpg",
    imageAlt: "Cardiac ECG telemetry monitor inside Block A emergency triage unit",
    title: "New 24/7 Cardiac Triage & Rapid ECG Unit Now Open in Block A",
    summary:
      "MedAxis has added 8 dedicated cardiac observation beds and instant ECG triage on Floor 2, cutting chest-pain evaluation wait times by half.",
  },
  {
    id: "news-health-camp",
    tag: "Community Camp",
    date: "Dec 14, 2026",
    imageUrl: "/news/screening-camp.jpg",
    imageAlt: "Doctor checking a patient's blood pressure during community health screening camp",
    title: "Free Sunday Diabetes, Blood Pressure & Eye Screening Camp",
    summary:
      "Walk in between 08:30 AM and 01:00 PM at Block A Ground Floor for complimentary fasting glucose, BP checks, and physician consultations.",
  },
  {
    id: "news-lab-turnaround",
    tag: "Diagnostics Update",
    date: "Nov 28, 2026",
    imageUrl: "/news/hematology-panels.jpg",
    imageAlt: "Color-coded blood test sample racks inside the central diagnostics laboratory",
    title: "Routine Blood Panel Turnaround Reduced to Under 4 Hours",
    summary:
      "Upgraded hematology analyzers in our Diagnostic Wing now deliver verified reports directly to your doctor and our print desk the same afternoon.",
  },
  {
    id: "news-flu-drive",
    tag: "Health Advisory",
    date: "Nov 19, 2026",
    imageUrl: "/news/pediatric-vaccine.jpg",
    imageAlt: "Pediatrician administering an infant vaccination in the Block C clinic",
    title: "Seasonal Flu & Pediatric Immunization Clinic Open Mon–Sat",
    summary:
      "Pediatric and adult preventive vaccines are available daily in Block C without needing a separate specialist consultation.",
  },
];

export const HOSPITAL_SERVICES = [
  {
    id: "consultations",
    icon: "fa-solid fa-calendar-check",
    badge: "OPD Clinics",
    title: "Specialist Consultations",
    description:
      "Scheduled appointments and walk-in OPD care across Cardiology, General Medicine, Orthopedics, Pediatrics, and Dermatology.",
  },
  {
    id: "emergency",
    icon: "fa-solid fa-truck-medical",
    badge: "24/7 Active",
    title: "Emergency & Rapid Triage",
    description:
      "Round-the-clock emergency wing with immediate nurse vitals assessment and priority routing to on-call physicians.",
  },
  {
    id: "diagnostics",
    icon: "fa-solid fa-flask-vial",
    badge: "Same-Day",
    title: "Diagnostics & Lab Reports",
    description:
      "On-campus blood work, biochemistry, and imaging with printed paper copies and online access for doctors and patients.",
  },
  {
    id: "pharmacy",
    icon: "fa-solid fa-pills",
    badge: "On-Campus",
    title: "Pharmacy & Easy Refills",
    description:
      "Genuine prescriptions dispensed on-site with clear dosage instructions and convenient refills for valid ongoing prescriptions.",
  },
  {
    id: "preventive",
    icon: "fa-solid fa-heart-pulse",
    badge: "Wellness",
    title: "Preventive Health Checkups",
    description:
      "Full-body metabolic panels, cardiac screening packages, and pediatric vaccination clinics tailored by age.",
  },
  {
    id: "records",
    icon: "fa-solid fa-file-medical",
    badge: "Continuity",
    title: "Unified Medical Records",
    description:
      "Vitals, allergies, visit summaries, and prescriptions kept safely on file so follow-up visits never start from scratch.",
  },
];

export const DEPARTMENTS = [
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

export const SPECIALISTS = [
  {
    id: "doc-mehta",
    name: "Dr. Ananya Mehta",
    imageUrl: "/doctors/dr-mehta.jpg",
    qualifications: "MBBS, MD, DM (Cardiology)",
    departmentId: "cardiology",
    departmentName: "Cardiology",
    specialization: "Preventive & Clinical Cardiology",
    room: "Room 204",
    experience: "12 Years Exp",
    casesServed: "8,400+ Cardiac Cases",
    languages: "English, Hindi, Telugu",
    bio: "Specializes in preventive cardiology, resistant hypertension, ECG diagnostics, and cardiac risk management.",
    fee: 800,
    slots: [
      { time: "10:00 AM", available: false },
      { time: "10:30 AM", available: true },
      { time: "11:00 AM", available: true },
      { time: "11:30 AM", available: false },
    ],
  },
  {
    id: "doc-rao",
    name: "Dr. Raghavendra Rao",
    imageUrl: "/doctors/dr-rao.jpg",
    qualifications: "MBBS, MD (Internal Medicine)",
    departmentId: "general-medicine",
    departmentName: "General Medicine",
    specialization: "Internal Medicine & Chronic Care",
    room: "Room 102",
    experience: "15 Years Exp",
    casesServed: "14,000+ OPD Consults",
    languages: "English, Telugu, Kannada",
    bio: "Senior consultant managing complex fevers, metabolic disorders, diabetes care, and adult preventive medicine.",
    fee: 500,
    slots: [
      { time: "09:45 AM", available: true },
      { time: "10:15 AM", available: false },
      { time: "10:45 AM", available: true },
      { time: "11:15 AM", available: true },
    ],
  },
  {
    id: "doc-kapoor",
    name: "Dr. Vikram Kapoor",
    imageUrl: "/doctors/dr-kapoor.jpg",
    qualifications: "MBBS, MS (Orthopedics)",
    departmentId: "orthopedics",
    departmentName: "Orthopedics",
    specialization: "Trauma & Joint Orthopedics",
    room: "Room 118",
    experience: "10 Years Exp",
    casesServed: "5,200+ Joint Procedures",
    languages: "English, Hindi, Punjabi",
    bio: "Focuses on fracture stabilization, sports ligament rehabilitation, arthritis care, and joint mobility.",
    fee: 700,
    slots: [
      { time: "10:30 AM", available: false },
      { time: "11:00 AM", available: true },
      { time: "11:30 AM", available: true },
      { time: "12:00 PM", available: true },
    ],
  },
  {
    id: "doc-nair",
    name: "Dr. Priya Nair",
    imageUrl: "/doctors/dr-nair.jpg",
    qualifications: "MBBS, MD (Pediatrics)",
    departmentId: "pediatrics",
    departmentName: "Pediatrics",
    specialization: "Pediatric & Adolescent Care",
    room: "Room 131",
    experience: "9 Years Exp",
    casesServed: "7,100+ Child Visits",
    languages: "English, Malayalam, Hindi",
    bio: "Provides child wellness checkups, immunization programs, newborn follow-ups, and acute pediatric care.",
    fee: 600,
    slots: [
      { time: "10:15 AM", available: true },
      { time: "10:45 AM", available: true },
      { time: "11:15 AM", available: false },
      { time: "11:45 AM", available: true },
    ],
  },
  {
    id: "doc-kulkarni",
    name: "Dr. Sneha Kulkarni",
    imageUrl: "/doctors/dr-kulkarni.jpg",
    qualifications: "MBBS, MD (Dermatology)",
    departmentId: "dermatology",
    departmentName: "Dermatology",
    specialization: "Clinical Dermatology & Allergies",
    room: "Room 212",
    experience: "11 Years Exp",
    casesServed: "6,500+ Skin Cases",
    languages: "English, Marathi, Hindi",
    bio: "Treats chronic eczema, skin allergies, hair disorders, and dermatological diagnostics.",
    fee: 650,
    slots: [
      { time: "10:00 AM", available: true },
      { time: "10:45 AM", available: true },
      { time: "11:30 AM", available: false },
      { time: "12:15 PM", available: true },
    ],
  },
  {
    id: "doc-iyer",
    name: "Dr. Karthik Iyer",
    imageUrl: "/doctors/dr-iyer.jpg",
    qualifications: "MBBS, MD (Pathology & Diagnostics)",
    departmentId: "diagnostics",
    departmentName: "Central Diagnostics & Lab",
    specialization: "Clinical Pathology & Lab Director",
    room: "Lab Wing A",
    experience: "14 Years Exp",
    casesServed: "45,000+ Verified Reports",
    languages: "English, Tamil, Hindi",
    bio: "Leads central hematology and biochemistry quality verification for same-day outpatient lab reporting.",
    fee: 350,
    slots: [
      { time: "09:30 AM", available: true },
      { time: "10:30 AM", available: true },
      { time: "11:30 AM", available: true },
      { time: "12:30 PM", available: false },
    ],
  },
];

export const LIVE_QUEUE_ITEMS = [
  {
    token: "EMER-003",
    departmentId: "cardiology",
    departmentName: "Cardiology",
    priority: "EMERGENCY",
    stage: "Room 204 • Priority Care",
    waitMinutes: 2,
    statusLabel: "In Consultation",
  },
  {
    token: "CARD-014",
    departmentId: "cardiology",
    departmentName: "Cardiology",
    priority: "URGENT",
    stage: "Next for Dr. Mehta",
    waitMinutes: 9,
    statusLabel: "Ready for Doctor",
  },
  {
    token: "GEN-021",
    departmentId: "general-medicine",
    departmentName: "General Medicine",
    priority: "URGENT",
    stage: "Room 102 • Consulting",
    waitMinutes: 6,
    statusLabel: "In Consultation",
  },
  {
    token: "GEN-022",
    departmentId: "general-medicine",
    departmentName: "General Medicine",
    priority: "PENDING",
    stage: "Nurse Triage Desk",
    waitMinutes: 14,
    statusLabel: "Vitals Check",
  },
  {
    token: "ORTH-008",
    departmentId: "orthopedics",
    departmentName: "Orthopedics",
    priority: "FOLLOW_UP",
    stage: "Waiting • Room 118",
    waitMinutes: 11,
    statusLabel: "Ready for Doctor",
  },
  {
    token: "PED-011",
    departmentId: "pediatrics",
    departmentName: "Pediatrics",
    priority: "STANDARD",
    stage: "Next for Dr. Nair",
    waitMinutes: 7,
    statusLabel: "Ready for Doctor",
  },
];

export const HOSPITAL_PORTALS = [
  {
    id: "patient",
    shortLabel: "Patient",
    role: "Patient Portal",
    icon: "fa-solid fa-hospital-user",
    summary:
      "Book appointments, check live queue tokens, and view or print lab reports and prescriptions anytime.",
  },
  {
    id: "doctor",
    shortLabel: "Doctor",
    role: "Doctor Workspace",
    icon: "fa-solid fa-user-doctor",
    summary:
      "View today's schedule, patient vitals, and medical history—write notes, order lab tests, and issue prescriptions.",
  },
  {
    id: "nurse",
    shortLabel: "Triage Nurse",
    role: "Triage & Nursing Desk",
    icon: "fa-solid fa-user-nurse",
    summary:
      "Log patient vitals and allergies upon arrival and prioritize urgent cases in the waiting room.",
  },
  {
    id: "receptionist",
    shortLabel: "Receptionist",
    role: "Front Desk & Billing",
    icon: "fa-solid fa-desktop",
    summary:
      "Handle walk-in registration, appointment check-ins, slot rescheduling, and consultation or lab receipts.",
  },
  {
    id: "lab",
    shortLabel: "Lab Tech",
    role: "Diagnostics & Lab",
    icon: "fa-solid fa-flask",
    summary:
      "Manage lab test orders, record results for doctors, and print paper reports for patients.",
  },
  {
    id: "pharmacist",
    shortLabel: "Pharmacist",
    role: "Pharmacy & Refills",
    icon: "fa-solid fa-pills",
    summary:
      "Dispense prescriptions, process direct refills, collect medicine payments, and manage pharmacy stock.",
  },
  {
    id: "admin",
    shortLabel: "Admin",
    role: "Hospital Administration",
    icon: "fa-solid fa-hospital",
    summary:
      "Manage departments, consultation rooms, doctor schedules, staff accounts, and hospital operations.",
  },
  {
    id: "lobby",
    shortLabel: "Lobby Screen",
    role: "Waiting-Room Token Display",
    icon: "fa-solid fa-tv",
    summary:
      "Live waiting-room screen displaying token numbers and consultation rooms cleanly for visitors.",
  },
];
