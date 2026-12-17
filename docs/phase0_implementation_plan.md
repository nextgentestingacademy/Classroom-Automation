# Phase 0 Implementation Plan: Core Framework, Multi-Tenant Auth & Database Infrastructure
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Current Repository State Inspection

- **Directory**: `E:\NextGen Workflow Automation\Clients\NGTA-Classroom-Automation`
- **Git Status**: Git initialized (`master` branch). Clean status.
- **Existing Files**:
  - `/docs/` directory containing all 17 architectural blueprints (`README.md`, `01_product_requirements.md` through `16_risks_and_open_questions.md`).
- **Missing Infrastructure**:
  - No `package.json`, `tsconfig.json`, or Next.js application scaffold.
  - No database migration files or ORM schemas.
  - No environment configuration or `.env.example`.
  - No automated test runner or test suites.

---

### 2. Objectives & Scope of Phase 0

Establish the production-grade foundation for NGTA-Classroom-Automation adhering strictly to the architectural specifications.

#### In Scope:
1. **Next.js 15 Application Setup**: Next.js App Router, TypeScript (strict), Tailwind CSS, shadcn/ui primitives.
2. **Environment & Secrets Architecture**: Zod runtime validation separating client variables from server-only secrets, `.env.example`, `.gitignore`.
3. **Database Architecture & Migrations**: PostgreSQL 16 schema via Drizzle ORM and SQL migration files for core Phase 0 entities (`institutes`, `users`, `subjects`, `enrollments`, `audit_logs`) with full constraints and indexes.
4. **Database-Level Row Level Security (RLS)**: PostgreSQL RLS policies enforcing multi-tenant isolation across all roles (`SUPER_ADMIN`, `INSTITUTE_ADMIN`, `FACULTY`, `PARTICIPANT`).
5. **Supabase Authentication & Session Management**: Server-side auth client (`@supabase/ssr`), browser client, edge middleware session refresh, and route guards.
6. **Server-Side Authorization**: Role resolution, permission hierarchy, server action authorization guards (`requireRole`, `requireInstitute`).
7. **Participant Identity Foundation**: User profiles, institute memberships, subject enrollments.
8. **Application Shell & Design System**: Responsive authenticated layout, role-aware navigation placeholder, landing/login view, error boundary, loading state, not-found page, UI primitives (Button, Card, Input, Badge, Alert, Table).
9. **Structured Logging & Audit Foundation**: Request correlation, event logging with PII/secret redaction, `audit_logs` persistence helper.
10. **Automated Testing Suite**: Vitest test suites for auth, authorization, multi-tenancy, database constraints, and environment validation.

#### Explicitly Deferred (Out of Scope for Phase 0):
- Curriculum generation and document OCR/parsing (Phase 1 & 2).
- Presenter script generation and session content delivery (Phase 3).
- Idempotent session completion triggers and email dispatch (Phase 4).
- Assignment generation and grading engines (Phase 5 & 6).
- Examination paper generation (Phase 7).
- Full participant portal and cohort analytics (Phase 8).

---

### 3. Planned Files to Create & Modify

#### 3.1 Configuration & Tooling
- `package.json`: Dependencies, scripts (`dev`, `build`, `start`, `lint`, `test`).
- `tsconfig.json`: Strict TypeScript configuration with `@/*` path aliases.
- `next.config.ts`: Next.js 15 configuration.
- `postcss.config.mjs` & `tailwind.config.ts`: Tailwind CSS styling configuration.
- `vitest.config.ts`: Automated test configuration.
- `.gitignore`: Ignore `.env*`, `node_modules`, `.next`, build artifacts.
- `.env.example`: Safe environment template with variable names only.
- `.env.local`: Local development configuration for testing.

#### 3.2 Database & Migrations
- `src/lib/db/schema/institutes.ts`: Table definition for `institutes`.
- `src/lib/db/schema/users.ts`: Table definition for `users` and `user_role` enum.
- `src/lib/db/schema/subjects.ts`: Table definition for `subjects` and `subject_status` enum.
- `src/lib/db/schema/enrollments.ts`: Table definition for `enrollments` and `enrollment_status` enum.
- `src/lib/db/schema/audit_logs.ts`: Table definition for `audit_logs`.
- `src/lib/db/schema/index.ts`: Schema barrel export.
- `src/lib/db/index.ts`: Database client initialization with connection pooling.
- `src/migrations/0000_phase0_core_schema.sql`: Full SQL DDL with check constraints, foreign keys, indexes, and RLS policies.
- `drizzle.config.ts`: Drizzle ORM migration configuration.

#### 3.3 Security, Auth & Environment
- `src/lib/env.ts`: Zod environment validation (server vs client).
- `src/lib/server-only.ts`: Guard preventing server secrets from leaking to client.
- `src/lib/supabase/client.ts`: Browser-side Supabase client.
- `src/lib/supabase/server.ts`: Server-side Supabase client with cookie management.
- `src/lib/supabase/admin.ts`: Service role client for administrative/system operations.
- `src/lib/supabase/middleware.ts`: Middleware session validator and token refresh helper.
- `src/lib/auth/roles.ts`: Role hierarchy, type definitions, and permission checks.
- `src/lib/auth/session.ts`: Current authenticated user and institute resolver with server-side assertion guards.
- `src/middleware.ts`: Next.js Edge Middleware for route protection and role redirects.

#### 3.4 Logging & Audit
- `src/lib/logger.ts`: Structured JSON logger with secret redaction and correlation IDs.
- `src/lib/audit.ts`: Reusable audit log recording helper.

#### 3.5 Validations
- `src/lib/validations/auth.ts`: Schemas for login, onboarding, password change.
- `src/lib/validations/institute.ts`: Schemas for institute configuration.
- `src/lib/validations/subject.ts`: Schemas for subject foundation data.

#### 3.6 Design System & UI Primitives
- `src/components/ui/button.tsx`: Button with variants and loading spinner.
- `src/components/ui/card.tsx`: Card container, header, content, footer.
- `src/components/ui/input.tsx`: Form input control.
- `src/components/ui/badge.tsx`: Role and status badges.
- `src/components/ui/alert.tsx`: Alerts with variant states.
- `src/components/ui/table.tsx`: Data table component.

#### 3.7 Application Shell & Pages
- `src/app/layout.tsx`: Root layout with design system styles and font definitions.
- `src/app/globals.css`: Tailwind CSS styling rules.
- `src/app/not-found.tsx`: Custom 404 page.
- `src/app/error.tsx`: Root error boundary.
- `src/app/loading.tsx`: Global loading indicator.
- `src/app/page.tsx`: Landing page with authentication entry point.
- `src/app/(auth)/login/page.tsx`: Sign-in page.
- `src/app/(auth)/auth/callback/route.ts`: Auth callback route handler.
- `src/app/(dashboard)/layout.tsx`: Authenticated dashboard shell with navigation and header.
- `src/app/(dashboard)/dashboard/page.tsx`: Role-aware landing dashboard.
- `src/app/(dashboard)/admin/page.tsx`: Admin view placeholder.
- `src/app/(dashboard)/faculty/page.tsx`: Faculty view placeholder.
- `src/app/(dashboard)/participant/page.tsx`: Participant view placeholder.

#### 3.8 Automated Tests
- `tests/unit/env.test.ts`: Environment validation tests.
- `tests/unit/roles.test.ts`: Role resolution and permission hierarchy tests.
- `tests/unit/logger.test.ts`: Logger sanitization and secret redaction tests.
- `tests/unit/validations.test.ts`: Zod schema boundary validation tests.
- `tests/integration/auth-guards.test.ts`: Route protection and session resolution tests.
- `tests/integration/rls-policies.test.ts`: Multi-tenant isolation and RLS policy validation tests.

---

### 4. Dependencies to Install

```json
{
  "dependencies": {
    "next": "15.1.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@supabase/supabase-js": "^2.47.10",
    "@supabase/ssr": "^0.5.2",
    "drizzle-orm": "^0.38.2",
    "postgres": "^3.4.5",
    "zod": "^3.24.1",
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.5.5",
    "lucide-react": "^0.468.0",
    "server-only": "^0.0.1"
  },
  "devDependencies": {
    "typescript": "^5.7.2",
    "@types/node": "^22.10.2",
    "@types/react": "^19.0.2",
    "@types/react-dom": "^19.0.2",
    "tailwindcss": "^3.4.17",
    "postcss": "^8.4.49",
    "autoprefixer": "^10.4.20",
    "drizzle-kit": "^0.30.1",
    "vitest": "^2.1.8"
  }
}
```

*Note on Versions*: We use Next.js 15 with React 19, TypeScript 5.7, Tailwind CSS 3.4 (stable with shadcn/ui), and Drizzle ORM as specified in `03_system_architecture.md`.

---

### 5. Security & Multi-Tenancy Architecture in Phase 0

1. **Server-Only Secrets**: All private keys (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`) are wrapped with `import 'server-only'` to cause build-time failures if imported into client code.
2. **PostgreSQL Row Level Security (RLS)**:
   - `institutes`: Institute Admins view own; Super Admin views all.
   - `users`: Users view members of own institute; Super Admin views all.
   - `subjects`: Faculty view assigned; Admins view all in institute; Participants view enrolled.
   - `enrollments`: Participants view own; Faculty view assigned subject enrollments.
   - `audit_logs`: Immutable; append-only via server service role.
3. **Role Enforcement**: Authenticated session contains JWT with `role` and `institute_id`. Server Actions call `requireRole([...])` prior to executing mutations.
4. **Input Validation**: All payloads are parsed through Zod before database operations.

---

### 6. Acceptance Criteria Verification Checklist

- [ ] Next.js 15 application initializes and builds cleanly without warnings.
- [ ] TypeScript compilation (`tsc --noEmit`) passes with zero errors.
- [ ] Automated tests run via `vitest` and pass 100%.
- [ ] Multi-tenant RLS SQL migrations execute and enforce strict tenant boundaries.
- [ ] Role-based authorization rejects unauthorized requests at server boundary.
- [ ] Sensitive secrets are never exposed to the client bundle.
- [ ] Structured logging redacts secrets and formats logs as JSON.
- [ ] Participant identity and subject enrollment foundation are established.
- [ ] Application shell renders responsively on desktop and mobile.
- [ ] `/docs/phase0_security_review.md` and `/docs/phase0_implementation_record.md` are documented.
