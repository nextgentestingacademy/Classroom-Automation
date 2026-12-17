# 11. Email Architecture & Delivery Pipeline
## NextGen Classroom Automation System (NGTA-Classroom-Automation)

---

### 1. Architectural Philosophy & Engine Scope

The **Email Communications Engine** is the vital connective tissue between instructional activities and student cohorts. Built upon **Resend** and **React Email**, the engine guarantees high deliverability, brand compliance, and deterministic event-driven communication.

```mermaid
graph TD
    subgraph TriggerEvents ["1. Application Trigger Events"]
        Evt1["Session Marked COMPLETED"]
        Evt2["Assignment Generated & Published"]
        Evt3["Submission Graded (Theory / Practical)"]
        Evt4["Exam Paper Approved / Announced"]
    end

    subgraph QueuePipeline ["2. Idempotent Queueing & Batching"]
        IdempFilter["Idempotency Key Verification (PostgreSQL)"]
        EmailJobQueue["Email Job Queue (PgBoss Worker)"]
        Batcher["Rate-Limited Batch Packer (Up to 100 per call)"]
    end

    subgraph Templating ["3. Dynamic React Email Rendering"]
        ReactEmail["React Email Engine (@react-email/components)"]
        NotesTemplate["Session Notes & Downloads Template"]
        AssignTemplate["Assignment Notification Template"]
        GradeTemplate["Grade Report & Rubric Feedback Template"]
    end

    subgraph ResendEdge ["4. Resend Dispatch & Infrastructure"]
        ResendAPI["Resend REST API (v2)"]
        DKIM_SPF["DKIM, SPF & DMARC Verification"]
        ISP_Delivery["Participant Inbox Delivery"]
    end

    subgraph FeedbackWebhooks ["5. Webhook Telemetry & Audit"]
        ResendWebhooks["Resend Webhooks (Svix Cryptographic Signatures)"]
        WebhookHandler["Next.js Route Handler (/api/webhooks/resend)"]
        EmailLogsDB[("email_logs Table (DELIVERED / OPENED / BOUNCED)")]
        FacultyView["Faculty Dashboard Email Monitor"]
    end

    TriggerEvents --> IdempFilter
    IdempFilter --> EmailJobQueue
    EmailJobQueue --> Batcher
    Batcher --> ReactEmail

    ReactEmail --> NotesTemplate
    ReactEmail --> AssignTemplate
    ReactEmail --> GradeTemplate

    NotesTemplate --> ResendAPI
    AssignTemplate --> ResendAPI
    GradeTemplate --> ResendAPI

    ResendAPI --> DKIM_SPF --> ISP_Delivery

    ISP_Delivery -.-> ResendWebhooks
    ResendWebhooks --> WebhookHandler
    WebhookHandler --> EmailLogsDB
    EmailLogsDB --> FacultyView
```

---

### 2. Core Email Notification Types & React Email Templates

| Notification Identifier | Trigger Event | Primary Recipient | Attachments / Links | Key Contents |
| :--- | :--- | :--- | :--- | :--- |
| **`SESSION_NOTES_PACK`** | Theory Session Completed | Enrolled Cohort | Presigned PDF Download Link | Lecture recap, key takeaways, participant notes summary. |
| **`THEORY_ASSIGN_ALERT`** | Theory Assignment Published | Enrolled Cohort | Portal Submission Link | 4 MCQs, Match, 2 Scenarios preview, deadline countdown. |
| **`PRACTICAL_ASSIGN_ALERT`**| Practical Session Completed | Enrolled Cohort | GitHub Submission Link | 3 Tier problems, starter repo link, test case instructions. |
| **`GRADE_REPORT_ALERT`** | Submission Evaluated | Student Submitter | Detailed Gradecard View | Score / 10.0, rubric breakdown, good points, improvements. |
| **`EXAM_SCHEDULE_ALERT`** | Exam Paper Finalized | Enrolled Cohort | Exam Blueprint Link | Date, duration, allowed materials, syllabus blueprint. |

---

### 3. Strict Idempotency & Duplicate Suppression

#### 3.1 Idempotency Key Formulation
To prevent accidental duplicate emails caused by repeated button clicks or network retries, every email dispatch job requires a deterministic `idempotency_key`:
$$\text{idempotency\_key} = \text{hash}\left(\text{template\_name} + \text{user\_id} + \text{entity\_id} + \text{entity\_version}\right)$$
*Example*: `email_THEORY_ASSIGN_ALERT_usr_98a12_ses_44b01_v1`

#### 3.2 Database-Level Guard
The `email_logs` table enforces a unique constraint on `idempotency_key`:
- Before enqueuing a mail job, the worker executes `INSERT INTO email_logs ... ON CONFLICT (idempotency_key) DO NOTHING`.
- If 0 rows are inserted, the job is silently acknowledged as a duplicate and dropped.

---

### 4. Resend Webhooks & Delivery Tracking

#### 4.1 Supported Lifecycle Events
The system registers a webhook endpoint (`/api/webhooks/resend`) configured with Svix signature verification:
- `email.sent`: Acknowledged by Resend API.
- `email.delivered`: Successfully accepted by recipient's mail exchange server.
- `email.opened`: Tracking pixel loaded by recipient.
- `email.clicked`: Student clicked assignment or notes link.
- `email.bounced`: Hard or soft bounce recorded.
- `email.complained`: Spam complaint logged (triggers alert).

#### 4.2 Webhook Ingestion & Signature Verification Handler
```typescript
// Architectural Implementation of Webhook Route Handler
import { Webhook } from 'svix';
import { db } from '@/lib/db';
import { emailLogs } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  const payload = await req.text();
  const svixHeaders = {
    'svix-id': req.headers.get('svix-id')!,
    'svix-timestamp': req.headers.get('svix-timestamp')!,
    'svix-signature': req.headers.get('svix-signature')!,
  };

  const wh = new Webhook(process.env.RESEND_WEBHOOK_SECRET!);
  let evt: any;
  try {
    evt = wh.verify(payload, svixHeaders);
  } catch (err) {
    return new Response('Invalid Signature', { status: 400 });
  }

  const { type, data } = evt;
  const messageId = data.email_id;

  if (type === 'email.delivered') {
    await db.update(emailLogs)
      .set({ status: 'DELIVERED', deliveredAt: new Date(data.created_at) })
      .where(eq(emailLogs.resendMessageId, messageId));
  } else if (type === 'email.bounced') {
    await db.update(emailLogs)
      .set({ status: 'BOUNCED', lastError: data.bounce_type })
      .where(eq(emailLogs.resendMessageId, messageId));
  }

  return new Response('OK', { status: 200 });
}
```

---

### 5. Retry Handling & Dead Letter Queue (DLQ)

- **Exponential Backoff Strategy**:
  - Retry 1: 1 minute
  - Retry 2: 5 minutes
  - Retry 3: 15 minutes
  - Retry 4: 1 hour
- **Dead Letter Queue (DLQ)**:
  - If a message fails after 4 retries (e.g., persistent DNS or SMTP timeout), it is transferred to the `dlq_email_failures` queue.
  - Institute Admins and Faculty receive an in-app alert flagging unreachable student emails so alternative delivery methods can be arranged.
