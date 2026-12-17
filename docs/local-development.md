# Local Development & Demo Guide

## NextGen Classroom Automation System (NGTA-Classroom-Automation)

This guide documents the local development environment, seeded demo accounts, authentication mechanics, and workflows available for manual end-to-end UI testing at `http://localhost:3000`.

---

## 1. Quick Start

### 1.1 Prerequisites
- **Node.js**: v20+ or v24+ LTS
- **Package Manager**: `npm`
- **Optional**: PostgreSQL / Supabase CLI (if running live database containers)

### 1.2 Setup & Seeding

```bash
# 1. Install dependencies
npm install

# 2. Seed development accounts and deterministic fixtures
npm run seed:demo

# 3. Start local development server
npm run dev
```

Open your browser and navigate to:
**`http://localhost:3000/login`**

---

## 2. Seeded Demo Accounts

All demo accounts share a standard development password:
`DemoPassword123!`

| Role | Email | Password | Primary Workflow | Accessible Routes |
| :--- | :--- | :--- | :--- | :--- |
| **Institute Administrator** | `admin@demo.local` | `DemoPassword123!` | Institutional administration, tenant settings, member roster | `/admin`, `/dashboard` |
| **Faculty Member** | `faculty@demo.local` | `DemoPassword123!` | Subject wizard, curriculum approval, presenter mode, notes packaging | `/faculty`, `/faculty/subjects`, `/curriculum`, `/sessions`, `/presenter` |
| **Participant / Student** | `participant@demo.local` | `DemoPassword123!` | Student learning portal, enrolled subjects, notes viewing | `/participant`, `/dashboard` |

---

## 3. Seeded Demo Data Overview

The seed script (`npm run seed:demo`) provisions realistic academic domain entities using deterministic fixtures:

### 3.1 Demo Institution
- **Name**: `NGTA Demo Institute of Technology`
- **Code**: `NGTA-DEMO`
- **Domain**: `demo.local`
- **Tenant ID**: `00000000-0000-4000-a000-000000000001`

### 3.2 Demo Subjects
1. **Database Management Systems (`CS-301`)**
   - **Track**: Theory-Oriented (15 sessions, 1.0 hr/session)
   - **Status**: `CONFIGURED`
   - **Approved Curriculum**: Version `1.0` `APPROVED` (Authoritative) with 3 pedagogical modules:
     - Module 1: Relational Data Modeling & Schema Design
     - Module 2: Relational Query Languages & Functional Dependencies
     - Module 3: Transactions, Concurrency Control & Indexing
   - **Finalized Session Content**: Session 1 (`Introduction to Relational Databases & Schema Design`) has version `1.0` `FINALIZED` authoritative content including:
     - 7 structured theory sections with word-for-word spoken teleprompter scripts
     - Socratic interactive prompts and expected student responses
     - Common pitfalls & misconceptions
     - Board work / diagram notes
   - **Session Completion**: Marked as completed by `faculty@demo.local`.
   - **Participant Notes Package**: Version `1.0` `FINALIZED` Markdown and printable HTML bundle with SHA-256 integrity checksum.

2. **Python Programming & Cloud Automation (`CS-201`)**
   - **Track**: Practical-Oriented (10 theory sessions + 10 practical lab sessions)
   - **Status**: `CONFIGURED`
   - **Technology Model**: Python 3.12, FastAPI, PyTest, CPython 3.12, GitHub & Docker.

### 3.3 Student Enrollment
- `participant@demo.local` is enrolled with `ACTIVE` status in both `CS-301` and `CS-201`.

---

## 4. Workflows Available for Manual Testing

### 4.1 Faculty Workflow (`faculty@demo.local`)
1. **Sign In**: Log in at `/login` with `faculty@demo.local` / `DemoPassword123!`.
2. **Dashboard Overview**: Automatically routed to `/faculty`. Shows assigned courses count, lecture schedule, and wizard launch shortcuts.
3. **Course Manager**: Navigate to `/faculty/subjects` to view assigned subjects.
4. **Curriculum Review**:
   - Navigate to `http://localhost:3000/faculty/subjects/00000000-0000-4000-a000-000000000100/curriculum`.
   - Inspect the Approved v1.0 syllabus tree (modules, sessions, learning outcomes).
5. **Session Content & Presenter Workspace**:
   - Navigate to `http://localhost:3000/faculty/subjects/00000000-0000-4000-a000-000000000100/sessions/00000000-0000-4000-a000-000000000321`.
   - Review session overview, teleprompter scripts, and timings.
   - Click **Launch Presenter Mode** (`/presenter`) for live full-screen classroom presentation.
6. **Participant Notes Packaging**:
   - On the session detail page, toggle to the **Participant Notes** tab.
   - Inspect the generated notes package, word count, SHA-256 checksum, and printable HTML / Markdown views.
7. **5-Step Subject Configuration Wizard**:
   - Navigate to `/faculty/subjects/new` to test creating new course offerings with single-source-of-truth dependency propagation and document ingestion.

### 4.2 Institute Administrator Workflow (`admin@demo.local`)
1. **Sign In**: Log in at `/login` with `admin@demo.local` / `DemoPassword123!`.
2. **Institutional Console**: Automatically routed to `/admin`.
3. **Tenant Overview**: View isolated Tenant ID, system status, and operational metrics.

### 4.3 Participant Workflow (`participant@demo.local`)
1. **Sign In**: Log in at `/login` with `participant@demo.local` / `DemoPassword123!`.
2. **Student Portal**: Automatically routed to `/participant`. View enrolled courses and student identity.
3. **Access Control Verification**: Attempt navigating to `/faculty` or `/admin`. Middleware strictly blocks access and redirects with authorization errors.

---

## 5. Development Commands

| Command | Purpose |
| :--- | :--- |
| `npm run seed:demo` | Seeds demo institute, users, subjects, curriculum, session content, and notes. (Idempotent) |
| `npm run seed:demo:reset` | Cleans down all seeded demo records and removes local cache. |
| `npm run dev` | Starts Next.js development server at `localhost:3000`. |
| `npm test` | Runs the full Vitest automated test suite (36+ test files). |
| `npm run build` | Verifies full production compilation. |

---

## 6. Architectural & Security Safeguards

### 6.1 Strict Production Fail-Closed Gates
The seed scripts and dev-auth routes contain hard-coded fail-closed checks:
- Throws an immediate security violation if `process.env.NODE_ENV === 'production'`.
- Requires `ENABLE_DEMO_SEED === 'true'`.
- Dev auth route handlers (`/auth/v1/token`, `/auth/v1/user`, `/auth/v1/logout`) return `404 Not Found` in production.

### 6.2 Authentic Authentication Protocol
- **No authentication bypass**: All users authenticate through the real `/login` UI form with email and password.
- **No RLS weakening**: PostgreSQL Row-Level Security policies and constraints remain active.
- **Standard `@supabase/ssr` cookies**: Authentic signed JWTs and cookie session tokens are utilized, exercising `middleware.ts`, `resolveUserFromClaims`, `assertRole`, and `assertTenant`.
