# 14. Deployment Architecture, Infrastructure & DevOps
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Cloud Infrastructure Topology

The production infrastructure of **NGTA-Classroom-Automation** is deployed across specialized cloud platforms optimized for serverless edge execution, relational database integrity, and isolated sandboxed workloads.

```mermaid
graph TB
    subgraph EdgeCDN ["Edge & Ingress Layer (Cloudflare & Vercel Edge)"]
        DNS["Institutional DNS / Custom Domains"]
        WAF["Cloudflare WAF & DDoS Shield"]
        VercelEdge["Vercel Edge Network (Route Matching & Middleware)"]
    end

    subgraph AppCompute ["Application Compute Tier (Vercel Serverless / Node.js)"]
        NextServer["Next.js 15 Web Application Server"]
        DocServer["Document Rendering Engine (Puppeteer Serverless)"]
    end

    subgraph WorkerPool ["Asynchronous Processing Tier (Dedicated ECS / Fly.io)"]
        PgBossDaemon["PgBoss Background Worker Pool (Node.js 22 LTS)"]
        EmailDispatcher["Resend Batch Email Dispatcher"]
        AIDispatcher["Gemini AI Async Orchestration Worker"]
    end

    subgraph SandboxCluster ["Air-Gapped Sandbox Cluster (AWS EC2 / Hetzner Metal)"]
        RunnerMaster["Sandbox Orchestration Daemon"]
        gVisorNode1["Worker Node A: Linux Kernel + gVisor (runsc)"]
        gVisorNode2["Worker Node B: Linux Kernel + gVisor (runsc)"]
    end

    subgraph ManagedData ["Managed Persistence Tier (Supabase)"]
        PostgreSQL[("Supabase Managed PostgreSQL 16 (Multi-AZ HA)")]
        PgBouncer["PgBouncer Connection Pooler (Transaction Mode)"]
        S3Storage[("Supabase Object Storage (S3 API - Encrypted Buckets)")]
    end

    subgraph ExternalSaaS ["External SaaS Platforms"]
        GeminiCloud["Google Gemini 2.5 API (Google Cloud AI)"]
        ResendSaaS["Resend Email Delivery Cloud"]
        GitHubSaaS["GitHub REST / GraphQL API"]
    end

    DNS --> WAF --> VercelEdge --> NextServer
    NextServer --> PgBouncer --> PostgreSQL
    NextServer --> DocServer
    NextServer --> S3Storage

    PostgreSQL --> PgBossDaemon
    PgBossDaemon --> EmailDispatcher --> ResendSaaS
    PgBossDaemon --> AIDispatcher --> GeminiCloud
    PgBossDaemon --> RunnerMaster

    RunnerMaster --> gVisorNode1
    RunnerMaster --> gVisorNode2
    RunnerMaster -.-> GitHubSaaS
```

---

### 2. Infrastructure Component Matrix

| Infrastructure Layer | Hosting Provider / Engine | Scaling Model | High Availability & Resilience |
| :--- | :--- | :--- | :--- |
| **Web & API Server** | **Vercel Serverless (Next.js 15)** | Auto-scaling (0 to thousands of concurrent requests). | Multi-region edge failover; sub-50ms cold starts. |
| **Relational Database**| **Supabase (AWS us-east-1)** | PostgreSQL 16 on dedicated compute (m6g.xlarge). | Automated daily snapshots, 7-day Point-In-Time-Recovery (PITR), Read Replicas. |
| **Background Workers** | **Fly.io / AWS ECS Fargate** | Horizontal auto-scaler based on queue depth. | Multiple distinct worker instances across Availability Zones. |
| **Code Sandbox Runner**| **Dedicated Linux VM Pool** | Worker pool scaling dynamically based on submission bursts. | gVisor runtime installed on hardened Ubuntu Linux host with cgroups v2 enabled. |
| **Object Storage** | **Supabase Storage (AWS S3)** | Infinite elastic cloud storage. | 99.999999999% (11 9s) durability, multi-AZ replication. |
| **AI Processing** | **Google Cloud Gemini API** | Enterprise quota tier (1,000+ RPM). | Global Google infrastructure with automated rate-limit backoff. |

---

### 3. Environment Configuration & Secret Inventory

The system maintains distinct environments: `development`, `staging`, and `production`. The following environment variables are mandatory:

```bash
# ==============================================================================
# CORE PLATFORM CONFIGURATION
# ==============================================================================
NODE_ENV="production"
NEXT_PUBLIC_APP_URL="https://classroom.institution.edu"
APP_SECRET_KEY="enc_aes256_master_key_for_sensitive_payloads..."

# ==============================================================================
# SUPABASE PERSISTENCE & AUTHENTICATION
# ==============================================================================
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." # Strictly server-only
DATABASE_URL="postgresql://postgres.your-project:[PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.your-project:[PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# ==============================================================================
# GOOGLE GEMINI AI CONFIGURATION
# ==============================================================================
GEMINI_API_KEY="AIzaSyA..."
GEMINI_PRIMARY_MODEL="gemini-2.5-pro"
GEMINI_FAST_MODEL="gemini-2.5-flash"

# ==============================================================================
# RESEND EMAIL INFRASTRUCTURE
# ==============================================================================
RESEND_API_KEY="re_123456789..."
RESEND_FROM_EMAIL="NextGen Classroom <notifications@classroom.institution.edu>"
RESEND_WEBHOOK_SECRET="whsec_..."

# ==============================================================================
# GITHUB APP INTEGRATION
# ==============================================================================
GITHUB_APP_ID="987654"
GITHUB_APP_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA..."
GITHUB_WEBHOOK_SECRET="gh_webhook_secret_hash..."

# ==============================================================================
# SANDBOX RUNNER CLUSTER
# ==============================================================================
SANDBOX_RUNNER_SECRET="runner_auth_token_..."
SANDBOX_MAX_CONCURRENT_JOBS="8"
SANDBOX_TIMEOUT_SECONDS="10"
```

---

### 4. Continuous Integration & Deployment (CI/CD) Workflow

```mermaid
graph LR
    PR[Developer Pull Request] --> CI_Lint[1. Biome / ESLint & TypeCheck]
    CI_Lint --> CI_Unit[2. Vitest Unit & Schema Tests]
    CI_Unit --> CI_Sandbox[3. Docker / gVisor Integration Tests]
    CI_Sandbox --> CI_Preview[4. Deploy Ephemeral Vercel Preview]
    CI_Preview --> CI_E2E[5. Playwright E2E Suite]
    CI_E2E --> Merge[Merge to main]
    Merge --> CD_Prod[Deploy to Production + Supabase DB Migrations]
```

1. **Automated Migration Execution**: Database schema changes are managed via Drizzle migrations (`drizzle-kit migrate`). Migrations execute as a pre-deploy release step before new application containers receive traffic.
2. **Zero-Downtime Rollouts**: Next.js deployments on Vercel utilize immutable atomic deployments; traffic switches instantly once health checks pass.

---

### 5. Telemetry, Monitoring & Disaster Recovery

- **Application Performance & Error Monitoring**: Sentry integration tracks unhandled exceptions, client-side crashes, and server-side errors with complete stack traces and release tracking.
- **Structured Logging**: Axiom / Datadog ingests structured JSON logs from Next.js server actions and background workers.
- **Disaster Recovery Objectives**:
  - **Recovery Point Objective (RPO)**: $< 1\text{ hour}$ (Continuous PostgreSQL WAL archiving via Supabase PITR).
  - **Recovery Time Objective (RTO)**: $< 4\text{ hours}$ (Automated terraform infrastructure reproduction in secondary cloud region).
