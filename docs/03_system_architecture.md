# 03. System Architecture & Technology Stack
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Architectural Philosophy & Guiding Principles

The system architecture of **NGTA-Classroom-Automation** is designed to achieve maximum operational reliability, pedagogical determinism, multi-tenant isolation, and zero-trust security.

```mermaid
graph TB
    subgraph ClientLayer ["1. Presentation Layer (Client Browser)"]
        FacultyWeb["Faculty Dashboard (React Server/Client Components)"]
        StudentWeb["Participant Portal (Mobile Responsive Web)"]
        AdminWeb["Administrative Console"]
    end

    subgraph AppServerLayer ["2. Application & API Layer (Next.js App Router)"]
        EdgeMiddleware["Edge Middleware (Auth, Tenant Context, Rate Limiter)"]
        ServerActions["Next.js Server Actions (Mutation Operations)"]
        RouteHandlers["Next.js Route Handlers (Webhooks, File Streaming)"]
        DocGenerator["Document Engine (PDF / DOCX Generation)"]
    end

    subgraph AsyncWorkerLayer ["3. Background Job & Worker Layer"]
        JobQueue["PostgreSQL-backed Job Queue (PgBoss / Graphile Worker)"]
        EmailWorker["Email Dispatcher & Retry Handler"]
        AIWorker["AI Generation & Evaluation Worker"]
        SandboxDispatcher["Sandbox Orchestrator & Dispatcher"]
    end

    subgraph SandboxLayer ["4. Sandboxed Code Execution Infrastructure"]
        RunnerHost["Container Worker Node (Linux Kernel + gVisor)"]
        ContainerA["Sandbox Container 1 (Ephemeral, No Network)"]
        ContainerB["Sandbox Container 2 (Ephemeral, No Network)"]
    end

    subgraph ExternalServices ["5. Third-Party Managed Services"]
        GeminiAPI["Google Gemini 2.5 Flash / Pro API"]
        ResendAPI["Resend Email Delivery API"]
        GitHubAPI["GitHub Apps & REST/GraphQL API"]
    end

    subgraph DataLayer ["6. Persistence & Storage Layer"]
        PrimaryDB[(Supabase Managed PostgreSQL 16 + RLS)]
        ObjectStorage[(Supabase Object Storage / S3)]
        VectorStore[(pgvector Semantic Embeddings)]
    end

    ClientLayer --> EdgeMiddleware
    EdgeMiddleware --> ServerActions
    EdgeMiddleware --> RouteHandlers

    ServerActions --> PrimaryDB
    ServerActions --> DocGenerator
    ServerActions --> JobQueue

    RouteHandlers --> PrimaryDB
    RouteHandlers --> JobQueue

    JobQueue --> EmailWorker
    JobQueue --> AIWorker
    JobQueue --> SandboxDispatcher

    EmailWorker --> ResendAPI
    AIWorker --> GeminiAPI
    SandboxDispatcher --> RunnerHost
    RunnerHost --> ContainerA
    RunnerHost --> ContainerB
    ContainerA --> GitHubAPI

    DocGenerator --> ObjectStorage
    PrimaryDB -.-> VectorStore
```

---

### 2. Evaluated & Approved Technology Stack

| Layer / Capability | Selected Technology | Version / Specification | Architectural Rationale & Justification |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | **Next.js (App Router)** | 15.x / React 19 | Server Components minimize client bundle size; unified full-stack architecture eliminates REST boilerplate; native streaming for AI responses. |
| **Language** | **TypeScript** | 5.5+ (Strict Mode) | End-to-end type safety between database schemas, server actions, AI response models, and client components. |
| **UI Components & Styling**| **Tailwind CSS + shadcn/ui** | Tailwind v4 / Radix UI | Headless, accessible (WAI-ARIA compliant), completely customizable design system tailored for dense data dashboards and wizards. |
| **State & Form Handling** | **React Hook Form + Zod** | Zod 3.23+ | Declarative validation schemas shared identically between client-side interactive forms and server-side action validation. |
| **Database Engine** | **PostgreSQL** | 16.x (via Supabase) | Enterprise relational integrity, ACID transactions, native JSONB support, Row Level Security (RLS), and pgvector extensions. |
| **Database ORM / Client** | **Drizzle ORM** | Latest | Zero-overhead, type-safe SQL-first query builder with automatic migration generation and schema synchronization. |
| **Authentication & IAM** | **Supabase Auth** | GoTrue Engine | Secure JWT token handling, HTTP-only refresh cookies, built-in Argon2 password hashing, and SAML/OIDC SSO federation. |
| **AI / LLM Orchestration** | **Google Gemini API** | Gemini 2.5 Flash & Pro | Industry-leading 1M+ token context window, structured JSON schema enforcement, lowest latency-to-cost ratio, and advanced reasoning. |
| **Email Infrastructure** | **Resend** | REST API v2 | Developer-first transactional email with first-class React Email component templating, built-in DKIM/SPF, and webhook delivery tracking. |
| **GitHub Integration** | **GitHub App** | GitHub REST / Octokit | Secure institutional bot identity, fine-grained repository read permissions, short-lived installation access tokens. |
| **Document Generation** | **Puppeteer / React-PDF & docx** | Headless Chrome & docx.js | Pixel-perfect, CSS-rendered PDF generation for question papers and notes; standardized OpenXML `.docx` generation for faculty editing. |
| **Background Processing** | **PgBoss / BullMQ** | PostgreSQL Queue | Persistent, transactional job queue leveraging PostgreSQL transactions to eliminate dual-write hazards between database records and async tasks. |
| **Code Execution Sandbox**| **Docker + gVisor (runsc)** | Rootless / User Namespaces | Kernel-level syscall interception, zero network access, strict cgroup memory/CPU limits, ephemeral tmpfs filesystems. |
| **Object Storage** | **Supabase Storage (S3 API)**| MinIO / AWS S3 backend | Presigned temporary upload/download URLs, bucket-level encryption, CDN asset acceleration for generated PDFs and lecture materials. |

---

### 3. Component Architecture & Core System Engines

#### 3.1 Subject Configuration & Curriculum Engine
- Responsible for evaluating dynamic form dependencies ($A$ through $K$).
- Directs document ingestion (PDF, DOCX, XLSX) through an OCR and text extraction worker.
- Interfaces with the AI Orchestrator to synthesize curriculum drafts according to hour and session constraints.
- Enforces faculty review, revision diffing, and formal approval locking before session content generation is unlocked.

#### 3.2 Session Lifecycle & Delivery Engine
- Manages session progression state transitions (`NOT_STARTED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `COMPLETED`).
- Manages the Presenter Workspace: renders teleprompter-style read-aloud scripts with interactive pedagogical cues (`[EXPLAIN]`, `[ASK_STUDENTS]`, `[BOARD_WORK]`).
- Implements an **Idempotent Completion Barrier**: guarantees that marking a session complete triggers material packaging, assignment generation, and email broadcasting exactly once per session.

#### 3.3 Theory Grading & Semantic Evaluation Engine
- Parses participant submissions into objective parts (MCQs, Matching) and subjective parts (Scenario-based paragraph answers).
- Evaluates objective sections deterministically in memory (zero LLM token cost).
- Dispatches paragraph answers to Gemini 2.5 Flash using structured rubrics, extracting correct concepts, missing concepts, fallacies, and qualitative feedback.
- Computes final composite score out of 10.0 and issues performance reports.

#### 3.4 GitHub Code Evaluation & Sandbox Orchestrator
- Validates repository accessibility and confirms existence of targeted solution files.
- Generates a transient evaluation job containing student repo, commit SHA, problem test specifications, and execution constraints.
- Dispatches execution to an isolated worker running under gVisor.
- Aggregates stdout, stderr, execution duration, and exit codes; feeds metrics into an AI code-review prompt for stylistic and architectural critique.

#### 3.5 Examination & Blueprint Engine
- Accepts faculty exam parameters (topics, question distribution, marks, Bloom's cognitive weightings).
- Generates balanced question papers, marking keys, and coverage blueprints.
- Renders publication-ready PDF and editable Word DOCX documents for printing and institutional archival.

---

### 4. Data Flow Pipelines: Synchronous vs. Asynchronous

To guarantee sub-second UI responsiveness, all long-running operations (AI generation, document rendering, sandboxed code execution, batch emailing) are handled asynchronously via background job workers.

```mermaid
sequenceDiagram
    autonumber
    actor Faculty as Faculty Member
    participant NextClient as Next.js Web Client
    participant ServerAct as Next.js Server Action
    participant PG as PostgreSQL Database
    participant Queue as Job Queue (PgBoss)
    participant Worker as Background Worker Pool
    participant Gemini as Gemini AI API
    participant Resend as Resend Email Service

    Faculty->>NextClient: Click "Mark Session Completed"
    NextClient->>ServerAct: completeSessionAction(sessionId, idempotencyKey)
    
    rect rgb(240, 248, 255)
        Note over ServerAct,PG: Synchronous Fast Path (< 150ms)
        ServerAct->>PG: Acquire Transaction Advisory Lock
        ServerAct->>PG: Check Idempotency Key
        ServerAct->>PG: Update session.status = 'COMPLETED'
        ServerAct->>Queue: Enqueue 'SESSION_COMPLETION_PIPELINE' Job
        ServerAct->>PG: Commit Transaction & Release Lock
    end
    
    ServerAct-->>NextClient: Return Immediate Success Response
    NextClient-->>Faculty: Display "Session Completed - Background Processing"

    rect rgb(255, 250, 240)
        Note over Queue,Worker: Asynchronous Background Pipeline
        Queue->>Worker: Dequeue 'SESSION_COMPLETION_PIPELINE' Job
        Worker->>Gemini: Generate Theory Assignment (4 MCQs, Match, 2 Scenarios)
        Gemini-->>Worker: Return Structured Assignment JSON
        Worker->>Gemini: Generate Practical Assignment (3 Tiers)
        Gemini-->>Worker: Return Structured Practical JSON
        Worker->>PG: Insert Assignments & Participant Notes
        Worker->>Queue: Enqueue 'DISPATCH_COHORT_EMAILS' Job
        Queue->>Worker: Dequeue 'DISPATCH_COHORT_EMAILS'
        Worker->>Resend: Send Batch Transactional Emails to Enrolled Students
        Resend-->>Worker: Batch Accepted (Message IDs returned)
        Worker->>PG: Update Email Audit Logs to 'DELIVERED'
    end
```

---

### 5. Caching, Concurrency & Performance Strategy

1. **Next.js Full Route & Data Caching**:
   - Course overview pages and published participant notes utilize Incremental Static Regeneration (ISR) with tag-based revalidation (`revalidateTag('subject-notes-${subjectId}')`).
   - Private student gradebooks and live faculty grading queues bypass cache (`no-store`) to prevent stale grade displays.
2. **Database Connection Pooling**:
   - Supabase Transaction-mode PgBouncer handles up to 10,000 concurrent client connections without PostgreSQL backend connection exhaustion.
3. **LLM Response Caching**:
   - Model answer keys, static rubric definitions, and common curriculum templates are indexed and cached by cryptographic hash in PostgreSQL, avoiding redundant LLM generation expenses for identical syllabus inputs.
4. **Rate Limiting & Abuse Prevention**:
   - Edge-based Upstash Redis / Cloudflare Rate Limiter enforces per-user request ceilings:
     - AI Generation triggers: Max 10 requests per minute per faculty.
     - Student Submissions: Max 5 submissions per 10 minutes per assignment.
     - Public API / Webhooks: Signature verification + IP throttling.
