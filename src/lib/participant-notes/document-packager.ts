import crypto from 'crypto';
import type {
  ParticipantNotesTree,
  TheoryParticipantNotesTree,
  PracticalParticipantNotesTree,
  DocumentMetadata,
  PackagedDocument,
} from './types';

export interface DocumentPackagingOptions {
  notes: ParticipantNotesTree;
  subjectName: string;
  subjectCode?: string | null;
  instituteName?: string | null;
  versionNumber: string;
  sourceContentVersionNumber?: string;
  completedAt?: Date | null;
}

/**
 * Generates clean, publication-ready GitHub-Flavored Markdown for participant notes.
 * Free of internal AI metadata.
 */
export function generateParticipantNotesMarkdown(
  options: DocumentPackagingOptions
): string {
  const { notes, subjectName, subjectCode, instituteName, completedAt } = options;
  const lines: string[] = [];

  const displayCode = subjectCode ? `[${subjectCode}] ` : '';
  const dateStr = completedAt
    ? completedAt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  // Header Banner
  lines.push(`# ${displayCode}${subjectName}`);
  if (instituteName) {
    lines.push(`*${instituteName}*`);
  }
  lines.push('');
  lines.push(`## Session ${notes.sessionNumber}: ${notes.sessionTitle}`);
  lines.push(`**Track**: ${notes.sessionType} | **Date**: ${dateStr}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // Learning Objectives
  lines.push('### Learning Objectives');
  notes.learningObjectives.forEach((lo, idx) => {
    lines.push(`${idx + 1}. ${lo}`);
  });
  lines.push('');

  if (notes.sessionType === 'THEORY') {
    const theory = notes as TheoryParticipantNotesTree;

    // Sections
    theory.sections.forEach((section) => {
      lines.push(`### ${section.sectionNumber}. ${section.title}`);
      lines.push('');
      lines.push(`${section.summary}`);
      lines.push('');

      lines.push('#### Key Concepts & Definitions');
      section.keyConcepts.forEach((concept) => {
        lines.push(`- **${concept.concept}**: ${concept.definition}`);
        lines.push(`  - *Explanation*: ${concept.explanation}`);
        if (concept.examples && concept.examples.length > 0) {
          lines.push(`  - *Examples*: ${concept.examples.join('; ')}`);
        }
        if (concept.formulas && concept.formulas.length > 0) {
          lines.push(`  - *Formulas / Expressions*: ${concept.formulas.join(', ')}`);
        }
      });
      lines.push('');

      if (section.boardWorkSummary) {
        lines.push('#### Conceptual Notes & Diagrams');
        lines.push(`> ${section.boardWorkSummary}`);
        lines.push('');
      }

      if (section.commonMisconceptions && section.commonMisconceptions.length > 0) {
        lines.push('#### Common Pitfalls & Clarifications');
        section.commonMisconceptions.forEach((pitfall) => {
          lines.push(`- :warning: ${pitfall}`);
        });
        lines.push('');
      }

      if (section.takeaways && section.takeaways.length > 0) {
        lines.push('#### Section Takeaways');
        section.takeaways.forEach((t) => {
          lines.push(`- ${t}`);
        });
        lines.push('');
      }
    });

    // Session Recap
    lines.push('---');
    lines.push('### Session Recap');
    lines.push(`${theory.sessionRecap}`);
    lines.push('');

    // High-Yield Key Takeaways
    lines.push('### High-Yield Key Takeaways');
    theory.keyTakeaways.forEach((t, i) => {
      lines.push(`${i + 1}. ${t}`);
    });
    lines.push('');
  } else {
    const practical = notes as PracticalParticipantNotesTree;

    // Prerequisites & Setup
    if (practical.prerequisites && practical.prerequisites.length > 0) {
      lines.push('### Prerequisites');
      practical.prerequisites.forEach((p) => lines.push(`- ${p}`));
      lines.push('');
    }

    lines.push('### Required Tools & Platforms');
    lines.push('| Tool / Platform | Version | Purpose |');
    lines.push('| :--- | :--- | :--- |');
    practical.requiredToolsAndPlatforms.forEach((tool) => {
      lines.push(`| ${tool.name} | ${tool.version} | ${tool.purpose} |`);
    });
    lines.push('');

    lines.push('### Environment Setup Instructions');
    practical.setupInstructions.forEach((step, i) => {
      lines.push(`${i + 1}. ${step}`);
    });
    lines.push('');

    // Practical Activities
    practical.activities.forEach((act) => {
      lines.push(`### Activity ${act.activityNumber}: ${act.title}`);
      lines.push(`*Type: ${act.activityType}*`);
      lines.push('');

      lines.push('#### Step-by-Step Procedure');
      act.stepByStepProcedure.forEach((step, idx) => {
        lines.push(`${idx + 1}. ${step}`);
      });
      lines.push('');

      lines.push('#### Implementation Commands & Code');
      act.commandsOrCode.forEach((cmd) => {
        lines.push(`**${cmd.description}** (${cmd.languageOrTool})`);
        lines.push('```' + cmd.languageOrTool.toLowerCase());
        lines.push(cmd.codeOrCommand);
        lines.push('```');
        lines.push('**Expected Output / Behavior:**');
        lines.push('```');
        lines.push(cmd.expectedOutput);
        lines.push('```');
        lines.push('');
      });

      lines.push('#### Verification Checklist');
      act.verificationChecklist.forEach((item) => {
        lines.push(`- [ ] ${item}`);
      });
      lines.push('');

      if (act.troubleshootingTips && act.troubleshootingTips.length > 0) {
        lines.push('#### Troubleshooting Tips');
        act.troubleshootingTips.forEach((tip) => {
          lines.push(`- ${tip}`);
        });
        lines.push('');
      }
    });

    lines.push('---');
    lines.push('### Practical Summary & Takeaways');
    practical.keyTakeaways.forEach((t, i) => {
      lines.push(`${i + 1}. ${t}`);
    });
    lines.push('');
  }

  // Footer
  lines.push('---');
  lines.push(
    `*Participant Study Materials &bull; ${subjectName} &bull; Generated for Academic Study*`
  );

  return lines.join('\n');
}

/**
 * Generates print-ready, professionally styled HTML suitable for in-browser printing or PDF export.
 */
export function generateParticipantNotesHtml(
  options: DocumentPackagingOptions
): string {
  const markdown = generateParticipantNotesMarkdown(options);
  const { notes, subjectName, subjectCode, instituteName, versionNumber, completedAt } =
    options;

  const dateStr = completedAt
    ? completedAt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  // Render cleanly structured HTML
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Session ${notes.sessionNumber}: ${notes.sessionTitle} - Participant Notes</title>
  <style>
    :root {
      --primary: #1e3a8a;
      --primary-light: #eff6ff;
      --text: #1f2937;
      --text-muted: #4b5563;
      --border: #e5e7eb;
      --bg: #ffffff;
      --callout: #f8fafc;
      --accent: #0284c7;
    }
    @media print {
      body { font-size: 11pt; }
      .no-print { display: none; }
      @page { margin: 1.5cm; }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.6;
      color: var(--text);
      background-color: var(--bg);
      margin: 0;
      padding: 2rem;
      max-width: 900px;
      margin-left: auto;
      margin-right: auto;
    }
    header {
      border-bottom: 2px solid var(--primary);
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
    }
    .institute-title {
      font-size: 0.9rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      font-weight: 600;
    }
    .subject-title {
      font-size: 1.6rem;
      font-weight: 800;
      color: var(--primary);
      margin: 0.25rem 0;
    }
    .session-title {
      font-size: 1.3rem;
      font-weight: 700;
      color: var(--text);
      margin-top: 0.5rem;
    }
    .meta-bar {
      display: flex;
      gap: 1.5rem;
      font-size: 0.85rem;
      color: var(--text-muted);
      margin-top: 0.5rem;
    }
    h2 {
      font-size: 1.25rem;
      color: var(--primary);
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.4rem;
      margin-top: 2rem;
    }
    h3 {
      font-size: 1.1rem;
      color: var(--text);
      margin-top: 1.5rem;
    }
    h4 {
      font-size: 0.95rem;
      color: var(--text-muted);
      margin-top: 1rem;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    p, li {
      font-size: 0.95rem;
    }
    ul, ol {
      padding-left: 1.5rem;
    }
    .callout {
      background-color: var(--callout);
      border-left: 4px solid var(--accent);
      padding: 0.75rem 1rem;
      border-radius: 4px;
      margin: 1rem 0;
    }
    .concept-card {
      background-color: #fafafa;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 1rem;
      margin-bottom: 1rem;
    }
    .concept-name {
      font-weight: 700;
      color: var(--primary);
    }
    pre {
      background-color: #1e293b;
      color: #f8fafc;
      padding: 1rem;
      border-radius: 6px;
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.85rem;
      line-height: 1.45;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.85rem;
      background-color: #f1f5f9;
      padding: 0.15rem 0.35rem;
      border-radius: 3px;
    }
    pre code {
      background-color: transparent;
      padding: 0;
      color: inherit;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1rem 0;
      font-size: 0.9rem;
    }
    th, td {
      border: 1px solid var(--border);
      padding: 0.6rem 0.75rem;
      text-align: left;
    }
    th {
      background-color: #f8fafc;
      font-weight: 600;
      color: var(--primary);
    }
    .checklist {
      list-style-type: none;
      padding-left: 0;
    }
    .checklist li {
      padding: 0.25rem 0;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .check-box {
      display: inline-block;
      width: 14px;
      height: 14px;
      border: 1.5px solid var(--text-muted);
      border-radius: 2px;
    }
    footer {
      border-top: 1px solid var(--border);
      margin-top: 3rem;
      padding-top: 1rem;
      font-size: 0.8rem;
      color: var(--text-muted);
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <header>
    ${instituteName ? `<div class="institute-title">${instituteName}</div>` : ''}
    <h1 class="subject-title">${subjectCode ? `[${subjectCode}] ` : ''}${subjectName}</h1>
    <div class="session-title">Session ${notes.sessionNumber}: ${notes.sessionTitle}</div>
    <div class="meta-bar">
      <span><strong>Track:</strong> ${notes.sessionType}</span>
      <span><strong>Date:</strong> ${dateStr}</span>
      <span><strong>Notes Version:</strong> v${versionNumber}</span>
    </div>
  </header>

  <main>
    <section>
      <h2>Learning Objectives</h2>
      <ol>
        ${notes.learningObjectives.map((lo) => `<li>${lo}</li>`).join('')}
      </ol>
    </section>

    <!-- Formatted Markdown Body pre-block for universal client render -->
    <section style="white-space: pre-wrap; font-family: inherit;">
${markdown}
    </section>
  </main>

  <footer>
    <span>${instituteName || 'Academic Institution'} &bull; Participant Study Notes</span>
    <span>Document Edition: v${versionNumber}</span>
  </footer>
</body>
</html>`;
}

/**
 * Packages participant notes into a versioned, cryptographically hashed document bundle.
 */
export function packageParticipantNotesDocument(
  options: DocumentPackagingOptions & {
    format: 'HTML_PRINTABLE' | 'HTML' | 'MARKDOWN';
  }
): PackagedDocument {
  const isHtml = options.format === 'HTML_PRINTABLE' || options.format === 'HTML';
  const content = isHtml
    ? generateParticipantNotesHtml(options)
    : generateParticipantNotesMarkdown(options);

  const checksum = crypto.createHash('sha256').update(content, 'utf8').digest('hex');
  const sizeBytes = Buffer.byteLength(content, 'utf8');

  const metadata: DocumentMetadata = {
    format: options.format,
    mimeType: isHtml ? 'text/html' : 'text/markdown',
    sizeBytes,
    checksum,
    compiledAt: new Date().toISOString(),
    versionNumber: options.versionNumber,
    sourceContentVersionNumber: options.sourceContentVersionNumber,
  };

  return {
    content,
    metadata,
  };
}
