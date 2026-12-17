# 16. Risks, Trade-offs & Open Questions
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Executive Summary

This document captures identified architectural ambiguities, operational risks, security trade-offs, and open product questions. To prevent development paralysis, **every open question is accompanied by an authoritative Recommended Default Decision**. Subsequent development will proceed against these recommended defaults unless institutional stakeholders explicitly dictate an alternative.

---

### 2. Open Questions & Recommended Default Decisions

#### Question 01: GitHub Repository Access & Privacy Model
- **Context**: Practical assignments require students to submit a GitHub repository URL and file path for automated evaluation.
- **Ambiguity**: Should students submit public repositories, or must the system support private repositories? If private, how are access tokens provisioned securely without exposing student credentials?
- **Trade-Offs**: Requiring public repositories is technically simple but exposes student code to plagiarism. Requiring private repositories necessitates OAuth or GitHub App installation permissions.
- **Recommended Default Decision**:
  - **Default**: The system supports **both public repositories and private repositories via the NGTA GitHub App**.
  - For public repos: The sandbox worker clones directly over HTTPS via shallow clone (`git clone --depth 1`).
  - For private repos: The student or institute organization installs the official NGTA GitHub App. The server generates a scoped, ephemeral (1-hour) installation access token granting read-only permissions exclusively to the student's assignment repository. No personal access tokens (PATs) or passwords are ever stored.

---

#### Question 02: Session Completion Workflow — Autonomous vs. Moderated Dispatch
- **Context**: Requirement 5 specifies that when a theory session is marked `COMPLETED`, the system generates participant notes, theory assignments, and practical assignments, stores them, and emails them to students.
- **Ambiguity**: Should this workflow execute completely autonomously upon clicking "Mark Completed", or should the faculty member have an intermediate "Review & Send" modal to inspect the generated assignment and notes before emails hit student inboxes?
- **Trade-Offs**: Autonomous execution saves faculty time but risks broadcasting AI-generated content with minor flaws. A mandatory review step prevents errors but adds faculty friction.
- **Recommended Default Decision**:
  - **Default**: Implement a **Two-Tier Completion Model**:
    1. **Default Mode (Autonomous with Undo Window)**: Clicking "Mark Completed" triggers the asynchronous pipeline immediately. An in-app toast offers a 30-second "Undo Dispatch" buffer before emails are queued.
    2. **Institutional Moderation Toggle**: Institute Admins can configure `require_faculty_review_before_email = TRUE` in `institutes.branding_config`. When enabled, marking a session complete generates the materials into `DRAFT` status and presents the faculty member with a "Review & Publish to Cohort" button.

---

#### Question 03: Theory Assignment Part 4 (Practical Task Submission Format)
- **Context**: Requirement 6 specifies that a Theory Assignment contains 4 MCQs, Match the Following, 2 scenario questions, and a "Practical implementation-based assignment" (Total: 10 marks).
- **Ambiguity**: Is the practical implementation task in the Theory Assignment submitted as an inline code/pseudo-code text snippet in the web form, or does it require a GitHub repository submission?
- **Trade-Offs**: Requiring a full GitHub repo for a 2-mark question in a theory assignment creates massive overhead for students and triggers heavy sandbox container spin-ups.
- **Recommended Default Decision**:
  - **Default**: The practical task in the **Theory Assignment is submitted via an in-browser code/pseudo-code text editor** and evaluated semantically by Gemini 2.5 Flash against an implementation rubric (evaluating logic, syntax, and algorithmic approach).
  - The comprehensive multi-file coding projects with automated unit tests are reserved strictly for the **Practical Lab Assignment Track (Requirement 8)** submitted via GitHub and evaluated in the gVisor sandbox.

---

#### Question 04: Multiple Submissions & Late Submission Policy
- **Context**: Students may discover bugs in their code or answers after submitting.
- **Ambiguity**: Are multiple submissions permitted? If so, which score is retained? How are late submissions handled?
- **Recommended Default Decision**:
  - **Default Policy**:
    1. **Submission Attempts**: Students are permitted up to **3 submission attempts** prior to the deadline.
    2. **Grading Policy**: The system retains the **latest submission attempt** by default, with an option for faculty to view prior attempts.
    3. **Late Submissions**: Submissions received after the configured `due_date` are accepted but automatically flagged as `LATE`. A configurable institutional late deduction (default: $10\%$ per 24 hours) is computed, with faculty retaining override authority.

---

#### Question 05: Sandboxed Execution Worker Hosting Topology
- **Context**: Untrusted student code must be executed in an isolated sandbox with strict resource limits and network air-gapping.
- **Ambiguity**: Should the sandbox run on serverless container infrastructure (e.g., AWS ECS Fargate), dedicated metal VM instances (e.g., EC2 with gVisor), or specialized container runners (e.g., Fly.io Machines)?
- **Trade-Offs**: Serverless Fargate does not natively support nested virtualization or gVisor `runsc` syscall virtualization. Standard Docker containers without gVisor share the host Linux kernel, posing privilege escalation risks.
- **Recommended Default Decision**:
  - **Default**: Deploy a dedicated, auto-scaling pool of **Ubuntu Linux VMs (AWS EC2 / Hetzner Metal) pre-configured with gVisor (`runsc`) and rootless Docker**.
  - The runner agent listens to the PostgreSQL job queue, pulls jobs, launches containers with `--runtime=runsc --network none --memory=512m --cpus=1.0`, captures execution artifacts, and terminates cleanly. This provides absolute kernel-level isolation at predictable cost.

---

#### Question 06: Question Bank Intellectual Property & Tenant Boundaries
- **Context**: The Question Bank stores reusable questions categorized by taxonomy, Bloom's level, and difficulty.
- **Ambiguity**: Are questions strictly private to the creating institute, or can institutes share/discover questions across the platform?
- **Recommended Default Decision**:
  - **Default**: Strict **Tenant Isolation by Default**. All questions in `question_bank` are bound to `institute_id`.
  - Future Feature: Faculty can optionally toggle `is_public_community = TRUE` to contribute validated questions to a shared global repository.

---

### 3. Technical & Operational Risk Analysis

| Risk ID | Risk Description | Likelihood | Impact | Architectural Mitigation Strategy |
| :--- | :--- | :---: | :---: | :--- |
| **RISK-01** | **Gemini API Rate Limiting or Outage during Class**: Automated generation fails during peak class hours. | Medium | High | Implement Redis token-bucket rate limiting; exponential backoff with jitter; automatic fallback cascade from Gemini 2.5 Pro to Gemini 2.5 Flash. |
| **RISK-02** | **Adversarial Prompt Injection in Student Code**: Students inject system override prompts into code comments or paragraph answers. | High | High | Delimiter sandboxing (`<UNTRUSTED_USER_INPUT>`); Gemini `systemInstruction` given higher priority over user turns; explicit zero-tolerance penalty instructions. |
| **RISK-03** | **Host Compromise via Malicious Student Code**: Fork bombs, crypto-miners, or root exploits inside code runner. | High | Critical | gVisor user-space kernel interception; cgroups v2 limits (1 CPU, 512MB RAM); network air-gap (`--network none`); read-only root FS with 64MB ephemeral `tmpfs`. |
| **RISK-04** | **Student Plagiarism & Repository Copying**: Students copy solutions from classmates' public repositories. | High | Medium | Commit SHA timestamp validation; pre-flight AST similarity analysis; randomized test cases with hidden inputs; support for private repositories via GitHub App. |
| **RISK-05** | **Email Deliverability & Spam Flagging**: Transactional notes and grade reports flagged as spam by institutional firewalls. | Medium | High | Resend enterprise infrastructure; mandatory custom domain DKIM, SPF, and DMARC verification; automated bounce handling via Svix webhooks. |
| **RISK-06** | **Concurrent Database Contention on Exam Submissions**: Hundreds of students submitting simultaneously creates lock contention. | Medium | Medium | Connection pooling via PgBouncer (Transaction mode); asynchronous submission ingestion queue; optimistic locking on submission records. |
