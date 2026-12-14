# MedAxis Hospital Database Schema

The backend persists relational state in **SQLite** using Node's built-in `node:sqlite` (`DatabaseSync`), initialized automatically by [`back-end/src/db.js`](../back-end/src/db.js) and seeded idempotently by [`back-end/src/seed.js`](../back-end/src/seed.js).

- Full DDL script: [`Database/schema.sql`](./schema.sql)
- Runtime database file (gitignored): `back-end/data/medaxis.sqlite`

## Entity-Relationship Diagram

```mermaid
erDiagram
    PATIENTS ||--o{ APPOINTMENTS : books
    PATIENTS ||--o{ HOSPITAL_QUEUE : enters
    PATIENTS ||--o{ PATIENT_VITALS : records
    PATIENTS ||--o{ LAB_ORDERS : receives
    PATIENTS ||--o{ PRESCRIPTIONS : receives
    PATIENTS ||--o{ INVOICES : owes_or_settles

    STAFF_ACCOUNTS ||--o{ LEAVE_REQUESTS : submits
    DEPARTMENTS ||--o{ STAFF_ACCOUNTS : staffs

    PATIENTS {
        string mrn PK
        string full_name
        string email UK
        string phone
        string password_hash
        string blood_group
        string allergies
        int has_emergency_debt
    }

    STAFF_ACCOUNTS {
        string staff_id PK
        string email UK
        string password_hash
        string role
        string department_id
        string doctor_id
        string room
        int fee
        int active
    }

    APPOINTMENTS {
        string id PK
        string patient_mrn FK
        string doctor_id
        string date
        string time
        string status
        string token
    }

    HOSPITAL_QUEUE {
        string id PK
        string patient_mrn FK
        string token
        string priority
        string triage_status
        string doctor_id
    }

    LAB_ORDERS {
        string id PK
        string patient_mrn FK
        string test_code
        int is_paid
        string status
        string sample_barcode
    }

    PRESCRIPTIONS {
        string id PK
        string patient_mrn FK
        string dispense_status
        int is_dispense_paid
        int refills_remaining
    }

    INVOICES {
        string id PK
        string patient_mrn FK
        string category
        string counter
        int amount
        string status
    }

    LEAVE_REQUESTS {
        string id PK
        string staff_id FK
        string leave_type
        string start_date
        string end_date
        string status
    }
```

## Table Groups

| Domain | Tables |
| :--- | :--- |
| **Wings & Staffing** | `departments`, `staff_accounts`, `doctor_delays`, `doctor_slot_overrides`, `doctor_custom_slots` |
| **Patient & OPD Flow** | `patients`, `appointments`, `hospital_queue`, `patient_vitals`, `triage_log`, `doctor_consultations` |
| **Diagnostics & Pharmacy** | `lab_catalog`, `lab_orders`, `pharmacy_stock`, `prescriptions` |
| **Billing & Governance** | `invoices`, `leave_requests`, `admin_audit_log` |
