# NextGen Classroom Automation System (NGTA-Classroom-Automation)
## Master Architecture, Design Specifications & Implementation Blueprint

---

### Executive Overview

The **NextGen Classroom Automation System (NGTA-Classroom-Automation)** is an enterprise-grade academic lifecycle orchestration platform designed for higher education institutions, technical bootcamps, and corporate training academies. The platform eliminates friction across the entire instructional lifecycle by integrating generative AI, sandboxed code execution, structured assessment rubrics, and automated institutional communications.

From subject configuration, AI-assisted curriculum synthesis, and word-by-word presenter script generation to idempotent session delivery, automated grading of free-form theory and GitHub-submitted code, and Bloom’s taxonomy-aligned exam paper construction—the system operates with absolute determinism, strict faculty-in-the-loop oversight, and rigorous enterprise security.

---

### Master Architectural Blueprint

```mermaid
graph TD
    subgraph Client Tier ["Client Tier (Next.js 15 / React 19 / Tailwind CSS / shadcn/ui)"]
        FacultyUI["Faculty Dashboard & Workspace"]
        StudentUI["Participant / Student Portal"]
        AdminUI["Institute & Super Admin Console"]
    end

    subgraph Edge & API Tier ["Edge & Server Tier (Next.js App Router)"]
        Gateway["Reverse Proxy / Edge Middleware / Auth Guards"]
        ServerActions["Server Actions & API Routes"]
        DocEngine["Document Engine (PDF / DOCX Generation)"]
    end

    subgraph Core Engines ["Core Business Engines"]
        SubjectCurriculumEngine["Curriculum & Subject Engine"]
        SessionLifecycleEngine["Session Delivery & Completion Engine (Idempotent)"]
        TheoryEvalEngine["Theory Grading Engine (Rubric & Semantic Concepts)"]
        ExamEngine["Examination Engine (Bloom's Taxonomy & Blueprints)"]
    end

    subgraph External & Background Services ["External Services & Asynchronous Workers"]
        AIOrchestrator["AI Orchestrator (Google Gemini 2.5 Flash / Pro API)"]
        ResendEmail["Resend Email Service (DKIM/SPF, Webhook Tracking)"]
        SandboxWorker["Sandboxed Code Runner (Docker / gVisor / Firecracker)"]
        GitHubAPI["GitHub REST & GraphQL API (GitHub App Integration)"]
    end

    subgraph Data & Storage Tier ["Data & Security Tier (Supabase / Managed PostgreSQL)"]
        DB[(PostgreSQL 16 Relational DB + Row Level Security)]
        Storage[(Supabase S3-Compatible Object Storage)]
        AuditVault[(Immutable Audit & Event Logs)]
    end

    FacultyUI --> Gateway
    StudentUI --> Gateway
    AdminUI --> Gateway

    Gateway --> ServerActions
    ServerActions --> SubjectCurriculumEngine
    ServerActions --> SessionLifecycleEngine
    ServerActions --> TheoryEvalEngine
    ServerActions --> ExamEngine
    ServerActions --> DocEngine

    SubjectCurriculumEngine --> AIOrchestrator
    SessionLifecycleEngine --> ResendEmail
    SessionLifecycleEngine --> DB
    TheoryEvalEngine --> AIOrchestrator
    ExamEngine --> AIOrchestrator

    ServerActions --> GitHubAPI
    GitHubAPI --> SandboxWorker
    SandboxWorker --> DB

    ServerActions --> DB
    ServerActions --> Storage
    ServerActions --> AuditVault
```

---

### Documentation Map & Structure

The repository documentation is structured into specialized, deep-dive architectural specifications. Each document serves as an immutable contract for engineering implementation:

| Document | Title | Purpose & Primary Focus |
| :--- | :--- | :--- |
| **[01_product_requirements.md](./01_product_requirements.md)** | Product Requirements Document | Functional requirements, A–K subject configuration logic, curriculum generation, session completion hooks, assignment structures, and UI specs. |
| **[02_user_roles_and_permissions.md](./02_user_roles_and_permissions.md)** | User Roles & Access Control | RBAC & ABAC model, multi-tenancy isolation boundaries (Super Admin, Institute Admin, Faculty, Participant), and permission inheritance. |
| **[03_system_architecture.md](./03_system_architecture.md)** | System Architecture & Technology Stack | Full-stack technical stack, architecture diagrams, component boundaries, synchronous vs. asynchronous execution, and data flows. |
| **[04_database_schema.md](./04_database_schema.md)** | Database Schema & Data Modeling | Relational schema, tables, foreign keys, indexes, check constraints, RLS policies, soft-deletion strategies, and Mermaid ER diagram. |
| **[05_application_workflows.md](./05_application_workflows.md)** | Application Workflows & State Machines | State machines and sequence diagrams for Subject, Curriculum, Session, Assignment, Submission, Evaluation, and Exam lifecycles. |
| **[06_ai_architecture.md](./06_ai_architecture.md)** | AI Architecture & LLM Orchestration | Gemini 2.5 Flash/Pro integration, structured JSON output validation, versioning, fallback strategies, latency optimization, and cost governance. |
| **[07_ai_prompt_library.md](./07_ai_prompt_library.md)** | Production AI Prompt Library | Master versioned prompt templates for all 11 system AI capabilities with strict JSON schemas and system rules. |
| **[08_assignment_and_grading_engine.md](./08_assignment_and_grading_engine.md)** | Assignment & Grading Engine | Theory grading pipeline (4 MCQs, Match, 2 Scenarios, Practical task), semantic concept extraction, rubric scoring, and feedback generation. |
| **[09_github_code_evaluation_architecture.md](./09_github_code_evaluation_architecture.md)** | GitHub Code Evaluation & Sandbox | Sandboxed execution engine (gVisor/Docker), resource limits (CPU/Memory/Network/FS), AST analysis, automated test execution, and security. |
| **[10_exam_engine.md](./10_exam_engine.md)** | Examination Engine & Blueprinting | Exam blueprints, Bloom's taxonomy distribution, Question Bank integration, model answers, rubric generation, and PDF/DOCX rendering. |
| **[11_email_architecture.md](./11_email_architecture.md)** | Email Architecture & Delivery | Resend integration, React Email templates, idempotent queueing, delivery status webhooks, exponential backoff, and audit trails. |
| **[12_security_architecture.md](./12_security_architecture.md)** | Security Architecture & Compliance | Multi-tenant data isolation, credential handling, prompt injection defense, file upload sanitization, AST checks, and audit logging. |
| **[13_testing_strategy.md](./13_testing_strategy.md)** | Quality Assurance & Testing Strategy | Unit testing, integration testing, end-to-end Playwright tests, AI deterministic evaluation validation, and sandbox penetration testing. |
| **[14_deployment_architecture.md](./14_deployment_architecture.md)** | Deployment, CI/CD & Infrastructure | Hosting on Vercel, Supabase, isolated worker infrastructure, GitHub Actions CI/CD pipelines, telemetry, and disaster recovery. |
| **[15_implementation_roadmap.md](./15_implementation_roadmap.md)** | Phased Implementation Roadmap | 9-phase engineering delivery plan with features, database migrations, APIs, UI components, AI prompts, tests, and acceptance criteria. |
| **[16_risks_and_open_questions.md](./16_risks_and_open_questions.md)** | Risks, Trade-offs & Open Questions | Comprehensive analysis of architectural ambiguities, business risks, and engineering trade-offs with recommended default decisions. |

---

### Core Architectural Principles

1. **Faculty-in-the-Loop Governance**: AI generates, accelerates, and proposes; faculty reviews, modifies, and authorizes. No AI-generated curriculum, exam, or script becomes final institutional content without explicit faculty approval.
2. **Strict Idempotency**: Session completion, assignment distribution, grading runs, and email broadcasts are strictly idempotent. Re-triggering a session completion hook will never produce duplicate student assignments or duplicate email broadcasts.
3. **Zero-Trust Code Execution**: Participant code is executed exclusively inside ephemeral, network-isolated, resource-constrained microVMs/sandboxes. The primary web/API application server never compiles or executes student code.
4. **Structured Semantic Output**: All LLM interactions enforce structured outputs adhering to strict Zod and JSON Schema definitions. Unstructured, hallucinatory, or malformed responses are caught and retried before hitting business logic.
5. **Multi-Tenant Row Level Security (RLS)**: PostgreSQL Row Level Security enforces institutional multi-tenancy at the database kernel level, preventing cross-tenant leakage even in the event of application-layer defects.
6. **Defensive Auditability**: Every prompt, completion, model version, rubric modification, student submission, sandbox execution log, and grade calculation is permanently tracked with cryptographic or immutable audit trails.
