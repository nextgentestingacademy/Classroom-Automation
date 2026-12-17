# 08. Assignment & Grading Engine (Theory & Conceptual)
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Engine Objectives & Architectural Overview

The **Theory Assignment & Grading Engine** is responsible for automating the synthesis, student delivery, submission collection, and semantic rubric evaluation of conceptual coursework.

```mermaid
graph TD
    subgraph Trigger ["1. Trigger & Generation"]
        SessionDone["Session Marked COMPLETED"] --> GenTheory["Generate Theory Assignment (10 Marks)"]
        GenTheory --> DBStore["Store Assignment & Rubric in DB"]
    end

    subgraph StudentSubmission ["2. Student Submission Pipeline"]
        StudentPortal["Participant Portal Form"] --> SubmitAction["Submit Answers Action"]
        SubmitAction --> Splitter{Split Submission Components}
    end

    subgraph DualPathGrading ["3. Dual-Track Grading Architecture"]
        Splitter -->|Objective: MCQs & Match| DeterministicEngine["Deterministic In-Memory Evaluator"]
        Splitter -->|Subjective: Scenarios & Tasks| SemanticEngine["Gemini 2.5 Flash Semantic Rubric Evaluator"]
        
        DeterministicEngine --> ScoreObj["Objective Score (0 - 4.0 Marks)"]
        SemanticEngine --> ScoreSubj["Subjective Score (0 - 6.0 Marks)"]
    end

    subgraph SynthesisDelivery ["4. Score Aggregation & Distribution"]
        ScoreObj --> Aggregator["Score Aggregator (Total / 10.0)"]
        ScoreSubj --> Aggregator
        Aggregator --> EvaluationRecord["Persist in evaluations Table"]
        EvaluationRecord --> ResendEmail["Dispatch Resend Performance Email"]
        EvaluationRecord --> RealtimeUI["Push Grade to Participant Portal"]
    end
```

---

### 2. Assignment Structure & Future Configurability

#### 2.1 Default 10-Mark Structural Template

| Component | Question Count | Marks per Unit | Total Marks | Evaluation Method |
| :--- | :---: | :---: | :---: | :--- |
| **Part 1: MCQs** | 4 | 0.50 | 2.00 Marks | Deterministic exact match against `correctOptionIndex`. |
| **Part 2: Match the Following** | 4 pairs | 0.50 | 2.00 Marks | Deterministic exact match against premise-target pairs. |
| **Part 3: Scenario 1** | 1 | 2.00 | 2.00 Marks | Semantic AI evaluation against Concept Rubric 1. |
| **Part 3: Scenario 2** | 1 | 2.00 | 2.00 Marks | Semantic AI evaluation against Concept Rubric 2. |
| **Part 4: Practical Task** | 1 | 2.00 | 2.00 Marks | Semantic AI evaluation against Implementation Rubric. |
| **Composite Maximum** | — | — | **10.00 Marks** | **Weighted Sum** |

#### 2.2 Future-Proof Extensibility Engine
The engine does not hard-code section names or point counts in application code. Instead, each assignment stores its configuration in the `assignment_structure` JSONB column:
```json
{
  "sections": [
    {
      "sectionId": "sec_mcq",
      "type": "MCQ",
      "weightTotal": 2.0,
      "itemCount": 4,
      "items": [...]
    },
    {
      "sectionId": "sec_match",
      "type": "MATCH",
      "weightTotal": 2.0,
      "itemCount": 4,
      "items": [...]
    },
    {
      "sectionId": "sec_scenarios",
      "type": "SCENARIO_PARAGRAPH",
      "weightTotal": 4.0,
      "items": [...]
    },
    {
      "sectionId": "sec_practical",
      "type": "PRACTICAL_CODE_SNIPPET",
      "weightTotal": 2.0,
      "items": [...]
    }
  ]
}
```

---

### 3. Detailed Semantic Evaluation Pipeline

#### 3.1 Why Semantic Concept Mapping Beats Keyword Matching
Traditional automated grading tools rely on keyword regexes or TF-IDF string matching, which suffer from two fatal flaws:
1. **Keyword Stuffing**: A student writes nonsense while repeating technical terms (e.g., *"Database ACID ACID Atomicity Isolation consistency"*), falsely earning full marks.
2. **Paraphrased Elegance**: A student articulates a conceptually brilliant solution using synonyms or alternative phrasing, falsely scoring zero.

The NGTA Semantic Evaluator operates at the **concept proposition layer**:
1. It decomposes the student paragraph into factual claims.
2. It tests whether each required rubric concept is present and correctly contextualized.
3. It actively checks for logical fallacies or inverted principles (e.g., asserting that UDP is connection-oriented).

#### 3.2 Evaluation Math & Weight Allocation
For a scenario question with 2.0 marks:
- Criterion A: Identification of Core Mechanism (0.75 marks)
- Criterion B: Application to Given Constraints (0.75 marks)
- Criterion C: Justification of Trade-offs (0.50 marks)
- Penalty: Incorrect technical assertion (-0.25 to -0.50 marks)
$$\text{Section Score} = \max\left(0, \sum \text{Awarded Criteria} - \sum \text{Deductions}\right)$$

#### 3.3 Evaluation Output Contract
Every evaluation produces a structured report stored in `evaluations`:
```json
{
  "score": 8.50,
  "maxScore": 10.00,
  "breakdown": {
    "mcqScore": 2.00,
    "matchScore": 1.50,
    "scenario1Score": 1.75,
    "scenario2Score": 1.50,
    "practicalTaskScore": 1.75
  },
  "correctConcepts": [
    "Identified optimistic concurrency control as the ideal strategy for read-heavy workloads",
    "Correctly recognized that version timestamps prevent lost updates"
  ],
  "missingConcepts": [
    "Failed to mention retry mechanism on serialization failure"
  ],
  "incorrectConcepts": [
    "Incorrectly stated that pessimistic locking uses less memory than optimistic locking"
  ],
  "goodPoints": [
    "Clear architectural reasoning and concise presentation"
  ],
  "pointsToImprove": [
    "Ensure error recovery strategies (e.g., exponential backoff upon conflict) are detailed"
  ],
  "explanation": "Overall strong understanding of transaction isolation levels with minor omissions regarding conflict resolution retry policies."
}
```

---

### 4. Faculty Moderation & Grade Override Workflow

1. **Flagged Submissions**: Any submission scoring below a configurable threshold (e.g. $< 4.0 / 10.0$) or containing suspected adversarial injection attempts is flagged for human review.
2. **One-Click Override**: Faculty can view the student's raw text side-by-side with the AI rubric evaluation. If faculty decides to adjust marks:
   - Faculty enters `override_score` (e.g., 9.0) and `override_reason` (e.g., *"Student used valid alternative algorithm from research paper"*).
   - An immutable record is created in `audit_logs`.
   - The student’s scorecard updates in real time, and an updated grade report is emailed.
