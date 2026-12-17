# 10. Examination Engine & Blueprint Architecture
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Engine Objectives & Architectural Overview

The **Examination Engine** enables faculty to design, balance, synthesize, and publish institutional examinations compliant with international accreditation standards (e.g., ABET, NBA, NAAC, QAA).

```mermaid
graph TD
    subgraph InputParameters ["1. Faculty Exam Specification Matrix"]
        TypeSelect["Exam Type: Mid-Term / End-Term / Internal / Custom"]
        Topics["Selected Topics / Modules from Approved Curriculum"]
        Structure["Questions Count, Optional Choices, Total Marks"]
        Blooms["Bloom's Taxonomy Cognitive Distribution (%)"]
        Difficulty["Target Difficulty (Easy / Medium / Hard %)"]
    end

    subgraph BlueprintingAI ["2. AI Synthesis & Blueprint Generator"]
        Orchestrator["Exam Orchestration Engine (Gemini 2.5 Pro)"]
        QBSource["Question Bank Matching & Sourcing"]
        AIGen["Novel Question Generation (Prompt 10)"]
        BalancingMath["Mathematical Constraint Solver (Marks & Bloom's)"]
    end

    subgraph FacultyReviewStudio ["3. Interactive Faculty Review Studio"]
        PaperPreview["Rendered Question Paper Preview"]
        SwapEngine["Question Swap & Manual Edit Interface"]
        ModelKeyView["Step-by-Step Model Answers & Rubric View"]
        ApprovalGate["Formal Digital Approval Sign-off"]
    end

    subgraph DocumentRendering ["4. Multi-Format Document Publisher"]
        PDFEngine["Pixel-Perfect PDF Generator (Puppeteer / CSS Paged Media)"]
        DOCXEngine["Editable OpenXML DOCX Generator (docx-js)"]
        S3Vault["Object Storage Archival & Presigned Links"]
    end

    InputParameters --> Orchestrator
    Orchestrator --> QBSource
    Orchestrator --> AIGen
    QBSource --> BalancingMath
    AIGen --> BalancingMath

    BalancingMath --> PaperPreview
    PaperPreview --> SwapEngine
    SwapEngine --> ApprovalGate
    ModelKeyView --> ApprovalGate

    ApprovalGate --> PDFEngine
    ApprovalGate --> DOCXEngine
    PDFEngine --> S3Vault
    DOCXEngine --> S3Vault
```

---

### 2. Examination Taxonomy & Blueprint Specifications

#### 2.1 Bloom's Cognitive Taxonomy Matrix
The engine models educational objectives across all six Bloom's Revised Cognitive Levels:

| Cognitive Level | Action Verbs | Typical Question Formats | Standard Exam Weight (%) |
| :--- | :--- | :--- | :---: |
| **L1: Remember** | Define, List, State, Identify | Multiple Choice, Fill in Blanks | 15% – 20% |
| **L2: Understand** | Describe, Explain, Summarize, Classify | Short Answer, Conceptual Summary | 20% – 25% |
| **L3: Apply** | Solve, Calculate, Implement, Execute | Algorithmic Problem, Code Writing | 25% – 30% |
| **L4: Analyze** | Compare, Contrast, Deconstruct, Differentiate | Scenario Analysis, Case Study | 15% – 20% |
| **L5: Evaluate** | Justify, Critique, Defend, Optimize | Architectural Critique, Trade-off Debate | 10% |
| **L6: Create** | Design, Formulate, Architect, Construct | System Design, Comprehensive Project | 5% – 10% |

#### 2.2 Mathematical Constraint Satisfaction
When faculty request a 100-mark paper with specific parameters:
- $\sum \text{Question Marks} = \text{Total Marks}$ (accounting for optional sections, e.g. "Answer 5 of 7").
- $\sum \text{Topic Weight} \approx \text{Syllabus Hour Allocation}$.
- $\text{Cognitive Variance} \le 5\%$ from faculty Bloom targets.

---

### 3. Examination Artifacts

The engine produces four interconnected, publication-grade artifacts:

#### 3.1 Official Question Paper
- **Institutional Header**: Institute logo, department name, course code, semester, date, duration, maximum marks.
- **Candidate Instructions**: Permitted instruments (calculators, cheat sheets), section rules, and academic honesty oath.
- **Section Demarcation**:
  - Section A: Objective & Conceptual Recall (Mandatory).
  - Section B: Applied Problem Solving (With internal choices).
  - Section C: Advanced Architectural & Synthesis Challenges.

#### 3.2 Model Answer Key & Marking Scheme
- Complete step-by-step mathematical proofs or code implementations.
- Point-by-point marking rubric (e.g., *"Award 1.0 mark for state diagram, 2.0 marks for transition equations, 1.0 mark for final output waveform"*).
- Common student error warnings for graders.

#### 3.3 Question Blueprint Matrix
A structured institutional matrix showing exact pedagogical compliance:

| Question # | Section | Topic / Module | Bloom's Level | Difficulty | Question Type | Marks | Optional? |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **Q1.a** | Sec A | Transaction Management | L1: Remember | Easy | MCQ | 2.0 | No |
| **Q1.b** | Sec A | Indexing & B-Trees | L2: Understand | Medium | Short Answer | 3.0 | No |
| **Q2** | Sec B | Query Optimization | L3: Apply | Medium | Problem Solving | 10.0 | Yes (Choice of 2) |
| **Q3** | Sec C | Distributed Sharding | L5: Evaluate | Hard | System Design | 15.0 | No |

#### 3.4 Topic & Cognitive Distribution Analytics
- Interactive radar charts and stacked bar graphs verifying syllabus coverage and cognitive balance.

---

### 4. Faculty Review Studio & Question Swapping

1. **Interactive Review Workspace**:
   - Faculty can inspect each question, its model answer, and its blueprint classification.
2. **One-Click Question Swap**:
   - If faculty dislikes Q3, clicking **"Swap Question"** queries the `question_bank` or prompts Gemini to generate an alternative question matching the *exact same Topic, Bloom's Level, and Marks*.
3. **In-Place Text Editing**:
   - Faculty can tweak wording, adjust marks, or edit model solutions directly in a rich WYSIWYG editor.
4. **Digital Approval & Locking**:
   - Upon sign-off, the exam status shifts to `APPROVED`.
   - The paper is assigned an immutable cryptographic hash and archived.

---

### 5. Document Rendering Engine (PDF & DOCX)

#### 5.1 PDF Rendering Architecture
- **Engine**: Headless Chromium via Puppeteer rendering high-fidelity HTML/CSS with `@page` Paged Media specifications.
- **Features**: Automatic page headers with running subject codes, dynamic "Page X of Y" footers, orphan/widow suppression (`break-inside: avoid`), and vector rendering for formulas and diagrams.

#### 5.2 DOCX Rendering Architecture
- **Engine**: `docx.js` generating standard Microsoft Word OpenXML.
- **Features**: Native tables with alternating row shading, bold institutional headers, editable text fields, and standard 1-inch academic margins, allowing faculty to make offline edits if needed.
