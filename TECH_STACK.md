# Technology Stack — MedAxis Hospital

## Frontend (`front-end/`)

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Library** | React | `^19.1.0` | Component-driven UI across 7 role portals and public landing page |
| **Routing** | React Router DOM | `^7.6.0` | Nested layouts, URL search params (`?tab=leaves`), and `RequireRole` guards |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^6.3.5` | Fast HMR dev server and optimized production bundle |
| **State & Persistence** | React Context + `localStorage` + `fetch` | Built-in | Synchronized multi-portal session state hydrated from backend API |
| **Styling & Icons** | Custom CSS tokens + Font Awesome | CSS3 | Role-themed workspaces, print sheets, and responsive layouts |
| **Testing** | Vitest + Testing Library + JSDOM | `^3.1.3` / `^16.3.0` | 8 integration suites (50 end-to-end UI workflow tests) |

## Backend (`back-end/`)

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js (ESM) | `v24+` | Native ES modules and built-in SQLite/Crypto APIs |
| **Web Framework** | Express | `^5.1.0` | REST API routing, JSON parsing, and centralized error handling |
| **Database** | SQLite (`node:sqlite` `DatabaseSync`) | Built-in (Node 24) | Zero-dependency relational persistence (`back-end/data/medaxis.sqlite`) |
| **Auth & Crypto** | `node:crypto` (`scryptSync` + HMAC-SHA256) | Built-in | Per-user salted password hashing and signed JWTs |
| **Cross-Origin** | `cors` | `^2.8.5` | Configured origin allowlist for local Vite frontend |
| **Testing** | Vitest + Supertest | `^3.1.3` / `^7.1.0` | In-memory SQLite (`:memory:`) API & RBAC integration tests |

## Database & Tooling

- **Relational Schema DDL:** [`Database/schema.sql`](Database/schema.sql) (18 normalized tables with foreign keys enabled via `PRAGMA foreign_keys = ON`).
- **Environment Templates:** [`back-end/.env.example`](back-end/.env.example) and [`front-end/.env.example`](front-end/.env.example).
