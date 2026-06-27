# FlagKit — Multi-Tenant Feature Flag Management System

A full-stack feature flag system with three separate frontend applications and a Node.js backend. Each organization gets its own isolated set of feature flags managed by dedicated admins, while end users can query flag state in real time.

---

## Table of Contents

- [System Overview](#system-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup & Installation](#setup--installation)
- [Running the App](#running-the-app)
- [Default Credentials](#default-credentials)
- [First-Run Walkthrough](#first-run-walkthrough)
- [Application URLs](#application-urls)
- [API Reference](#api-reference)
- [Design Decisions](#design-decisions)

---

## System Overview

Three roles interact with the system:

| Role | Access | Description |
|---|---|---|
| **Super Admin** | `/super-admin` | Platform-level. Creates organizations. Uses static credentials (config-based, not in DB). |
| **Organization Admin** | `/admin` | Org-level. Signs up, logs in, creates/enables/disables/deletes feature flags for their org. |
| **End User** | `/user` | Read-only. Selects their org and checks whether a feature key is enabled. No login required. |

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Backend | Node.js + Express | Lightweight, minimal setup |
| Database | SQLite via `node:sqlite` (built-in) | Zero external dependencies — no DB server to install |
| Auth | Custom JWT + bcryptjs | No third-party auth providers as per spec |
| Frontend | Vanilla HTML/CSS/JS + Bootstrap 5 | No build step, runs anywhere |
| Icons | Bootstrap Icons CDN | Consistent icon set |
| Font | Inter (Google Fonts CDN) | Clean, consistent across all apps |

---

## Project Structure

```
ujjwal/
├── README.md
│
├── backend/                        # Node.js API server
│   ├── .env                        # Environment variables (credentials, secrets)
│   ├── .gitignore
│   ├── package.json
│   └── src/
│       ├── index.js                # Express app entry point, static file serving
│       ├── db/
│       │   └── database.js         # SQLite setup, schema creation
│       ├── middleware/
│       │   └── auth.js             # JWT verification, role guard middleware
│       └── routes/
│           ├── auth.js             # Login & signup endpoints
│           ├── organizations.js    # Org CRUD (super admin) + public list
│           └── flags.js            # Flag CRUD (org admin) + public check
│
├── frontend-landing/               # Landing page — served at /
│   └── index.html
│
├── frontend-super-admin/           # Super Admin app — served at /super-admin
│   └── index.html
│
├── frontend-admin/                 # Org Admin app — served at /admin
│   └── index.html
│
├── frontend-user/                  # End User app — served at /user
│   └── index.html
│
└── data/                           # Auto-created on first run
    └── flags.db                    # SQLite database file
```

The backend serves all four frontends as static files — no CORS configuration needed, everything runs on a single port.

---

## Prerequisites

- **Node.js v22 or later** (uses the built-in `node:sqlite` module, available from v22.5.0+)
  - Check: `node --version`
  - Download: https://nodejs.org
- **npm** (comes with Node.js)
  - Check: `npm --version`

No database server, no Docker, no external services required.

---

## Setup & Installation

### 1. Clone or download the project

```bash
cd ujjwal
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

This installs: `express`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`.  
No native compilation — all pure JavaScript.

### 3. (Optional) Review environment variables

The file `backend/.env` is pre-configured for local development:

```env
PORT=3000
JWT_SECRET=change-this-secret-in-production-32chars+

# Static super admin credentials (not stored in DB)
SUPER_ADMIN_EMAIL=superadmin@system.com
SUPER_ADMIN_PASSWORD=superadmin123
```

You can change any of these values. The `JWT_SECRET` should be a long random string in production.

---

## Running the App

From the `backend/` directory:

```bash
# Production
npm start

# Development (auto-restarts on file changes, requires nodemon)
npm run dev
```

Expected output:

```
Server running at http://localhost:3000
  Landing      →  http://localhost:3000/
  Super Admin  →  http://localhost:3000/super-admin
  Admin        →  http://localhost:3000/admin
  User         →  http://localhost:3000/user
```

The `data/` directory and `flags.db` SQLite file are created automatically on first run.

---

## Default Credentials

### Super Admin

> Credentials are **hardcoded in `.env`** — the super admin account is never stored in the database.

| Field | Value |
|---|---|
| Email | `superadmin@system.com` |
| Password | `superadmin123` |
| URL | `http://localhost:3000/super-admin` |

### Organization Admins

Org admins **self-register** via the Admin portal. There are no pre-seeded admin accounts.

To create one:
1. First ensure at least one organization exists (created by super admin)
2. Go to `http://localhost:3000/admin`
3. Click **"Create account"** tab
4. Enter email, password (min 6 chars), and select an organization
5. You are logged in immediately after signup

### End Users

End users require **no account and no login**. They visit `/user`, select their organization from a dropdown, and enter a feature key to check.

---

## First-Run Walkthrough

Follow these steps in order to see the full system working:

### Step 1 — Super Admin creates an organization

1. Open `http://localhost:3000/super-admin`
2. Log in with `superadmin@system.com` / `superadmin123`
3. In the **New Organization** field, enter a name (e.g., `Acme Corp`) and click **Create**
4. The organization appears in the list below

### Step 2 — Org Admin signs up

1. Open `http://localhost:3000/admin`
2. Click the **"Create account"** tab
3. Fill in:
   - Email: `admin@acme.com`
   - Password: `pass123`
   - Organization: `Acme Corp` (from the dropdown)
4. Click **Create account** — you are logged in automatically

### Step 3 — Create feature flags

In the Admin dashboard, use the **New Feature Flag** form:

| Key | Display Name | Enabled |
|---|---|---|
| `dark-mode` | Dark Mode | ✓ checked |
| `beta-dashboard` | Beta Dashboard | unchecked |
| `new-onboarding` | New Onboarding Flow | ✓ checked |

- Toggle the switch in each row to enable/disable at any time
- Hover over a flag key → copy icon appears → click to copy to clipboard
- Click **Delete** → button asks **"Sure?"** for 2.5 seconds → click again to confirm

### Step 4 — End User checks a flag

1. Open `http://localhost:3000/user`
2. Select **Acme Corp** from the dropdown
3. Type `dark-mode` in the Feature Key field and click **Check Feature**
4. Result: ✅ Feature is **ENABLED**
5. Try `beta-dashboard` → ✗ Feature is **DISABLED**
6. Try `nonexistent-key` → Feature not found

---

## Application URLs

| URL | Application | Who uses it |
|---|---|---|
| `http://localhost:3000/` | Landing page | Anyone |
| `http://localhost:3000/super-admin` | Super Admin portal | Platform operator |
| `http://localhost:3000/admin` | Admin portal | Organization admins |
| `http://localhost:3000/user` | Feature checker | End users |

---

## API Reference

All API endpoints are prefixed with `/api`. JWT tokens are passed as `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint | Auth | Body | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/super-admin/login` | None | `{ email, password }` | Super admin login → returns JWT |
| `POST` | `/api/auth/admin/signup` | None | `{ email, password, organizationId }` | Org admin registration → returns JWT |
| `POST` | `/api/auth/admin/login` | None | `{ email, password }` | Org admin login → returns JWT |

### Organizations

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/organizations` | Super admin JWT | Full org list with timestamps |
| `GET` | `/api/organizations/public` | None | Public org list `[{id, name}]` for dropdowns |
| `POST` | `/api/organizations` | Super admin JWT | Create org — body: `{ name }` |

### Feature Flags

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/flags` | Org admin JWT | List all flags for the admin's organization |
| `POST` | `/api/flags` | Org admin JWT | Create flag — body: `{ key, name?, enabled? }` |
| `PUT` | `/api/flags/:id` | Org admin JWT | Update flag — body: `{ enabled?, name? }` |
| `DELETE` | `/api/flags/:id` | Org admin JWT | Delete flag |
| `POST` | `/api/flags/check` | None | Check flag — body: `{ organizationId, featureKey }` |

#### Flag check response

```json
{ "found": true, "enabled": true, "featureKey": "dark-mode" }
{ "found": false, "enabled": false, "featureKey": "no-such-flag" }
```

#### Flag key rules

- Allowed characters: letters, numbers, hyphens (`-`), underscores (`_`)
- Stored lowercase
- Must be unique per organization (same key can exist in different orgs)

---

## Design Decisions

**Why `node:sqlite` instead of `better-sqlite3` or `sqlite3`?**  
Both popular SQLite packages require native compilation which fails on Node.js v24 due to C++20 header requirements. The built-in `node:sqlite` module (available since Node 22.5.0) has an identical synchronous API, zero dependencies, and no compilation step.

**Why no CORS configuration?**  
All three frontends are served as static files from the same Express server on the same port. The browser sees them as same-origin, so no CORS headers are needed.

**Why is the super admin not in the database?**  
The spec calls for "static credentials (hardcoded or config-based)". Keeping super admin out of the database eliminates a class of privilege escalation attacks (no way to register or brute-force a DB row to gain super admin access).

**Why is the flag check endpoint public (no auth)?**  
The spec describes end users submitting a form to check a flag — there is no mention of end-user login or signup. Making the check endpoint public keeps the user experience frictionless and matches the spec's description of "a simple form/checkbox to submit and check".

**Why client-side search/filter in the admin app?**  
After the initial `GET /api/flags` load, all flags are in memory. Filtering client-side means instant results on every keystroke with no additional round-trips.

**JWT expiry**  
All tokens expire in 24 hours. The `orgId` claim in the admin JWT is the authoritative scope — every flag read and write is filtered by `WHERE organization_id = req.user.orgId`, so a token from Org A cannot touch Org B's flags even with a crafted request.
