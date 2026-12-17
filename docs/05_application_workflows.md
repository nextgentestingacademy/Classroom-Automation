# 05. Application Workflows & State Machines
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. State Machine Specifications

To prevent uncontrolled states and data corruption, all primary business entities operate as deterministic finite state machines (FSM).

```mermaid
graph TD
    subgraph SubjectFSM ["Subject State Machine"]
        S_Draft[DRAFT] -->|Configure Parameters A-K| S_Configured[CONFIGURED]
        S_Configured -->|Approve Curriculum| S_InProgress[IN_PROGRESS]
        S_InProgress -->|All Sessions Done| S_Archived[ARCHIVED]
    end

    subgraph CurriculumFSM ["Curriculum State Machine"]
        C_Draft[DRAFT] -->|AI Synthesis / Document Parse| C_UnderReview[UNDER_REVIEW]
        C_UnderReview -->|Faculty Edit & Revision| C_UnderReview
        C_UnderReview -->|Formal Faculty Sign-off| C_Approved[APPROVED]
        C_Approved -->|Post-Approval Revision Request| C_Revised[REVISED - v1.1 Draft]
        C_Revised -->|Faculty Re-Approval| C_Approved
    end

    subgraph SessionFSM ["Session State Machine (Strictly Idempotent)"]
        Ses_NotStarted[NOT_STARTED] -->|Faculty Launches Workspace| Ses_InProgress[IN_PROGRESS]
        Ses_InProgress -->|Faculty Completes Lecture| Ses_Completed[COMPLETED]
        Ses_Completed -.->|Duplicate Trigger Ignored| Ses_Completed
    end

    subgraph ExamFSM ["Examination State Machine"]
        E_Draft[DRAFT] -->|Generate Blueprint & Questions| E_UnderReview[UNDER_REVIEW]
        E_UnderReview -->|Faculty Edit / Swap Questions| E_UnderReview
        E_UnderReview -->|Faculty Formal Approval| E_Approved[APPROVED]
        E_Approved -->|Render PDF/DOCX & Publish| E_Finalized[FINALIZED]
    end
```

---

### 2. Comprehensive Entity State Lifecycles

#### 2.1 Subject Lifecycle
- `DRAFT`: Initial state upon creation. Basic metadata defined; configuration matrix ($A$ through $K$) incomplete.
- `CONFIGURED`: Parameters $A$ through $K$ validated. Document ingested or synthesis parameters locked.
- `IN_PROGRESS`: Curriculum approved. Sessions scheduled and underway.
- `ARCHIVED`: Academic term closed. All sessions completed and student grades finalized. Read-only.

#### 2.2 Curriculum Lifecycle
- `DRAFT`: AI prompt generated or document raw text ingested. Unstructured.
- `UNDER_REVIEW`: Rendered in faculty workspace with module-session breakdown. Open for editing, reordering, and hour adjustments.
- `APPROVED`: Faculty signed off. Version frozen (e.g., `v1.0.0`). Unlocks session content generation.
- `REVISED`: New minor version generated for updates while preserving historic baseline.

#### 2.3 Session Lifecycle (The Idempotency Barrier)
- `NOT_STARTED`: Default state. Presenter script and materials can be pre-generated.
- `IN_PROGRESS`: Presenter mode active. Teleprompter script running.
- `COMPLETED`: Terminal state. Marks session complete.
  - **Idempotency Barrier**: Evaluates `idempotency_key` (derived from `session_id` + date).
  - Triggers material bundling, assignment generation, object storage archival, and email dispatch.
  - Repeated executions detect existing completion record and abort gracefully without re-running side effects.

#### 2.4 Assignment & Submission Lifecycle
- **Assignment**: `DRAFT` $\rightarrow$ `PUBLISHED` $\rightarrow$ `CLOSED`
- **Submission**: `SUBMITTED` $\rightarrow$ `EVALUATING` $\rightarrow$ `GRADED` (or `FAILED` with retry option).

---

### 3. Detailed Sequence Workflows

#### 3.1 Faculty Subject Configuration & Dynamic Dependency Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Faculty as Faculty Member
    participant UI as Next.js Dynamic Form Wizard
    participant API as Subject Config Server Action
    participant Ingest as Document Ingestion Worker
    participant DB as PostgreSQL Database

    Faculty->>UI: Enter Subject Name (A)
    Faculty->>UI: Select Theory Required = Yes (B)
    UI-->>Faculty: Dynamically Render "Theory Curriculum Ready? (D)"
    
    Faculty->>UI: Select Theory Curriculum Ready = No (D)
    UI-->>Faculty: Dynamically Render "Sessions Count (F)" & "Hours/Session (G)"
    
    Faculty->>UI: Select Practical Required = Yes (C)
    UI-->>Faculty: Dynamically Render "Practical Curriculum Ready? (E)"
    
    Faculty->>UI: Select Practical Curriculum Ready = Yes (E)
    UI-->>Faculty: Dynamically Render "Practical Topics Available? (K)" & "Upload Document (.pdf/.docx/.xlsx)"
    
    Faculty->>UI: Upload Syllabus Document (lab_manual.pdf)
    UI->>API: Upload File Stream + Parameters A-K
    API->>DB: Insert Subject (Status: DRAFT) + Store File in Object Storage
    API->>Ingest: Trigger Asynchronous Ingestion Job
    Ingest->>Ingest: Validate Magic Bytes & Scan Malware
    Ingest->>Ingest: OCR / Text Extraction & Structured Hierarchy Parsing
    Ingest->>DB: Update subject_documents (Status: PARSED)
    API-->>UI: Return Configuration Success & Redirect to Curriculum Center
```

---

#### 3.2 Curriculum Generation, Faculty Review & Approval Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Faculty as Faculty Member
    participant UI as Curriculum Review Workspace
    participant Server as Curriculum Service
    participant Gemini as Gemini 2.5 Pro API
    participant DB as PostgreSQL Database

    Faculty->>UI: Click "Generate Proposed Curriculum"
    UI->>Server: requestCurriculumGeneration(subjectId)
    Server->>DB: Fetch Subject Parameters (Sessions, Hours, Level)
    Server->>Gemini: Dispatch Curriculum Generation Prompt (Strict JSON Schema)
    Gemini-->>Server: Return Validated Modules & Sessions JSON
    Server->>DB: Save Curriculum (Status: UNDER_REVIEW, Version: 1.0.0-draft)
    Server-->>UI: Render Interactive Drag-and-Drop Curriculum Editor
    
    loop Interactive Review
        Faculty->>UI: Reorder Sessions, Edit Topic Titles, Adjust Hour Breakdown
        UI->>Server: saveCurriculumDraft(curriculumId, updatedJson)
        Server->>DB: Update structure_json
    end
    
    Faculty->>UI: Click "Approve Curriculum"
    UI->>Server: approveCurriculumAction(curriculumId)
    Server->>DB: Begin Transaction
    Server->>DB: Update curriculum status = 'APPROVED', approved_at = NOW(), version = '1.0.0'
    Server->>DB: Materialize modules and sessions tables from structure_json
    Server->>DB: Record Audit Log Entry (Actor, IP, Timestamp, Approved Version)
    Server->>DB: Commit Transaction
    Server-->>UI: Display "Curriculum Approved & Locked. Sessions Ready."
```

---

#### 3.3 Session Completion & Automated Trigger Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Faculty as Faculty Member
    participant UI as Session Presenter Workspace
    participant Server as Session Completion Service
    participant Lock as PG Advisory Lock & Idempotency Store
    participant Worker as Background Task Worker
    participant Gemini as Gemini AI API
    participant Resend as Resend Email Service
    participant DB as PostgreSQL Database

    Faculty->>UI: Click "Mark Session Completed"
    UI->>Server: completeSession(sessionId, idempotencyKey)
    
    Server->>Lock: Try Acquire Lock(sessionId)
    alt Lock Failed / Already Completed
        Server-->>UI: Return Cached Completion Status (No-op)
    else Lock Acquired
        Server->>DB: Verify session.status != 'COMPLETED'
        Server->>DB: Update session.status = 'COMPLETED', completed_at = NOW()
        Server->>Worker: Enqueue Background Pipeline(sessionId, idempotencyKey)
        Server->>Lock: Release Lock(sessionId)
        Server-->>UI: Acknowledge Completion (Instant UI feedback)
    end

    Note over Worker: Asynchronous Execution
    Worker->>Gemini: Request Theory Assignment Generation (4 MCQs, Match, 2 Scenarios, Practical)
    Gemini-->>Worker: Validated Assignment JSON
    Worker->>DB: Insert into assignments table
    
    Worker->>Gemini: Request Participant Notes Compilation
    Gemini-->>Worker: Formatted Markdown Study Notes
    Worker->>Worker: Render PDF Participant Notes
    Worker->>DB: Store Notes in session_contents & Object Storage
    
    Worker->>DB: Fetch Enrolled Participants for Subject
    Worker->>Resend: Dispatch Transactional Batch Emails (Notes + Assignment Notification)
    Resend-->>Worker: Batch Accepted (Resend Message IDs)
    Worker->>DB: Insert email_logs records (Status: SENT)
```

---

#### 3.4 Student Submission & Dual-Track Evaluation Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Student as Participant
    participant Portal as Student Portal
    participant API as Submission API
    participant Worker as Evaluation Worker
    participant Sandbox as Isolated Code Sandbox (gVisor)
    participant Gemini as Gemini 2.5 Flash API
    participant Resend as Resend Email Service
    participant DB as PostgreSQL Database

    alt Theory Assignment Submission
        Student->>Portal: Submit MCQs, Match Pairs & Paragraph Answers
        Portal->>API: submitTheoryAction(assignmentId, answersJson)
        API->>DB: Store Submission (Status: EVALUATING)
        API->>Worker: Enqueue Theory Evaluation Task
        Worker->>Worker: Deterministically Grade MCQs & Match (Exact match)
        Worker->>Gemini: Evaluate Paragraphs against Explicit Semantic Rubric
        Gemini-->>Worker: Concept Analysis (Correct, Missing, Fallacies, Score)
        Worker->>DB: Calculate Final Score / 10.0 & Save Evaluation
    else Practical GitHub Submission
        Student->>Portal: Submit GitHub Repo URL + Target File Path
        Portal->>API: submitPracticalAction(assignmentId, repoUrl, filePath)
        API->>API: Validate GitHub API Accessibility & Fetch Head Commit SHA
        API->>DB: Store Submission (Status: EVALUATING, Commit SHA)
        API->>Worker: Enqueue Sandbox Execution Task
        Worker->>Sandbox: Spin up Ephemeral Container (No Network, 512MB RAM, 1 CPU)
        Sandbox->>Sandbox: Clone Repo at Specific SHA & Run Test Suite
        Sandbox-->>Worker: Return Test Results (Exit Code, stdout, stderr, Execution Time)
        Worker->>Gemini: Send Code + Test Output for Style & Rubric Review
        Gemini-->>Worker: Qualitative Review & Improvement Suggestions
        Worker->>DB: Calculate Composite Score / 10.0 & Save Evaluation
    end

    Worker->>Resend: Send Detailed Grade & Feedback Email to Student
    Worker->>DB: Update Submission Status = 'GRADED'
    Worker-->>Portal: Push Real-time Update to Student Gradebook
```
