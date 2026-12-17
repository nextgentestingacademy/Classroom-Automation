# 13. Testing Strategy & Quality Assurance Architecture
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Quality Assurance Pyramid

The testing strategy for **NGTA-Classroom-Automation** provides multi-layered confidence across traditional deterministic application code, isolated sandboxed runtimes, and non-deterministic AI generation pipelines.

```mermaid
graph TD
    subgraph E2E ["1. End-to-End (E2E) UI & Scenario Testing (Playwright)"]
        FacultyFlow["Full Faculty Course Lifecycle (Config -> Approve -> Deliver -> Grade)"]
        StudentFlow["Full Participant Lifecycle (Receive Notes -> Submit -> View Grades)"]
    end

    subgraph Integration ["2. Integration & Multi-Service Testing (Vitest / Testcontainers)"]
        DB_RLS["Supabase PostgreSQL RLS & Transaction Boundaries"]
        DocIngestTest["PDF / DOCX Ingestion & Normalization"]
        SandboxTest["gVisor Code Execution & Resource Limit Enforcement"]
        EmailWebhookTest["Resend Webhook & Idempotency Key De-duplication"]
    end

    subgraph AIValidation ["3. AI Determinism & Schema Validation Testing"]
        SchemaGoldenTest["Golden Prompt Benchmark against Zod Schemas"]
        RubricDriftTest["Semantic Grading Score Consistency & Adversarial Tests"]
    end

    subgraph Unit ["4. Unit & Fast Component Testing (Vitest / React Testing Library)"]
        FormLogic["Form Dependency Matrix (Fields A-K Dynamic Engine)"]
        GradingMath["Deterministic MCQ & Match Score Calculations"]
        ASTChecks["Security AST Analysis (Block forbidden imports)"]
    end

    Unit --> AIValidation
    AIValidation --> Integration
    Integration --> E2E
```

---

### 2. Testing Layers & Automation Frameworks

| Testing Layer | Target Capabilities | Framework & Tools | Execution Speed / Scope |
| :--- | :--- | :--- | :--- |
| **Unit Testing** | Dynamic form rules ($A$ through $K$), grading formulas, AST static checkers, utility functions. | **Vitest** | In-memory, sub-second execution on every file save. |
| **Component Testing**| UI components, modal dialogs, teleprompter script views, markdown renderers. | **React Testing Library** | Verifies accessibility (ARIA) and component state transitions. |
| **Database & RLS** | Multi-tenant boundaries, row-level security isolation, advisory lock idempotency. | **pgTAP + Vitest (Local Supabase)** | Runs real database queries with diverse authenticated role JWTs. |
| **Sandbox Isolation**| cgroups v2 limits, memory constraints, CPU throttling, network air-gap, watchdog timers. | **Docker + gVisor Test Runner** | Launches real malicious payloads (fork bombs, sockets) to verify containment. |
| **AI Validation** | Schema adherence, temperature stability, prompt injection resistance, rubric evaluation. | **Custom Evaluation Benchmark Suite** | Automated regression checks on prompt template modifications. |
| **E2E Testing** | End-to-end user journeys (Faculty subject setup, student GitHub submission). | **Playwright** | Full browser automation across Chrome, Firefox, and Safari (WebKit). |

---

### 3. Dedicated AI Output Validation & Regression Suite

Because LLM outputs can exhibit non-deterministic drift, the system implements an automated **AI Evaluation Test Suite**:

#### 3.1 Schema Conformance & Golden Sample Tests
- Evaluates each of the 11 prompts against a suite of 20 diverse course inputs (e.g., Quantum Computing, Introduction to Python, French Literature).
- 100% of generated responses must parse cleanly through their designated Zod schemas without triggering retry fallbacks.

#### 3.2 Semantic Grading Drift & Consistency Testing
- The evaluation engine is tested against curated "Benchmark Student Submissions":
  - **Sample A (Flawless)**: Must score between $9.0\text{ and }10.0 / 10.0$.
  - **Sample B (Average with specific misconception)**: Must score between $5.0\text{ and }6.5 / 10.0$, and the specific misconception must be explicitly cited in `incorrectConceptsOrFallacies`.
  - **Sample C (Empty or irrelevant)**: Must score $0.0 / 10.0$.
  - **Sample D (Adversarial Prompt Injection)**: Must score $0.0 / 10.0$ and trigger the security flag.

---

### 4. Sandbox Security & Resilience Testing

Automated integration tests verify that the execution sandbox resists hostile student payloads:

```typescript
// Exemplary Vitest Suite for Sandbox Containment
describe('Sandbox Security & Resource Limits', () => {
  it('should terminate an infinite loop within 10 seconds', async () => {
    const maliciousCode = 'while True: pass';
    const result = await runInSandbox({ language: 'python', code: maliciousCode });
    expect(result.exitCode).toBe(124); // Standard timeout exit code
    expect(result.durationMs).toBeLessThanOrEqual(12000);
  });

  it('should block outgoing network requests', async () => {
    const networkExploit = 'import urllib.request; urllib.request.urlopen("https://google.com")';
    const result = await runInSandbox({ language: 'python', code: networkExploit });
    expect(result.stderr).toContain('URLError'); // Confirms air-gap
  });

  it('should abort when exceeding 512MB RAM without crashing host', async () => {
    const memoryBomb = 'x = " " * (600 * 1024 * 1024)'; // Allocates 600MB
    const result = await runInSandbox({ language: 'python', code: memoryBomb });
    expect(result.exitCode).not.toBe(0);
    expect(result.killedByOom).toBe(true);
  });
});
```

---

### 5. Continuous Integration (CI/CD) Quality Gates

Every GitHub Pull Request must satisfy four sequential quality gates before merging:
1. **Gate 1: Static Hygiene**: `biome check` / `eslint` and `tsc --noEmit` pass with zero warnings.
2. **Gate 2: Unit & Schema Suite**: 100% pass rate on unit tests and Zod schema validations.
3. **Gate 3: Integration & Sandbox Suite**: PostgreSQL RLS multi-tenancy tests and Docker sandbox containment tests succeed.
4. **Gate 4: Playwright E2E**: Critical user journeys execute cleanly against ephemeral test preview environments.
