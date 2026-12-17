import type {
  SessionContentTree,
  TheorySessionContentTree,
  PracticalSessionContentTree,
  SessionDeterministicResult,
} from './types';

export interface DeterministicValidationOptions {
  content: SessionContentTree;
  expectedSessionNumber: number;
  expectedDurationHours: number;
  expectedTopics?: string[];
  expectedLearningObjectives?: string[];
  expectedProgrammingLanguage?: string | null;
  expectedToolPlatform?: string | null;
}

/**
 * Validates generated session content against hard academic and capacity invariants.
 */
export function validateSessionContentDeterministically(
  options: DeterministicValidationOptions
): SessionDeterministicResult {
  const {
    content,
    expectedSessionNumber,
    expectedDurationHours,
    expectedTopics = [],
    expectedLearningObjectives = [],
    expectedProgrammingLanguage,
    expectedToolPlatform,
  } = options;

  const errors: string[] = [];
  const warnings: string[] = [];

  const expectedTotalMinutes = Math.round(expectedDurationHours * 60);

  // 1. Session Number Check
  if (content.sessionNumber !== expectedSessionNumber) {
    errors.push(
      `Session number mismatch: Expected session ${expectedSessionNumber}, but received ${content.sessionNumber}.`
    );
  }

  // 2. Duration / Pacing Check
  if (content.sessionType === 'THEORY') {
    const theoryContent = content as TheorySessionContentTree;
    const sumMinutes = theoryContent.sections.reduce(
      (sum, sec) => sum + (sec.estimatedMinutes || 0),
      0
    );

    if (Math.abs(sumMinutes - expectedTotalMinutes) > 5) {
      errors.push(
        `Session pacing mismatch: Sum of section durations (${sumMinutes} mins) does not match allocated session duration (${expectedTotalMinutes} mins).`
      );
    } else if (sumMinutes !== expectedTotalMinutes) {
      warnings.push(
        `Minor section duration variance: Total planned is ${sumMinutes} mins for a ${expectedTotalMinutes} min session.`
      );
    }

    // 3. Theory Section Integrity
    if (!theoryContent.sections || theoryContent.sections.length < 3) {
      errors.push('A theory presenter script must contain at least 3 structured sections.');
    }

    const seenOrders = new Set<number>();
    for (let i = 0; i < theoryContent.sections.length; i++) {
      const sec = theoryContent.sections[i];
      if (sec.estimatedMinutes <= 0) {
        errors.push(`Section ${sec.sectionNumber} ("${sec.title}") has invalid duration <= 0 mins.`);
      }
      if (!sec.spokenScript || sec.spokenScript.trim().length < 20) {
        errors.push(
          `Section ${sec.sectionNumber} ("${sec.title}") lacks a verbatim readable spoken script.`
        );
      }
      // Check for meta-instruction placeholders
      const scriptLower = sec.spokenScript.trim().toLowerCase();
      if (
        scriptLower.startsWith('now explain') ||
        scriptLower.startsWith('explain the concepts') ||
        scriptLower.startsWith('discuss the topics')
      ) {
        warnings.push(
          `Section ${sec.sectionNumber} ("${sec.title}") contains apparent meta-instructions instead of natural read-aloud phrasing.`
        );
      }
      if (seenOrders.has(sec.sequenceOrder)) {
        errors.push(`Duplicate sequence order ${sec.sequenceOrder} in theory sections.`);
      }
      seenOrders.add(sec.sequenceOrder);
    }
  } else if (content.sessionType === 'PRACTICAL') {
    const practicalContent = content as PracticalSessionContentTree;
    const sumMinutes = practicalContent.activities.reduce(
      (sum, act) => sum + (act.estimatedMinutes || 0),
      0
    );

    if (Math.abs(sumMinutes - expectedTotalMinutes) > 5) {
      errors.push(
        `Practical lab pacing mismatch: Sum of activity durations (${sumMinutes} mins) does not match allocated lab duration (${expectedTotalMinutes} mins).`
      );
    }

    if (!practicalContent.activities || practicalContent.activities.length === 0) {
      errors.push('Practical session must contain at least one laboratory activity.');
    }

    // Check Practical Track Type Compliance
    if (practicalContent.practicalType === 'PROGRAMMING') {
      let problemCount = 0;
      for (const act of practicalContent.activities) {
        if (act.activityType === 'PROGRAMMING') {
          if (act.problems && act.problems.length > 0) {
            problemCount += act.problems.length;
            for (const prob of act.problems) {
              if (!prob.code || prob.code.trim().length < 10) {
                errors.push(
                  `Programming Problem ${prob.problemNumber} ("${prob.title}") is missing solution code.`
                );
              }
              if (!prob.expectedOutput || prob.expectedOutput.trim().length === 0) {
                errors.push(
                  `Programming Problem ${prob.problemNumber} ("${prob.title}") is missing expected output.`
                );
              }
            }
          }
        }
      }
      if (problemCount === 0) {
        errors.push('Programming practical session must contain at least one demonstration problem with code.');
      }
      if (
        expectedProgrammingLanguage &&
        practicalContent.programmingLanguage &&
        !practicalContent.programmingLanguage
          .toLowerCase()
          .includes(expectedProgrammingLanguage.toLowerCase())
      ) {
        warnings.push(
          `Configured language was [${expectedProgrammingLanguage}], but session content generated for [${practicalContent.programmingLanguage}].`
        );
      }
    } else if (practicalContent.practicalType === 'NON_PROGRAMMING') {
      // Must NOT have programming problem code
      for (const act of practicalContent.activities) {
        if (act.activityType === 'PROGRAMMING' || (act.problems && act.problems.length > 0)) {
          errors.push(
            `Non-programming practical contains unexpected programming code blocks in activity "${act.title}".`
          );
        }
        if (
          !act.stepByStepProcedure ||
          act.stepByStepProcedure.length === 0
        ) {
          errors.push(
            `Tool activity "${act.title}" must provide step-by-step procedure instructions.`
          );
        }
      }
      if (
        expectedToolPlatform &&
        practicalContent.toolPlatform &&
        !practicalContent.toolPlatform.toLowerCase().includes(expectedToolPlatform.toLowerCase())
      ) {
        warnings.push(
          `Configured tool platform was [${expectedToolPlatform}], but session content generated for [${practicalContent.toolPlatform}].`
        );
      }
    } else if (practicalContent.practicalType === 'MIXED') {
      const hasTool = practicalContent.activities.some(
        (a) => a.activityType === 'TOOL_NON_PROGRAMMING'
      );
      const hasCode = practicalContent.activities.some(
        (a) => a.activityType === 'PROGRAMMING' && a.problems && a.problems.length > 0
      );
      if (!hasTool || !hasCode) {
        errors.push(
          'Mixed practical session must contain both at least one TOOL_NON_PROGRAMMING activity and at least one PROGRAMMING activity.'
        );
      }
    }
  }

  // 4. Topic Coverage Check
  if (expectedTopics.length > 0) {
    const coveredStr = (content.topicsCovered || []).join(' ').toLowerCase();
    const missingTopics = expectedTopics.filter(
      (topic) => !coveredStr.includes(topic.toLowerCase())
    );
    if (missingTopics.length > 0 && missingTopics.length === expectedTopics.length) {
      errors.push(
        `None of the approved session topics were referenced in the content coverage metadata.`
      );
    } else if (missingTopics.length > 0) {
      warnings.push(
        `Some approved topics may not be explicitly itemized: ${missingTopics.join(', ')}.`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
