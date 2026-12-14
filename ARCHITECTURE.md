# System Architecture — MedAxis Hospital Management System

MedAxis Hospital is a role-based outpatient (OPD), diagnostics, pharmacy, and hospital governance platform with a **React + Vite SPA** (`front-end/`) backed by a **Node.js + Express + SQLite REST API** (`back-end/`).

## High-Level Architecture

```mermaid
flowchart LR
    Browser["Browser / User (7 Role Portals)"] --> SPA["React 19 SPA (front-end/)"]
    SPA --> Context["HospitalSessionProvider + apiClient.js"]
    Context -->|HTTP + Bearer JWT| API["Express 5 REST API (back-end/)"]
    API --> AuthMW["optionalAuth / authenticateToken / requireRoles"]
    AuthMW --> Routes["authRoutes.js & hospitalRoutes.js"]
    Routes --> Store["store.js (Transactional Domain Logic)"]
    Store --> SQLite["node:sqlite (medaxis.sqlite)"]
```

## Portal Workspaces & RBAC

Routes are protected both in the UI ([`App.jsx`](front-end/src/App.jsx) `RequireRole`) and on the backend ([`auth.js`](back-end/src/middleware/auth.js) `requireRoles(...)`):

| Role | Frontend Route | Core Responsibilities |
| :--- | :--- | :--- |
| **`patient`** | `/patient/*` | Book specialist or General Triage slots, track live queue wait & doctor delays, view/print prescriptions & lab reports, request refills, view counter billing |
| **`receptionist`** | `/receptionist/*` | Scheduled arrival check-in, walk-in MRN registration, bundled Reception counter fee collection (consultations & lab unlock), patient profile edits, view-only doctor schedules |
| **`nurse`** | `/nurse/*` | Record triage vitals & allergy alerts, assign doctors for General Triage visits, escalate priority/reassign rooms, route Post-Lab Returns back to available doctors |
| **`doctor`** | `/doctor/*` | Room-exclusive active consultations, longitudinal patient records, allergy-checked prescriptions & lab orders, broadcast room delays, hold/overflow OPD slots |
| **`lab`** | `/lab/*` | Payment-gated sample collection & barcoding, compromised sample rejection/free re-collection, result entry & verification, printable reports |
| **`pharmacist`** | `/pharmacist/*` | Payment-gated prescription & refill dispensing, Hospital Pharmacy POS billing, stock deduction & restocking |
| **`admin`** | `/admin/*` | Cross-wing KPIs & Bottleneck Radar, department tariff & room delay/slot controls, staff provisioning & password resets, leave approval (`APPROVED`/`REJECTED` + immediate On-Leave pause), patient debt hold overrides, CSV & financial audit exports |

## End-to-End Clinical & Billing Flow

```mermaid
sequenceDiagram
    participant P as Patient
    participant R as Front Desk Reception
    participant N as Triage Nurse
    participant D as Doctor
    participant L as Diagnostic Lab
    participant PH as Pharmacist

    P->>R: Check-in / Walk-in registration
    R->>N: Dispatch OPD token (AWAITING_TRIAGE)
    N->>D: Record vitals, priority & assign doctor (READY_FOR_DOCTOR)
    D->>D: Complete consultation (issues Rx + Lab orders + UNPAID invoices)
    R->>L: Settle lab bill at Reception -> unlocks READY_FOR_SAMPLE
    L->>N: Collect sample, verify & publish REPORT_READY
    N->>D: Route Post-Lab Review back to Doctor (FOLLOW_UP, no extra fee)
    PH->>P: Collect Pharmacy POS bill & dispense medicines (deducts stock)
```

## Authentication & Persistence Design

- **Password Security:** Passwords are hashed with per-user 16-byte random salts using `crypto.scryptSync` and verified via `crypto.timingSafeEqual` ([`security.js`](back-end/src/security.js)).
- **Stateless Session Tokens:** HS256 JWTs (`12h` expiration) carry `role`, `staffId`/`mrn`, and `doctorId` claims. Staff marked `On Leave` (`active = 0`) are blocked from signing in (`HTTP 403`).
- **Counter Payment Gates:** Unpaid lab orders return `HTTP 402` on sample collection until Reception settles the bill; unpaid prescriptions return `HTTP 402` on dispensing until Pharmacy POS payment is recorded.
- **Hybrid Sync & Offline Testing:** In browser runtime, [`HospitalSessionProvider`](front-end/src/features/shared/hospitalSessionContext.jsx) hydrates from `GET /api/bootstrap` and syncs authenticated actions via [`apiClient.js`](front-end/src/features/shared/apiClient.js). Under Vitest (`MODE === "test"`), frontend suites run deterministically in-memory without requiring a live server.
