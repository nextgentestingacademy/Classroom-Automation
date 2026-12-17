# 02. User Roles, Multi-Tenancy & Access Control (RBAC / ABAC)
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Role Definitions & Hierarchy

The system enforces a multi-tiered Role-Based and Attribute-Based Access Control (RBAC/ABAC) model designed for institutional hierarchy, strict data compartmentalization, and seamless extensibility.

```mermaid
graph TD
    SuperAdmin["Super Admin (Platform Level)"]
    InstituteAdmin["Institute Admin (Tenant Level)"]
    Faculty["Faculty Member (Course / Department Level)"]
    Participant["Participant / Student (Enrollment Level)"]
    
    subgraph Future Extensions ["Future Role Extensions"]
        TA["Teaching Assistant (TA)"]
        Examiner["External Examiner"]
        Auditor["Accreditation Auditor"]
    end

    SuperAdmin -->|Manages Platform & Institutes| InstituteAdmin
    InstituteAdmin -->|Manages Departments & Roster| Faculty
    Faculty -->|Teaches & Evaluates| Participant
    
    Faculty -.->|Delegates Grading| TA
    InstituteAdmin -.->|Grants Read-Only Audit| Auditor
    InstituteAdmin -.->|Grants Paper Review| Examiner
```

#### 1.1 Core Initial Roles

1. **Super Admin (Platform Level)**:
   - Global root operator responsible for multi-tenant provisioning, institutional subscriptions, system health monitoring, global LLM model configurations, and platform-wide audit review.
   - Does not access student personally identifiable information (PII) unless required for formal technical support under institutional consent.

2. **Institute Admin (Tenant Level)**:
   - Administrative head or academic registrar for a single institute/tenant.
   - Manages academic departments, faculty roster, student batch enrollments, academic term calendars, and institutional branding/email templates.
   - Has full visibility over all subjects, sessions, grades, and communications within their assigned `institute_id`.

3. **Faculty Member (Subject & Section Level)**:
   - Course instructor or professor responsible for configuring assigned subjects, approving curricula, delivering lectures, generating presenter scripts, and overseeing assignment evaluations and examinations.
   - Has full operational control over assigned subjects and enrolled participant cohorts.

4. **Participant (Enrolled Student Level)**:
   - Student or trainee enrolled in one or more subjects within an institute.
   - Can access published notes, submit theory and practical assignments, view personal grades and feedback, and review approved examination resources.
   - Is strictly prevented from viewing other participants' submissions, pending answer keys, unpublished exam papers, or presenter scripts.

#### 1.2 Future Extensibility Roles (Architectural Hooks)

The authorization schema is designed so new roles can be enabled via database seed configurations without schema rewrites:
- **Teaching Assistant (TA)**: Inherits grading and lab assistance permissions for designated practical sessions under faculty supervision, with read-only access to curricula and presenter scripts.
- **External Examiner**: Granted time-bounded, read-only access to approved examination papers, model answers, blueprints, and blinded sample evaluation records for moderation.
- **Accreditation Auditor**: Granted read-only export access to curriculum version histories, assessment rubrics, Bloom’s taxonomy distribution matrices, and institutional grade analytics.

---

### 2. Permissions Matrix (CRUD & Operational Actions)

The following matrix defines the atomic permissions across core system entities:

| Entity / Resource | Action | Super Admin | Institute Admin | Faculty Member | Participant / Student |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Institute Profile** | Create / Update / Delete | Full | Tenant Read/Update | Read (Own Institute) | Read (Basic Profile) |
| **User Onboarding** | Invite / Deactivate Users | Global | Tenant Users Only | Enroll Students in Course | None |
| **Subject Configuration** | Create / Edit / Delete | Full | Tenant Scope | Assigned Courses Only | None |
| **Curriculum** | Generate / Edit Draft | Full | Tenant Scope | Assigned Courses Only | None |
| **Curriculum Approval** | Formal Version Sign-off | Full | Tenant Scope | Assigned Courses Only | None |
| **Presenter Scripts** | Generate / View / Edit | Full | Tenant Scope | Assigned Courses Only | **Forbidden** |
| **Participant Notes** | Generate / Edit / Publish | Full | Tenant Scope | Assigned Courses Only | View (If Published) |
| **Session Lifecycle** | Update Status (Complete) | Full | Tenant Scope | Assigned Courses Only | Read Status |
| **Theory Assignment** | Generate / Edit / Publish | Full | Tenant Scope | Assigned Courses Only | View (If Published) |
| **Theory Submission** | Submit / Resubmit | Full (Debug) | None | View All Cohort | Submit Own Only |
| **Theory Evaluation** | Auto-Grade / Override | Full | Tenant Scope | Assigned Courses Only | View Own Results |
| **Practical Assignment** | Generate / Edit / Publish | Full | Tenant Scope | Assigned Courses Only | View (If Published) |
| **GitHub Submission** | Submit Repo + File Path | Full (Debug) | None | View All Cohort | Submit Own Only |
| **Sandbox Code Run** | Trigger / View Sandbox Logs | Full | Tenant Scope | Assigned Courses Only | View Filtered Output |
| **Exam Blueprint & Paper**| Generate / Edit / Approve | Full | Tenant Scope | Assigned Courses Only | **Forbidden** (Pre-Exam) |
| **Model Answers** | Generate / View / Export | Full | Tenant Scope | Assigned Courses Only | View Post-Exam (If Enabled) |
| **Question Bank** | Create / Search / Re-use | Full | Tenant Scope | Tenant / Assigned | **Forbidden** |
| **Email Logs & Webhooks** | View Delivery Status | Full | Tenant Scope | Assigned Courses Only | View Own Notifications |
| **Audit Logs** | Query Audit Vault | Full (All) | Tenant Scope | Course Scope (Restricted)| **Forbidden** |

---

### 3. Multi-Tenancy Architecture & Isolation Boundaries

#### 3.1 Tenant Identification Strategy
Multi-tenancy is structured around the `institute_id` UUID attribute present on every tenant-scoped entity in the PostgreSQL schema.
- All requests entering the application edge middleware resolve the authenticated user's `institute_id` and active `role` directly from the validated Supabase JWT claims.
- The active `institute_id` is set as a PostgreSQL session configuration variable:
  ```sql
  SET LOCAL app.current_institute_id = 'e7b0c345-42a1-4cf5-b1a9-3fa4e1c7f991';
  SET LOCAL app.current_user_id = 'a1c873f2-89b1-4f12-9c1a-2fa9c8b7d6e4';
  SET LOCAL app.current_user_role = 'FACULTY';
  ```

#### 3.2 Row Level Security (RLS) Enforcement
PostgreSQL Row Level Security policies guarantee that even if a developer omits a `WHERE institute_id = :id` clause in a raw query, cross-tenant data leakage is physically impossible at the database engine level.

##### Exemplary RLS Policies for Multi-Tenancy:
```sql
-- Enable RLS on core tables
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_submissions ENABLE ROW LEVEL SECURITY;

-- Subjects Policy: Institute Admins see all; Faculty see assigned; Students see enrolled
CREATE POLICY subjects_isolation_policy ON subjects
    FOR ALL
    USING (
        -- Super Admin bypasses tenant filter
        auth.jwt() ->> 'role' = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                -- Institute Admin sees all institute subjects
                auth.jwt() ->> 'role' = 'INSTITUTE_ADMIN'
                -- Faculty sees subjects where they are the assigned instructor
                OR (auth.jwt() ->> 'role' = 'FACULTY' AND faculty_id = auth.uid())
                -- Participants see subjects where they have an active enrollment
                OR (auth.jwt() ->> 'role' = 'PARTICIPANT' AND id IN (
                    SELECT subject_id FROM enrollments WHERE participant_id = auth.uid() AND status = 'ACTIVE'
                ))
            )
        )
    );

-- Submissions Policy: Students only see their own submissions; Faculty see cohort submissions
CREATE POLICY submissions_isolation_policy ON assignment_submissions
    FOR ALL
    USING (
        auth.jwt() ->> 'role' = 'SUPER_ADMIN'
        OR (
            institute_id = (auth.jwt() ->> 'institute_id')::uuid
            AND (
                auth.jwt() ->> 'role' = 'INSTITUTE_ADMIN'
                OR (auth.jwt() ->> 'role' = 'FACULTY' AND subject_id IN (
                    SELECT id FROM subjects WHERE faculty_id = auth.uid()
                ))
                OR (auth.jwt() ->> 'role' = 'PARTICIPANT' AND participant_id = auth.uid())
            )
        )
    );
```

---

### 4. Enforcement Layers (Defense in Depth)

The platform enforces security across three decoupled layers:

```mermaid
graph LR
    Req[Incoming HTTP Request] --> Layer1["Layer 1: Edge Middleware (JWT & Route Guards)"]
    Layer1 --> Layer2["Layer 2: Server Action / Service Layer (Zod & Business Rules)"]
    Layer2 --> Layer3["Layer 3: Database Engine (PostgreSQL Row Level Security)"]
    Layer3 --> Resp[Processed Data Response]
```

1. **Layer 1: Edge Middleware (Route Guards)**:
   - Next.js edge middleware inspects incoming HTTP requests before execution.
   - Redirects unauthenticated requests to `/login`.
   - Validates role claims against target route patterns (e.g., `/admin/*` requires `SUPER_ADMIN` or `INSTITUTE_ADMIN`; `/faculty/*` requires `FACULTY`).
2. **Layer 2: Application Server Action / Service Layer**:
   - Each Server Action extracts the authenticated user context from Supabase server auth.
   - Validates payload attributes against strict Zod schemas.
   - Enforces contextual Attribute-Based Access Control (e.g., verifying that the faculty member is actively assigned to the subject before allowing session completion triggers).
3. **Layer 3: Database Kernel (PostgreSQL RLS)**:
   - Final bastion of enforcement. All database connection pools or client sessions operate under constrained RLS roles.
   - Guarantees zero leakage across institute boundaries and participant privacy partitions.

---

### 5. Authentication & Session Lifecycle

- **Identity Provider**: Supabase Auth backed by PostgreSQL `auth.users`.
- **Authentication Modes**:
  - Email + Password with Argon2 hashing and institutional email domain restriction.
  - Institutional Single Sign-On (SSO) via SAML 2.0 / OIDC (Google Workspace, Microsoft Entra ID).
- **Session Tokens**:
  - Stateless JSON Web Tokens (JWT) with 15-minute expiration containing custom claims:
    ```json
    {
      "sub": "a1c873f2-89b1-4f12-9c1a-2fa9c8b7d6e4",
      "email": "faculty.john@institute.edu",
      "role": "FACULTY",
      "institute_id": "e7b0c345-42a1-4cf5-b1a9-3fa4e1c7f991",
      "first_name": "John",
      "last_name": "Doe"
    }
    ```
  - Rotating Refresh Tokens stored in HTTP-only, `Secure`, `SameSite=Lax` cookies with strict 7-day expiration and automatic reuse detection/revocation.
