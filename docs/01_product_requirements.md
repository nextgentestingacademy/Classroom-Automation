# 01. Product Requirements Document (PRD)
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Document Overview & Product Vision

#### 1.1 Vision
The **NextGen Classroom Automation System (NGTA-Classroom-Automation)** is a purpose-built, enterprise-grade academic lifecycle platform designed to automate instructional workflows in higher education institutions, specialized training bootcamps, and enterprise learning centers. The system acts as an autonomous co-pilot for faculty while providing students with deterministic, transparent, and instant academic feedback.

#### 1.2 Core Product Pillars
1. **Intelligent Curriculum & Content Synthesis**: Rapidly transform institutional requirements into structured, version-controlled curricula, read-aloud presenter scripts, and comprehensive participant notes.
2. **Deterministic Session Orchestration**: Mark sessions as completed with absolute idempotency, triggering real-time document packaging, email distribution, and assignment generation.
3. **Rigorous Dual-Track Evaluation**:
   - **Theory**: Semantic rubric-driven evaluation of free-form paragraph answers, detecting conceptual correctness, misconceptions, and missing technical depth.
   - **Practical**: Sandboxed automated compilation, unit testing, and AI code quality analysis of participant GitHub submissions in network-isolated micro-containers.
4. **Institutional Examination Governance**: Automated generation of Bloom’s Taxonomy-aligned examination papers, blueprints, and model answers with PDF/DOCX rendering.
5. **Zero-Trust Enterprise Security**: Complete role-based access control, tenant data isolation, secure credential storage, and air-gapped code execution.

---

### 2. User Personas & Target Audiences

| Persona | Role | Primary Objectives | Pain Points Addressed |
| :--- | :--- | :--- | :--- |
| **Super Admin** | Platform Operator | Manages institutional tenants, global configurations, AI model quotas, and system health. | Cross-tenant data leaks, uncontrolled LLM costs, and infrastructure outages. |
| **Institute Admin** | Academic Dean / Registrar | Manages institute departments, faculty rosters, student enrollments, and academic calendars. | Manual faculty onboarding, unstandardized curricula, and lack of cohort analytics. |
| **Faculty Member** | Instructor / Professor | Configures subjects, approves curricula, conducts lectures using presenter scripts, and reviews auto-graded assignments. | Preparation time for scripts/slides, manual grading burden, delayed student feedback. |
| **Participant** | Student / Trainee | Accesses lecture notes, receives assignment notifications, submits answers/GitHub links, and reviews instant feedback. | Delayed assignment results, opaque grading criteria, missing lecture recap materials. |

---

### 3. Feature Specifications

#### 3.1 Faculty Subject Configuration

The system provides an intuitive configuration wizard for faculty to initialize and parameterize a subject.

##### 3.1.1 Input Fields & Interactive Configuration Matrix
The configuration form captures 11 foundational parameters ($A$ through $K$):

| Identifier | Parameter Label | Data Type / Options | Default Value | Description |
| :--- | :--- | :--- | :--- | :--- |
| **A** | Subject Name | String (3–100 chars) | None (Required) | The official title of the academic course/subject. |
| **B** | Theory Module Required? | Boolean (Yes / No) | Yes | Specifies whether theoretical lecture sessions are part of the curriculum. |
| **C** | Practical Module Required? | Boolean (Yes / No) | No | Specifies whether laboratory/hands-on coding sessions are required. |
| **D** | Theory Curriculum Ready? | Boolean (Yes / No) | No | Indicates whether faculty has a pre-existing theory syllabus. |
| **E** | Practical Curriculum Ready? | Boolean (Yes / No) | No | Indicates whether faculty has a pre-existing practical lab manual. |
| **F** | Number of Theory Sessions | Integer (1–120) | 15 | Total scheduled theory sessions. |
| **G** | Hours per Theory Session | Float (0.5–6.0) | 1.0 | Duration of each individual theory session in hours. |
| **H** | Number of Practical Sessions | Integer (1–60) | 10 | Total scheduled practical sessions. |
| **I** | Hours per Practical Session | Float (1.0–8.0) | 2.0 | Duration of each individual practical lab session in hours. |
| **J** | Session-wise Theory Topics Available? | Boolean (Yes / No) | No | Indicates whether faculty has a granular session-by-session topic breakdown. |
| **K** | Session-wise Practical Topics Available? | Boolean (Yes / No) | No | Indicates whether faculty has a granular session-by-session practical lab breakdown. |

##### 3.1.2 Dynamic Conditional Visibility Engine
The configuration UI must evaluate dynamic visibility dependencies in real time without screen flickers or state desynchronization:

```mermaid
graph TD
    Start([Subject Configuration Wizard]) --> A[A: Subject Name]
    A --> B{B: Theory Module Required?}
    A --> C{C: Practical Module Required?}

    %% Theory Branch
    B -- Yes --> D{D: Theory Curriculum Ready?}
    B -- No --> TheoryDisabled[Theory Module Disabled]
    
    D -- No --> F[F: Number of Theory Sessions]
    D -- No --> G[G: Hours per Theory Session]
    D -- Yes --> J{J: Session-wise Theory Topics Available?}
    
    J -- Yes --> UploadTheoryBreakdown[Upload/Input Session Topics]
    J -- No --> UploadTheoryHighLevel[Upload High-Level Syllabus]

    %% Practical Branch
    C -- Yes --> E{E: Practical Curriculum Ready?}
    C -- No --> PracticalDisabled[Practical Module Disabled]

    E -- No --> H[H: Number of Practical Sessions]
    E -- No --> I[I: Hours per Practical Session]
    E -- Yes --> K{K: Session-wise Practical Topics Available?}

    K -- Yes --> UploadPracticalBreakdown[Upload/Input Practical Topics]
    K -- No --> UploadPracticalHighLevel[Upload High-Level Lab Guidelines]
```

##### 3.1.3 Document Ingestion Requirements
When $D = \text{Yes}$ or $E = \text{Yes}$, the faculty can upload an existing curriculum document:
- **Supported Formats**: `.pdf` (Portable Document Format), `.docx` (Microsoft Word OpenXML), `.xlsx` (Microsoft Excel OpenXML).
- **Validation Rules**:
  - Maximum file size: 15 MB.
  - File signature (magic bytes) verification to prevent disguised malicious binaries.
  - Virus and malware inspection via sandboxed stream scanner.
  - Extracted text must parse into structured topics, sessions, and prerequisites via the AI Document Ingestion Pipeline.

---

#### 3.2 Curriculum Generation & Governance

When faculty do not possess a finalized curriculum ($D = \text{No}$ or $E = \text{No}$), the system executes an automated synthesis workflow.

##### 3.2.1 Theory Curriculum Generation
- **Inputs**: Subject Name ($A$), Number of Sessions ($F$), Hours per Session ($G$), Course Objectives, Target Audience Level (Beginner, Intermediate, Advanced), Faculty Guidance Notes.
- **Synthesis Logic**: Calculates total instruction time ($F \times G$ hours) and decomposes the subject into a pedagogical hierarchy: Modules $\rightarrow$ Units $\rightarrow$ Session-by-Session Topics.
- **Output Schema**: Structured JSON containing session titles, module grouping, high-level objectives, prerequisites, and estimated instructional minutes.

##### 3.2.2 Practical Curriculum Generation
- **Inputs**: Subject Name ($A$), Number of Sessions ($H$), Hours per Session ($I$), Configured Programming Language & Version (e.g., Python 3.12, TypeScript 5.4, Java 21 LTS), Target Skills/Frameworks.
- **Synthesis Logic**: Generates hands-on lab modules, progressive problem sets (increasing complexity), software environment prerequisites, and project milestones.

##### 3.2.3 Faculty Review, Edit & Versioning Lifecycle
1. **Draft Generation**: AI outputs a candidate curriculum displayed in a rich interactive table.
2. **In-Place Editing**: Faculty can reorder sessions via drag-and-drop, rename topics, adjust hour allocations, add custom sub-topics, or delete redundant modules.
3. **Explicit Faculty Approval**:
   - The curriculum remains in `DRAFT` or `UNDER_REVIEW` state until the faculty clicks **"Approve Curriculum"**.
   - Content generation for individual sessions is strictly blocked until curriculum status reaches `APPROVED`.
4. **Immutable Version History**:
   - Upon approval, the curriculum version is frozen as `v1.0.0`.
   - Any subsequent modifications create a draft revision `v1.1.0-draft`.
   - The system maintains a complete JSON diff history displaying timestamp, user ID, modified fields, and prior values.

---

#### 3.3 Theory Session Content Generation

For every approved theory session, the faculty can trigger content generation. The output must satisfy the configured session duration ($G$ hours) and contain:

1. **Learning Objectives**: 3–5 Bloom's Taxonomy-aligned outcomes (e.g., "Understand", "Analyze", "Apply").
2. **Prerequisites**: Concrete concepts required prior to attending this session.
3. **Presenter Read-Aloud Script**:
   - Word-by-word verbatim speech script formatted with clear visual cues:
     - `[EXPLAIN]`: Theoretical concepts to be articulated.
     - `[PAUSE]`: Rhetorical wait intervals (e.g., 5 seconds).
     - `[BOARD_WORK]`: Diagrams or formulas to sketch on the blackboard/whiteboard.
     - `[ASK_STUDENTS]`: Interactive prompts directed to the cohort.
   - Paced accurately based on standard academic delivery (130 words per spoken minute).
4. **Time Allocation Matrix**: Granular minute-by-minute breakdown summing exactly to $G \times 60$ minutes.
5. **Real-World Examples**: Concrete, industry-standard case studies or technical analogies.
6. **In-Class Interactive Questions**:
   - 4–6 targeted questions for the presenter to ask during the session.
   - Expected student answers and hints for guiding struggling students.
7. **Common Misconceptions**: Conceptual pitfalls students typically encounter and how to dismantle them.
8. **Recap & Summary**: Structured closing points reinforcing critical takeaways.
9. **Knowledge Check**: 3 quick formative diagnostic questions for end-of-lecture polling.
10. **Participant Notes**: Comprehensive, publication-ready study notes formatted in clean markdown, containing code snippets, tables, and conceptual definitions.

---

#### 3.4 Practical Session Content Generation

For every approved practical lab session, the system synthesizes hands-on coding materials respecting the configured programming language and runtime version:

1. **Lab Learning Objectives**: Practical skills mastered upon lab completion.
2. **Prerequisites & Toolchain Setup**: Required compilers, package managers, extensions, and libraries.
3. **Core Programming Concepts**: Concise technical review of language constructs and API methods utilized in the session.
4. **Step-by-Step Programming Problems**:
   - Problem Statement with business context.
   - Input/Output specifications, edge cases, and algorithmic complexity limits.
5. **Reference Implementation**:
   - Clean, idiomatic, commented source code.
   - Adherence to standard conventions (e.g., PEP 8 for Python, ESLint/Prettier for TypeScript, Google Java Style).
6. **Expected Execution Output**: Exact standard output (`stdout`) and exit code.
7. **Common Syntax & Runtime Errors**: Stack traces, typical bug scenarios, and root cause explanations.
8. **Step-by-Step Debugging Guidance**: Systematic debugging instructions using debuggers (e.g., pdb, Chrome DevTools, VS Code debugger).
9. **Faculty Teaching Notes**: Guidance on where participants frequently get stuck and how to facilitate lab assistance.
10. **Challenge Exercises**: 2 extension problems for advanced participants who complete the core lab early.

---

#### 3.5 Session Completion Lifecycle & Automation Hooks

Faculty can transition any session through three explicit states:
$$\text{NOT\_STARTED} \longrightarrow \text{IN\_PROGRESS} \longrightarrow \text{COMPLETED}$$

##### 3.5.1 Automated Theory Session Completion Hooks
When a theory session is marked `COMPLETED`, the system initiates an asynchronous, idempotent background job pipeline:
1. **Material Compilation**: Bundles generated Participant Notes into PDF and Markdown packages.
2. **Theory Assignment Generation**: Automatically generates a 10-mark Theory Assignment (Section 3.6).
3. **Practical Implementation Assignment Generation**: Automatically generates an accompanying hands-on coding task reinforcing the theoretical principles.
4. **Object Storage Archival**: Uploads compiled PDFs and materials to S3/Supabase Storage with presigned download links.
5. **Email Broadcast**:
   - Dispatches transactional emails via Resend to all enrolled participants.
   - Attaches or links the participant notes and assignment instructions.
6. **Delivery Logging**: Records recipient email, message ID, timestamp, and status (`QUEUED`, `DELIVERED`, `OPENED`, `FAILED`).

##### 3.5.2 Automated Practical Session Completion Hooks
When a practical session is marked `COMPLETED`:
1. **Programming Assignment Generation**: Generates a 3-tier programming assignment (Section 3.7).
2. **Email Broadcast**: Sends assignment notification, starter templates, problem descriptions, and GitHub submission instructions.
3. **Delivery Logging**: Records delivery status for all enrolled participants.

##### 3.5.3 Strict Idempotency Guarantee
- The session completion handler accepts a client-provided or hash-derived `idempotency_key` (format: `session_complete_{session_id}_{timestamp_date}`).
- A database-level unique constraint and transactional advisory lock ensure that repeated button clicks, network retries, or duplicate webhook events return the existing completion record without re-running AI generation or re-sending emails.

---

#### 3.6 Theory Assignment & Automated Semantic Evaluation

##### 3.6.1 Assignment Structure (Total: 10 Marks)
Theory assignments must balance objective recall with critical thinking:

| Section | Component | Quantity | Marks per Item | Total Section Marks | Configurable in Future? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Part 1** | Multiple Choice Questions (MCQs) | 4 questions | 0.5 marks | 2.0 Marks | Yes (Count & Marks) |
| **Part 2** | Match the Following | 4 pairs | 0.5 marks per match | 2.0 Marks | Yes (Pair count & Marks) |
| **Part 3** | Scenario-based Conceptual Questions | 2 questions | 2.0 marks per scenario | 4.0 Marks | Yes (Prompt count & Marks) |
| **Part 4** | Practical Implementation Task | 1 task | 2.0 marks | 2.0 Marks | Yes (Task count & Marks) |
| **Total** | **All Sections** | — | — | **10.0 Marks** | **Configurable Default** |

##### 3.6.2 Automated Semantic Evaluation Engine
1. **Objective Components (MCQs & Match)**: Evaluated deterministically via exact key matching (Score: 0.0 to 4.0).
2. **Subjective Paragraph Responses**:
   - Evaluated using an explicit multi-dimensional semantic rubric rather than naive keyword matching.
   - Evaluates against:
     - **Concept Coverage**: Identification of core technical principles.
     - **Technical Accuracy**: Absence of erroneous claims or inverted logic.
     - **Application to Scenario**: Relevance of the student's solution to the business prompt.
3. **Structured Evaluation Output**:
   - Overall Score ($\text{Score} / 10.0$).
   - Correct Concepts Identified ($\text{List of validated concepts}$).
   - Missing Key Concepts ($\text{Concepts required by rubric but absent}$).
   - Incorrect / Erroneous Concepts ($\text{Fallacies or inaccuracies present}$).
   - Detailed Constructive Explanation.
   - "Good Points" (Strengths demonstrated by participant).
   - "Points to Improve" (Targeted recommendations for remediation).
4. **Distribution & Audit**:
   - Evaluation results are visible immediately in the Participant Portal.
   - A branded performance report email is dispatched via Resend.
   - Raw AI prompts, student submissions, and rubric evaluations are persisted in the `assignment_evaluations` audit table.

---

#### 3.7 Practical Assignment & Sandboxed GitHub Code Evaluation

##### 3.7.1 Assignment Structure (Total: 10 Marks)
Practical coding assignments present three graduated challenges:
1. **Very Easy Question (2 Marks)**: Basic syntax, variable manipulation, or fundamental control flow.
2. **Easy Question (3 Marks)**: Data structures, function composition, or standard algorithm application.
3. **Difficult Question (5 Marks)**: Edge-case handling, algorithmic optimization, error recovery, or complex data manipulation.

##### 3.7.2 Submission Workflow
1. Participants provide:
   - Public or Institute-authorized GitHub Repository URL (e.g., `https://github.com/student/ngta-lab-01`).
   - File Path relative to repository root (e.g., `src/solutions/solution_01.py`).
2. The system validates:
   - URL schema and GitHub API accessibility.
   - Target file existence in the repository's default branch.
   - File extension matches the subject's configured language.

##### 3.7.3 Sandboxed Evaluation Pipeline
Participant-submitted code must **NEVER** execute on the primary web or application server. All code evaluation occurs within an isolated, ephemeral execution sandbox:

```mermaid
sequenceDiagram
    autonumber
    actor Student as Participant
    participant App as Web Application API
    participant GH as GitHub API / App
    participant Queue as Evaluation Job Queue
    participant Runner as Sandboxed Code Runner
    participant AI as Gemini AI Evaluator
    participant DB as Supabase PostgreSQL

    Student->>App: Submit Repo URL + File Path
    App->>GH: Validate Repo & Fetch Commit SHA
    GH-->>App: Repo Validated & Head SHA Returned
    App->>DB: Record Submission (Status: QUEUED)
    App->>Queue: Push Evaluation Job (SubId, Repo, SHA, File)
    Queue->>Runner: Spawn Isolated Container / MicroVM
    
    critical Sandboxed Execution
        Runner->>GH: Clone Repo at Specific SHA (Shallow)
        Runner->>Runner: Static AST & Security Analysis
        Runner->>Runner: Execute Test Suite (Hidden + Visible Cases)
        Runner->>Runner: Capture stdout, stderr, exit code, execution time, RAM
    end
    
    Runner-->>App: Raw Execution Metrics & Test Results
    App->>AI: Send Code + Test Results + Rubric for Semantic Code Review
    AI-->>App: Structured Quality Review & Feedback
    App->>DB: Save Final Score (out of 10) & Audit Trail
    App->>Student: Email Results & Update Participant Portal
```

##### 3.7.4 Evaluation Breakdown (10 Marks Maximum)
- **Functional Correctness & Test Suite (6 Marks)**:
  - Very Easy Test Cases: 1.5 Marks
  - Easy Test Cases: 2.0 Marks
  - Difficult Test Cases: 2.5 Marks
- **Code Quality & Best Practices (2 Marks)**: Formatting, idiomatic naming, modularity, type hints/annotations.
- **Algorithmic Efficiency & Edge Case Handling (2 Marks)**: Time/space performance, handling of boundary inputs (null, empty, large values).

---

#### 3.8 Examination Engine

The examination engine allows faculty to generate high-stakes assessments compliant with institutional accreditation standards:

##### 3.8.1 Exam Classification
- **Mid-Term Examination**: Assesses modules covered in the first half of the semester.
- **End-Term Examination**: Comprehensive summative assessment covering all syllabus topics.
- **Internal / Class Assessment**: Shorter, periodic diagnostic exams.
- **Custom Examination**: Faculty-defined topic scope and structure.

##### 3.8.2 Faculty Specification Matrix
Faculty configure the following parameters:
- Included Topics / Modules (multi-select from approved curriculum).
- Question Formats: MCQs, Short Answer, Long Essay, Code Implementation, Problem Solving.
- Total Questions and Optional Choices (e.g., "Answer any 5 out of 7 questions").
- Marks per Question and Target Total Marks (e.g., 50, 75, or 100).
- Overall Difficulty Distribution (e.g., 30% Easy, 50% Medium, 20% Hard).
- Bloom’s Taxonomy Weighting: Remember, Understand, Apply, Analyze, Evaluate, Create.

##### 3.8.3 Generated Examination Artifacts
The engine generates an integrated assessment suite:
1. **Official Question Paper**: Formatted with institutional headers, instructions to candidates, section demarcations, and marks breakdowns.
2. **Model Answer Key & Marking Scheme**: Detailed step-by-step solutions, key phrases, and partial-credit allocation rules.
3. **Question Paper Blueprint**: Matrix mapping every question to its Topic, Learning Objective, Bloom’s Cognitive Level, and Marks.
4. **Coverage & Distribution Analytics**: Visual charts showing topic distribution and cognitive level compliance.
5. **Export Formats**: One-click download as professionally typeset **PDF** and editable **DOCX**.

---

#### 3.9 Participant Portal Specifications

The Participant Portal delivers a streamlined, mobile-responsive student experience:
- **Student Dashboard**: Real-time view of enrolled subjects, overall attendance/completion, upcoming assignments, and recent grades.
- **Subject Hub**: Detailed syllabus outline, completed vs. upcoming sessions, and course resources.
- **Session Repository**: Stream or download generated Participant Notes (Markdown / PDF) for all completed sessions.
- **Assignment Center**: Active theory and practical assignments, submission countdown timers, and submission status.
- **Submission Interface**:
  - Theory: Interactive form for MCQs, matching, and rich-text paragraph answers.
  - Practical: GitHub repo URL and file path submission with real-time repo validation.
- **Gradebook & Detailed Feedback**: Historical view of scores out of 10, rubric breakdowns, instructor feedback, and code suggestions.
- **Notifications Feed**: In-app alerts for published notes, upcoming deadlines, and grading releases.

---

#### 3.10 Faculty Dashboard Specifications

The Faculty Dashboard provides instructors with complete instructional visibility:
- **Subject Manager**: Create, configure, clone, and archive subjects.
- **Curriculum Workflow Center**: Review AI-generated curricula, execute inline edits, and trigger formal version approvals.
- **Session Command Center**: View upcoming vs. completed sessions, launch read-aloud presenter scripts, and trigger completion hooks.
- **Grading & Submissions Queue**: Real-time status of pending, auto-graded, and flagged student submissions.
- **Practical Evaluation Monitor**: Live status of sandbox worker queues, execution failures, and test results.
- **Examination Studio**: Create blueprints, generate question papers, review model answers, and export to PDF/DOCX.
- **Communications Log**: Audit log of all sent emails with real-time delivery, bounce, and open tracking.
- **Cohort Analytics**: Aggregated class averages, score distributions, difficult topics, and common student misconceptions.

---

#### 3.11 Reusable Question Bank

The system maintains a centralized, tag-based repository of validated questions:
- **Taxonomy Tagging**: Subject, Module, Topic, Question Type, Difficulty Level (Easy/Medium/Hard), Bloom’s Level (1–6), Estimated Completion Time.
- **Provenance Tracking**: Tracks whether a question was AI-generated, faculty-authored, or imported from an external standard.
- **Usage Telemetry**: Tracks which exams or assignments have utilized each question, historical student pass rates, and discrimination index.
- **Search & Filter**: Full-text and vector search over questions, explanations, and model answers.

---

#### 3.12 Comprehensive Auditability

To satisfy institutional accreditation (e.g., ABET, NBA, NAAC, ISO 27001), all critical system operations record tamper-evident audit logs:
- **Content Generation**: User ID, timestamp, LLM model identifier (e.g., `gemini-2.0-flash`), prompt version, input tokens, output tokens.
- **Editorial Tracking**: Precise git-like diff of content modifications between generation and faculty approval.
- **Approval Log**: Digital signature/authorization record (faculty ID, IP address, timestamp).
- **Evaluation Records**: Submitted student code/text, test output, sandbox container ID, AI evaluation reasoning, rubric scores, and any manual faculty grade overrides.
