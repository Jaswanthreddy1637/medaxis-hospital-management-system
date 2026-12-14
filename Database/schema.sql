-- ============================================================================
-- MedAxis Hospital Management System - Relational Database Schema (SQLite)
-- Matches runtime initialization in back-end/src/db.js
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ----------------------------------------------------------------------------
-- 1. Hospital Wings, Staff Directory & Doctor Schedules
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    wing TEXT NOT NULL,
    fee INTEGER NOT NULL,
    wait_minutes INTEGER NOT NULL DEFAULT 15,
    doctors_count INTEGER NOT NULL DEFAULT 1,
    description TEXT NOT NULL DEFAULT '',
    common_services_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS staff_accounts (
    staff_id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT NOT NULL,
    department_id TEXT,
    doctor_id TEXT,
    room TEXT,
    qualifications TEXT,
    fee INTEGER,
    shift TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    image_url TEXT,
    specialization TEXT,
    experience TEXT,
    cases_served TEXT,
    languages TEXT,
    bio TEXT,
    default_slots_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS doctor_delays (
    doctor_id TEXT PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'ON_TIME',
    delay_minutes INTEGER NOT NULL DEFAULT 0,
    reason TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS doctor_slot_overrides (
    doctor_id TEXT NOT NULL,
    slot_time TEXT NOT NULL,
    available INTEGER NOT NULL,
    PRIMARY KEY (doctor_id, slot_time)
);

CREATE TABLE IF NOT EXISTS doctor_custom_slots (
    doctor_id TEXT NOT NULL,
    slot_time TEXT NOT NULL,
    available INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (doctor_id, slot_time)
);

-- ----------------------------------------------------------------------------
-- 2. Patients, Appointments, OPD Queue & Vitals
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS patients (
    mrn TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    dob TEXT NOT NULL,
    gender TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    allergies TEXT NOT NULL DEFAULT 'None listed',
    emergency_contact TEXT NOT NULL DEFAULT '',
    has_emergency_debt INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    patient_mrn TEXT NOT NULL REFERENCES patients(mrn) ON DELETE CASCADE,
    doctor_id TEXT,
    doctor_name TEXT NOT NULL,
    department_id TEXT,
    department_name TEXT NOT NULL,
    room TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    visit_type TEXT NOT NULL DEFAULT 'SCHEDULED',
    status TEXT NOT NULL DEFAULT 'BOOKED',
    token TEXT,
    chief_complaint TEXT NOT NULL DEFAULT '',
    needs_doctor_assignment INTEGER NOT NULL DEFAULT 0,
    fee INTEGER NOT NULL DEFAULT 600,
    consultation_paid INTEGER NOT NULL DEFAULT 0,
    vitals_summary_json TEXT,
    doctor_notes TEXT,
    recommendations_json TEXT,
    follow_up_note TEXT
);

CREATE TABLE IF NOT EXISTS hospital_queue (
    id TEXT PRIMARY KEY,
    appointment_id TEXT,
    token TEXT NOT NULL,
    patient_mrn TEXT NOT NULL REFERENCES patients(mrn) ON DELETE CASCADE,
    patient_name TEXT NOT NULL,
    age_gender TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    department_id TEXT,
    department_name TEXT NOT NULL,
    doctor_id TEXT,
    doctor_name TEXT NOT NULL,
    room TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'PENDING',
    triage_status TEXT NOT NULL DEFAULT 'AWAITING_TRIAGE',
    stage TEXT NOT NULL,
    needs_doctor_assignment INTEGER NOT NULL DEFAULT 0,
    visit_type TEXT NOT NULL DEFAULT 'SCHEDULED',
    chief_complaint TEXT NOT NULL DEFAULT '',
    allergies TEXT NOT NULL DEFAULT 'None listed',
    checked_in_at TEXT NOT NULL,
    wait_minutes INTEGER NOT NULL DEFAULT 12,
    latest_vitals_json TEXT,
    transfer_note TEXT
);

CREATE TABLE IF NOT EXISTS patient_vitals (
    id TEXT PRIMARY KEY,
    patient_mrn TEXT NOT NULL REFERENCES patients(mrn) ON DELETE CASCADE,
    recorded_at TEXT NOT NULL,
    recorded_by TEXT NOT NULL,
    bp TEXT NOT NULL,
    heart_rate TEXT NOT NULL,
    temp_c TEXT NOT NULL,
    spo2 TEXT NOT NULL,
    weight_kg TEXT NOT NULL,
    pain_score TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS triage_log (
    id TEXT PRIMARY KEY,
    patient_mrn TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    token TEXT NOT NULL,
    department_name TEXT NOT NULL,
    doctor_name TEXT NOT NULL,
    priority TEXT NOT NULL,
    allergies TEXT NOT NULL,
    recorded_at TEXT NOT NULL,
    nurse_name TEXT NOT NULL,
    bp TEXT NOT NULL,
    heart_rate TEXT NOT NULL,
    temp_c TEXT NOT NULL,
    spo2 TEXT NOT NULL,
    weight_kg TEXT NOT NULL,
    pain_score TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS doctor_consultations (
    id TEXT PRIMARY KEY,
    appointment_id TEXT,
    token TEXT NOT NULL,
    patient_mrn TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    doctor_id TEXT NOT NULL,
    doctor_name TEXT NOT NULL,
    department_name TEXT NOT NULL,
    room TEXT NOT NULL,
    completed_at TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    clinical_notes TEXT NOT NULL DEFAULT '',
    recommendations_json TEXT NOT NULL DEFAULT '[]',
    follow_up_note TEXT NOT NULL DEFAULT '',
    medicines_json TEXT NOT NULL DEFAULT '[]',
    ordered_labs_json TEXT NOT NULL DEFAULT '[]'
);

-- ----------------------------------------------------------------------------
-- 3. Diagnostics Lab & Hospital Pharmacy
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS lab_catalog (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    department TEXT NOT NULL,
    sample_type TEXT NOT NULL,
    fee INTEGER NOT NULL,
    turnaround TEXT NOT NULL,
    reference_range TEXT NOT NULL,
    analyzer_name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lab_orders (
    id TEXT PRIMARY KEY,
    patient_mrn TEXT NOT NULL REFERENCES patients(mrn) ON DELETE CASCADE,
    appointment_id TEXT,
    test_name TEXT NOT NULL,
    test_code TEXT NOT NULL,
    ordered_by TEXT NOT NULL,
    ordered_date TEXT NOT NULL,
    department TEXT NOT NULL,
    fee INTEGER NOT NULL,
    is_paid INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT',
    sample_barcode TEXT,
    sample_notes TEXT,
    collected_by TEXT,
    collected_at TEXT,
    rejection_reason TEXT,
    result_value TEXT,
    reference_range TEXT,
    clinical_flag TEXT,
    verified_by TEXT,
    verified_at TEXT,
    summary TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pharmacy_stock (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    stock_units INTEGER NOT NULL DEFAULT 0,
    reorder_level INTEGER NOT NULL DEFAULT 20,
    unit_price INTEGER NOT NULL DEFAULT 100,
    batch_no TEXT NOT NULL,
    expiry_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS prescriptions (
    id TEXT PRIMARY KEY,
    patient_mrn TEXT NOT NULL REFERENCES patients(mrn) ON DELETE CASCADE,
    appointment_id TEXT,
    doctor_id TEXT NOT NULL,
    doctor_name TEXT NOT NULL,
    department TEXT NOT NULL,
    issued_date TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    dispense_status TEXT NOT NULL DEFAULT 'PENDING_DISPENSE',
    dispense_fee INTEGER NOT NULL DEFAULT 0,
    is_dispense_paid INTEGER NOT NULL DEFAULT 0,
    dispensed_by TEXT,
    dispensed_at TEXT,
    refills_remaining INTEGER NOT NULL DEFAULT 1,
    refill_status TEXT NOT NULL DEFAULT 'AVAILABLE',
    items_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL DEFAULT ''
);

-- ----------------------------------------------------------------------------
-- 4. Counter Billing, Staff Leave Governance & Admin Audit Log
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    patient_mrn TEXT NOT NULL REFERENCES patients(mrn) ON DELETE CASCADE,
    date TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    counter TEXT NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'UNPAID',
    paid_method TEXT,
    paid_date TEXT,
    linked_order_id TEXT
);

CREATE TABLE IF NOT EXISTS leave_requests (
    id TEXT PRIMARY KEY,
    staff_id TEXT NOT NULL REFERENCES staff_accounts(staff_id) ON DELETE CASCADE,
    staff_name TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT NOT NULL,
    leave_type TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    requested_at TEXT NOT NULL,
    reviewed_by TEXT,
    reviewed_at TEXT,
    reviewer_note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    actor TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    timestamp TEXT NOT NULL
);
