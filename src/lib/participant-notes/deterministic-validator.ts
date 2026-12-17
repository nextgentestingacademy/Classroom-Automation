import type {
  ParticipantNotesTree,
  TheoryParticipantNotesTree,
  PracticalParticipantNotesTree,
} from './types';

export interface DeterministicNotesValidationParams {
  notes: ParticipantNotesTree;
  expectedSessionNumber: number;
  expectedSessionTitle?: string;
  expectedSessionType?: 'THEORY' | 'PRACTICAL';
  expectedTopics?: string[];
  expectedLearningObjectives?: string[];
  practicalType?: 'PROGRAMMING' | 'NON_PROGRAMMING' | 'MIXED' | null;
}

export interface DeterministicNotesValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

const FORBIDDEN_FACULTY_MARKERS = [
  /\[BOARD_WORK\]/i,
  /\[ASK_STUDENTS\]/i,
  /\[EXPECTED_ANSWER\]/i,
  /\[EXPECTED_RESPONSE\]/i,
  /\[MISCONCEPTION\]/i,
  /\[TEACHER_NOTE\]/i,
  /\[FACULTY_NOTE\]/i,
  /FACULTY NOTE:/i,
  /INSTRUCTOR PROMPT:/i,
  /Good morning class/i,
  /Good afternoon class/i,
  /As I write this on the board/i,
];

const FORBIDDEN_PLACEHOLDERS = [
  /\bTODO\b/i,
  /\bFIXME\b/i,
  /\bTBD\b/i,
  /your code here/i,
  /insert code here/i,
  /implement here/i,
  /\bplaceholder\b/i,
];

/**
 * Deterministically audits compiled participant notes against hard academic and fidelity invariants.
 */
export function validateParticipantNotesDeterministically(
  params: DeterministicNotesValidationParams
): DeterministicNotesValidationResult {
  const {
    notes,
    expectedSessionNumber,
    expectedSessionTitle,
    expectedSessionType,
    expectedTopics,
    expectedLearningObjectives,
    practicalType,
  } = params;

  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Session Number Integrity
  if (notes.sessionNumber !== expectedSessionNumber) {
    errors.push(
      `Session number mismatch: Expected ${expectedSessionNumber}, received ${notes.sessionNumber}.`
    );
  }

  // 1b. Session Type Integrity
  if (expectedSessionType && notes.sessionType !== expectedSessionType) {
    errors.push(
      `Session track mismatch: Expected ${expectedSessionType}, received ${notes.sessionType}.`
    );
  }

  // 2. Title Integrity
  if (!notes.sessionTitle || notes.sessionTitle.trim().length === 0) {
    errors.push('Session title is missing or empty.');
  } else if (
    expectedSessionTitle &&
    notes.sessionTitle.trim().toLowerCase() !== expectedSessionTitle.trim().toLowerCase()
  ) {
    warnings.push(
      `Session title slightly differs: "${notes.sessionTitle}" vs expected "${expectedSessionTitle}".`
    );
  }

  // 3. Learning Objectives
  if (!Array.isArray(notes.learningObjectives) || notes.learningObjectives.length === 0) {
    errors.push('Participant notes must contain at least one learning objective.');
  }

  // 4. Scan Entire JSON Tree for Faculty Presentation Markers & Placeholders
  const jsonString = JSON.stringify(notes);

  for (const markerRegex of FORBIDDEN_FACULTY_MARKERS) {
    const match = jsonString.match(markerRegex);
    if (match) {
      errors.push(
        `Forbidden faculty-only presentation marker detected in participant notes: "${match[0]}".`
      );
    }
  }

  for (const placeholderRegex of FORBIDDEN_PLACEHOLDERS) {
    const match = jsonString.match(placeholderRegex);
    if (match) {
      errors.push(
        `Unfinished placeholder text detected in participant notes: "${match[0]}".`
      );
    }
  }

  // 5. Track-Specific Validation
  if (notes.sessionType === 'THEORY') {
    const theory = notes as TheoryParticipantNotesTree;

    if (!Array.isArray(theory.sections) || theory.sections.length === 0) {
      errors.push('Theory participant notes must contain at least one content section.');
    } else {
      theory.sections.forEach((sec, idx) => {
        if (!sec.title || sec.title.trim().length === 0) {
          errors.push(`Section ${sec.sectionNumber || idx + 1} has an empty title.`);
        }
        if (!sec.summary || sec.summary.trim().length < 10) {
          errors.push(
            `Section ${sec.sectionNumber || idx + 1} summary is too short or missing.`
          );
        }
        if (!Array.isArray(sec.keyConcepts) || sec.keyConcepts.length === 0) {
          errors.push(
            `Section ${sec.sectionNumber || idx + 1} must include at least one key concept definition.`
          );
        } else {
          sec.keyConcepts.forEach((concept, cIdx) => {
            if (!concept.definition || concept.definition.trim().length < 5) {
              errors.push(
                `Concept "${concept.concept || cIdx + 1}" in Section ${
                  sec.sectionNumber
                } has an empty or trivial definition.`
              );
            }
          });
        }
        if (!Array.isArray(sec.takeaways) || sec.takeaways.length === 0) {
          warnings.push(`Section ${sec.sectionNumber || idx + 1} has no section takeaways.`);
        }
      });
    }

    if (!theory.sessionRecap || theory.sessionRecap.trim().length < 15) {
      errors.push('Theory participant notes must include a substantive session recap.');
    }
    if (!Array.isArray(theory.keyTakeaways) || theory.keyTakeaways.length === 0) {
      errors.push('Theory participant notes must include at least one high-yield key takeaway.');
    }
  } else if (notes.sessionType === 'PRACTICAL') {
    const practical = notes as PracticalParticipantNotesTree;

    if (!Array.isArray(practical.activities) || practical.activities.length === 0) {
      errors.push('Practical participant notes must contain at least one lab activity.');
    } else {
      practical.activities.forEach((act, idx) => {
        if (!act.title || act.title.trim().length === 0) {
          errors.push(`Activity ${act.activityNumber || idx + 1} has an empty title.`);
        }
        if (!Array.isArray(act.stepByStepProcedure) || act.stepByStepProcedure.length === 0) {
          errors.push(
            `Activity ${act.activityNumber || idx + 1} must contain step-by-step instructions.`
          );
        }
        if (!Array.isArray(act.commandsOrCode) || act.commandsOrCode.length === 0) {
          errors.push(
            `Activity ${act.activityNumber || idx + 1} must include executable commands or code.`
          );
        } else {
          act.commandsOrCode.forEach((cmd, cIdx) => {
            if (!cmd.codeOrCommand || cmd.codeOrCommand.trim().length === 0) {
              errors.push(
                `Empty code or command found in Activity ${act.activityNumber}, item ${cIdx + 1}.`
              );
            }
            if (!cmd.expectedOutput || cmd.expectedOutput.trim().length === 0) {
              warnings.push(
                `Missing expected output in Activity ${act.activityNumber}, item ${cIdx + 1}.`
              );
            }
          });
        }
        if (!Array.isArray(act.verificationChecklist) || act.verificationChecklist.length === 0) {
          errors.push(
            `Activity ${act.activityNumber || idx + 1} must include a verification checklist.`
          );
        }
        if (!Array.isArray(act.troubleshootingTips) || act.troubleshootingTips.length === 0) {
          warnings.push(
            `Activity ${act.activityNumber || idx + 1} should include troubleshooting tips.`
          );
        }
      });
    }

    // Special archetype checks
    const targetPracticalType = practicalType || practical.practicalType;

    if (targetPracticalType === 'MIXED') {
      const hasTool = practical.activities.some((a) => a.activityType === 'TOOL_NON_PROGRAMMING');
      const hasProg = practical.activities.some((a) => a.activityType === 'PROGRAMMING');
      if (!hasTool || !hasProg) {
        errors.push(
          'Mixed practical notes must contain both TOOL_NON_PROGRAMMING and PROGRAMMING activities.'
        );
      }
    }

    if (
      !Array.isArray(practical.requiredToolsAndPlatforms) ||
      practical.requiredToolsAndPlatforms.length === 0
    ) {
      errors.push('Practical notes must declare required tools and platforms.');
    }
  }

  // 6. Topic Coverage Validation
  if (expectedTopics && expectedTopics.length > 0) {
    const searchableText = jsonString.toLowerCase();
    const missingTopics: string[] = [];

    for (const topic of expectedTopics) {
      // Check if keywords from the topic title appear in the notes
      const keywords = topic
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 3);

      const found = keywords.some((kw) => searchableText.includes(kw));
      if (!found && keywords.length > 0) {
        missingTopics.push(topic);
      }
    }

    if (missingTopics.length === expectedTopics.length) {
      errors.push(
        `Severe topic coverage failure: None of the expected curriculum topics were found in the notes (${expectedTopics.join(
          ', '
        )}).`
      );
    } else if (missingTopics.length > 0) {
      warnings.push(
        `Potential topic coverage gaps: The following session topics were not clearly referenced: ${missingTopics.join(
          '; '
        )}.`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
