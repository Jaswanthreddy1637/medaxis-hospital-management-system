# MedAxis Hospital — Patient Appointment, OPD & Clinical Management System

A full-stack hospital outpatient (OPD), diagnostics, pharmacy, and administration platform built with **React 19 + Vite** (`front-end/`) and **Node.js 24 + Express 5 + SQLite** (`back-end/`).

## Documentation

- [System Architecture & Workflows](./ARCHITECTURE.md)
- [Technology Stack](./TECH_STACK.md)
- [Database Schema (DDL)](./Database/schema.sql) & [ER Diagram](./Database/README.md)

## Features by Portal

- **Public Landing Page (`/`):** Live OPD department overview, specialist profiles, lobby token view, credential sign-in, and patient self-registration.
- **Patient Portal (`/patient/*`):** Specialist and General Triage booking, live queue & doctor delay tracking, past visit summaries, prescriptions & direct refills, counter billing receipts, and profile management.
- **Triage Nurse (`/nurse/*`):** Vitals capture & abnormal alerts, symptom-based doctor assignment, priority escalation & room routing, and Post-Lab Return routing.
- **Doctor Workspace (`/doctor/*`):** Room-exclusive active consultations, longitudinal patient charts, allergy-checked prescriptions & lab ordering, room delay broadcasts, and OPD slot holds/overflow.
- **Front Desk Receptionist (`/receptionist/*`):** Scheduled arrival check-in, walk-in MRN registration, bundled Reception fee collection (unlocking lab collection), patient record edits, and read-only doctor schedules.
- **Diagnostic Lab Tech (`/lab/*`):** Payment-gated sample collection & barcoding, sample rejection/free re-collection, result entry & verification, printable reports, and test catalog.
- **Hospital Pharmacist (`/pharmacist/*`):** Payment-gated Rx dispensing, Pharmacy POS billing, direct refill processing, and formulary inventory restocking.
- **Hospital Admin (`/admin/*`):** Cross-wing KPIs & clickable Bottleneck Radar, department tariff & room controls, staff provisioning & password resets, **Staff Leave Request** approvals, patient billing hold overrides, CSV exports, and unified audit log.

## Project Layout

```text
.
├── front-end/               # React 19 + Vite SPA and Vitest suite
│   ├── .env.example         # Frontend API base URL template
│   └── src/features/        # Role-based portal modules & shared session context
├── back-end/                # Express 5 REST API + node:sqlite persistence
│   ├── .env.example         # Backend PORT, JWT_SECRET, DB_PATH, CORS template
│   ├── src/                 # App, Auth/RBAC middleware, SQLite schema, seed, store, routes
│   └── tests/               # Supertest + Vitest API integration suite
├── Database/
│   ├── schema.sql           # Full 18-table SQLite relational DDL
│   └── README.md            # Table breakdown & Mermaid ER diagram
├── ARCHITECTURE.md          # Architecture, RBAC matrix, and clinical sequences
├── TECH_STACK.md            # Frontend, backend, and database technologies
└── .gitignore
```

## Prerequisites

- **Node.js 24+** (uses built-in `node:sqlite`)
- **npm**

## Run Locally

### 1. Start the Backend API (`http://localhost:4000`)

```bash
cd back-end
cp .env.example .env   # optional; defaults work locally
npm install
npm run dev
```

On startup, the backend initializes `back-end/data/medaxis.sqlite` and seeds initial hospital data automatically.

### 2. Start the Frontend (`http://localhost:5173`)

In a second terminal:

```bash
cd front-end
cp .env.example .env.local   # optional; defaults to http://localhost:4000
npm install
npm run dev
```

## Seeded Login Credentials

| Role | Staff ID / MRN | Email | Password |
| :--- | :--- | :--- | :--- |
| **Patient** | `MRN-2026-0418` | `aarav.sharma@example.com` | `Patient@123` |
| **Doctor** | `DOC-101` | `ananya.mehta@medaxis.hospital` | `Doctor@123` |
| **Triage Nurse** | `NUR-201` | `kavya.menon@medaxis.hospital` | `Nurse@123` |
| **Receptionist** | `REC-301` | `priya.desai@medaxis.hospital` | `Desk@123` |
| **Lab Tech** | `LAB-401` | `arjun.patel@medaxis.hospital` | `Lab@123` |
| **Pharmacist** | `PHM-501` | `meera.krishnan@medaxis.hospital` | `Pharma@123` |
| **Hospital Admin** | `ADM-601` | `vikramaditya.rao@medaxis.hospital` | `Admin@123` |

## Tests & Production Build

```bash
# Backend API integration tests
cd back-end && npm test

# Frontend UI integration tests & production build
cd front-end && npm test && npm run build
```
