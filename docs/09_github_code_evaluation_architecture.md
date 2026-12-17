# 09. GitHub Code Evaluation & Sandboxed Execution Architecture
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Zero-Trust Security Philosophy

> **CRITICAL SECURITY MANDATE**:
> Participant-submitted code must **NEVER** be compiled, executed, or evaluated directly on the primary web application server, background job host, or database cluster. All student code is inherently untrusted and potentially malicious (e.g., fork bombs, cryptominers, reverse shells, directory traversal, credential harvesting).

To protect institutional infrastructure, NGTA implements a **Defense-in-Depth Sandboxed Execution Architecture** utilizing Linux namespaces, cgroups v2, and the **Google gVisor (`runsc`)** application kernel.

```mermaid
graph TB
    subgraph WebTier ["Primary Web & Job Server (Untrusted Ingestion)"]
        NextAPI["Next.js Submission Route"]
        GHApp["GitHub App Client (Octokit)"]
        TaskQueue["PostgreSQL Job Queue (PgBoss)"]
    end

    subgraph WorkerTier ["Isolated Sandbox Runner Worker Node"]
        WorkerDaemon["Runner Agent Daemon (Go / Node.js)"]
        StaticAnalyzer["Pre-Flight Static AST Analyzer"]
        ContainerRuntime["Container Engine (Docker with gVisor / runsc)"]
        
        subgraph EphemeralSandbox ["Ephemeral Isolated Sandbox Container"]
            direction TB
            Limits["cgroups v2: 1 CPU, 512MB RAM, 10s Timeout"]
            NetCut["--network none (Air-Gapped)"]
            TmpFS["Read-Only Root + tmpfs Mount"]
            NoPriv["cap-drop ALL + User: nobody"]
            CodeExec["Compiler / Test Runner (pytest / jest / junit)"]
        end
    end

    subgraph FeedbackPipeline ["Post-Execution Feedback & AI Review"]
        MetricAgg["Metrics Aggregator (stdout, stderr, exit code)"]
        GeminiReview["Gemini 2.5 Flash Code Quality Reviewer"]
        DatabasePersist["Persist to evaluations Table"]
        StudentNotify["Resend Email + Portal Update"]
    end

    NextAPI --> GHApp
    GHApp -->|Validate Repo & Pin SHA| NextAPI
    NextAPI --> TaskQueue
    TaskQueue --> WorkerDaemon

    WorkerDaemon --> StaticAnalyzer
    StaticAnalyzer -->|AST Validation Passes| ContainerRuntime
    ContainerRuntime --> EphemeralSandbox
    EphemeralSandbox --> MetricAgg

    MetricAgg --> GeminiReview
    GeminiReview --> DatabasePersist
    DatabasePersist --> StudentNotify
```

---

### 2. Sandboxed Code Execution Controls

Every execution run is isolated using the following system parameters:

| Sandbox Dimension | Enforcement Mechanism | Security Specification | Rationale |
| :--- | :--- | :--- | :--- |
| **Kernel Isolation** | **gVisor (`runsc`)** | User-space kernel intercepts all system calls. | Prevents container breakouts, kernel privilege escalation, and zero-day kernel exploits. |
| **CPU Limit** | **cgroups v2** | Strict quota: `1.0 CPU` (100,000 / 100,000 µs). | Prevents CPU starvation and crypto-jacking. |
| **Memory Limit** | **cgroups v2** | `memory: 512MB`, `memory-swap: 512MB` (swap disabled). | Blocks memory exhaustion and fork bomb heap inflation. |
| **Execution Timeout** | **Hard Watchdog Timer** | `timeout: 10 seconds` (`SIGTERM`, followed by `SIGKILL` at 12s). | Terminates infinite loops and intentional deadlocks. |
| **Network Egress** | **Linux Network Namespaces**| `--network none` (complete air-gap). | Prevents data exfiltration, reverse shells, and botnet DDoS participation. |
| **Filesystem Isolation** | **Ephemeral `tmpfs`** | Root filesystem mounted as `read-only`. Writable workspace mounted on 64MB memory-backed `tmpfs`. | Prevents host disk tampering, malware persistence, and cross-run contamination. |
| **Process Privileges** | **Linux Capabilities & User**| Drop all capabilities (`--cap-drop=ALL`), run as unprivileged UID `10001` (`nobody`), `--security-opt=no-new-privileges`. | Blocks `setuid` binaries and root privilege escalation. |
| **Post-Execution Cleanup**| **Automated Tear-Down** | Container destroyed immediately (`--rm`); temporary workspace cryptographically wiped (`shred -u` / `rm -rf`). | Guarantees zero residual state between participant submissions. |

---

### 3. GitHub Integration & Repository Ingestion

#### 3.1 GitHub App Protocol
- NGTA authenticates via an official **GitHub App** installed on student or institutional organizations.
- Generates short-lived (1-hour) GitHub Installation Access Tokens with scoped, read-only repository contents permissions.

#### 3.2 Submission Validation Pipeline
1. **URL Sanitization & Regex Check**:
   - Matches: `^https:\/\/github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)$`
2. **Commit SHA Pinning**:
   - Before executing code, the system queries the GitHub REST API (`GET /repos/{owner}/{repo}/commits`) to resolve the exact **Head Commit SHA**.
   - The submission is bound permanently to this SHA. Any subsequent pushes to the repository do not affect the graded attempt, preventing tampering after deadlines.
3. **Target File Inspection**:
   - Confirms target file existence (e.g., `src/solutions/lab1.py`).
   - File size ceiling: 500 KB (rejects binary blobs or massive obfuscated files).
   - Verifies file extension matches course configuration (`.py`, `.ts`, `.java`, `.cpp`).

---

### 4. End-to-End Evaluation Pipeline

#### 4.1 Step 1: Pre-Flight Static Analysis (AST Inspection)
Before container creation, the worker analyzes the source code AST (Abstract Syntax Tree) to detect obvious forbidden modules:
- Python: Blocks `os.system`, `subprocess`, `socket`, `pty`, `ctypes`, `__import__('builtins').eval`.
- Node.js: Blocks `child_process`, `cluster`, `v8`, `net`, `dgram`.
*If forbidden imports are detected, the submission fails immediately without consuming sandbox resources.*

#### 4.2 Step 2: Test Runner Orchestration
The sandbox container mounts:
1. Student submission file (read-only).
2. Institutional test harness containing:
   - **Visible Test Cases (3 per tier)**: Provided to students during lab.
   - **Hidden Test Cases (3 per tier)**: Used exclusively for official grading to prevent hard-coded output mocks.

#### 4.3 Step 3: Grading & Scoring Rubric (Total: 10.0 Marks)

| Evaluation Pillar | Component | Weight | Criteria |
| :--- | :--- | :---: | :--- |
| **Functional Correctness** | Tier 1: Very Easy Question | 1.5 Marks | Passes 100% of visible and hidden unit tests. |
| (Automated Unit Tests) | Tier 2: Easy Question | 2.0 Marks | Passes 100% of visible and hidden unit tests. |
| | Tier 3: Difficult Question | 2.5 Marks | Passes 100% of visible and hidden unit tests. |
| **Code Quality & Architecture**| AI Code Review (Prompt 09) | 2.0 Marks | Idiomatic style, naming conventions, modularity, type hints. |
| **Algorithmic Efficiency** | Sandbox Runtime Metrics | 2.0 Marks | Memory efficiency, time complexity, graceful boundary handling. |
| **Total Score** | **All Pillars** | **10.0 Marks** | **Normalized out of 10.00** |

#### 4.4 Step 4: AI Code Quality Feedback Generation
The raw stdout/stderr, test results, and source code are passed to `gemini-2.5-flash` using `PROMPT-09`:
- **Failed Test Diagnostics**: Explains why a test failed (e.g., *"Boundary condition failed: expected empty array for input 0, got null"*).
- **Code Style Suggestions**: Highlights opportunities for idiomatic improvements (e.g., *"Use list comprehensions instead of iterative appends"*).
- **Security & Robustness**: Flags potential unhandled exceptions.

---

### 5. Failure Handling, Deadlocks & Timeouts

```mermaid
sequenceDiagram
    autonumber
    participant W as Sandbox Worker
    participant C as gVisor Container
    participant T as Watchdog Timer (10s)

    W->>C: Start Test Runner Process
    W->>T: Start 10s Timer
    
    alt Normal Termination
        C-->>W: Exit Code 0 + Output
        W->>T: Cancel Timer
        W->>W: Process Test Results
    else Infinite Loop / Timeout
        T-->>W: 10s Timeout Expired!
        W->>C: Send SIGTERM
        W->>T: Start Grace Period (2s)
        alt Container Dies
            C-->>W: Process Killed
        else Container Still Stuck
            T-->>W: Grace Period Expired!
            W->>C: Send SIGKILL (Forced Purge)
        end
        W->>W: Record Status = 'FAILED_TIMEOUT' (Score: 0 for timed out tier)
    end
```
