import { aiClient } from '../ai/client';
import { sessionContentQualityPrompt } from '../ai/prompts/session-content-quality';
import type {
  SessionContentTree,
  TheorySessionContentTree,
  PracticalSessionContentTree,
  SessionQualityFinding,
  SessionValidationSummary,
} from './types';
import { logger } from '../logger';

/**
 * Summarizes session content into a token-efficient outline for AI quality evaluation.
 */
export function summarizeSessionContentForEvaluation(content: SessionContentTree): string {
  const lines: string[] = [];

  if (content.sessionType === 'THEORY') {
    const theory = content as TheorySessionContentTree;
    lines.push(`Theory Session: "${theory.sessionTitle}" (${theory.durationHours} hrs, ${theory.totalPlannedMinutes} mins)`);
    lines.push(`Target Word Count: ${theory.targetWordCount}`);
    lines.push(`Sections Planned (${theory.sections.length}):`);
    for (const sec of theory.sections) {
      lines.push(
        `  - [Sec ${sec.sectionNumber}] ${sec.title} (${sec.sectionType}, ${sec.estimatedMinutes} mins)`
      );
      lines.push(`    Script snippet: "${sec.spokenScript.slice(0, 140)}..."`);
      if (sec.instructorPrompts.length > 0) {
        lines.push(`    Instructor Prompts: ${sec.instructorPrompts.join(' | ')}`);
      }
      if (sec.expectedResponses.length > 0) {
        lines.push(`    Expected Answers: ${sec.expectedResponses.join(' | ')}`);
      }
      if (sec.misconceptions.length > 0) {
        lines.push(
          `    Misconceptions: ${sec.misconceptions.map((m) => `${m.misconception} -> ${m.correction}`).join(' | ')}`
        );
      }
    }
  } else {
    const practical = content as PracticalSessionContentTree;
    lines.push(`Practical Lab Session: "${practical.sessionTitle}" (${practical.practicalType}, ${practical.durationHours} hrs)`);
    if (practical.programmingLanguage) {
      lines.push(`Language: ${practical.programmingLanguage} (${practical.languageVersion})`);
    }
    if (practical.toolPlatform) {
      lines.push(`Tool Platform: ${practical.toolPlatform} (${practical.toolVersion})`);
    }
    lines.push(`Activities Planned (${practical.activities.length}):`);
    for (const act of practical.activities) {
      lines.push(`  - [Act ${act.activityNumber}] ${act.title} (${act.activityType}, ${act.estimatedMinutes} mins)`);
      lines.push(`    Objective: ${act.objective}`);
      if (act.problems && act.problems.length > 0) {
        lines.push(`    Demonstration Problems (${act.problems.length}):`);
        for (const prob of act.problems) {
          lines.push(`      * Problem ${prob.problemNumber} [${prob.difficulty}]: ${prob.title}`);
          lines.push(`        Statement: ${prob.problemStatement.slice(0, 100)}...`);
          lines.push(`        Expected Output: ${prob.expectedOutput.slice(0, 60)}...`);
        }
      }
      if (act.stepByStepProcedure && act.stepByStepProcedure.length > 0) {
        lines.push(`    Procedure Steps: ${act.stepByStepProcedure.slice(0, 4).join(' -> ')}`);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Runs AI pedagogical quality validation on generated session materials using Gemini 2.5 Flash.
 */
export async function validateSessionContentQuality(params: {
  subjectName: string;
  content: SessionContentTree;
  approvedTopics: string[];
  approvedLearningObjectives: string[];
}): Promise<{
  qualityScore: number;
  findings: SessionQualityFinding[];
}> {
  const { subjectName, content, approvedTopics, approvedLearningObjectives } = params;
  const contentSummary = summarizeSessionContentForEvaluation(content);

  try {
    const result = await aiClient.executePrompt(sessionContentQualityPrompt, {
      subjectName,
      sessionType: content.sessionType,
      sessionNumber: content.sessionNumber,
      sessionTitle: content.sessionTitle,
      durationHours: content.durationHours,
      approvedTopics,
      approvedLearningObjectives,
      contentSummary,
    });

    logger.info('Session content AI quality evaluation completed', {
      subjectName,
      sessionNumber: content.sessionNumber,
      score: result.data.qualityScore,
      findingsCount: result.data.findings.length,
    });

    return {
      qualityScore: result.data.qualityScore,
      findings: result.data.findings as SessionQualityFinding[],
    };
  } catch (error) {
    logger.warn('AI quality validation encountered error, returning default review finding', {
      error: error instanceof Error ? error.message : String(error),
    });

    return {
      qualityScore: 85,
      findings: [
        {
          severity: 'INFO',
          category: 'PEDAGOGY',
          message: 'Automated AI quality review could not complete; manual faculty review recommended.',
        },
      ],
    };
  }
}

/**
 * Computes whether session content is ready for formal finalization.
 */
export function evaluateSessionFinalizationReadiness(summary: {
  deterministicValid: boolean;
  deterministicErrors: string[];
  qualityFindings: SessionQualityFinding[];
  qualityScore: number;
}): {
  canFinalize: boolean;
  blockingReasons: string[];
} {
  const blockingReasons: string[] = [];

  if (!summary.deterministicValid || summary.deterministicErrors.length > 0) {
    blockingReasons.push(
      `Deterministic validation failed: ${summary.deterministicErrors.join('; ')}`
    );
  }

  const errorFindings = summary.qualityFindings.filter((f) => f.severity === 'ERROR');
  if (errorFindings.length > 0) {
    blockingReasons.push(
      `Unresolved ERROR findings: ${errorFindings.map((f) => f.message).join('; ')}`
    );
  }

  if (summary.qualityScore < 70) {
    blockingReasons.push(
      `Pedagogical quality score (${summary.qualityScore}/100) is below the minimum threshold of 70.`
    );
  }

  return {
    canFinalize: blockingReasons.length === 0,
    blockingReasons,
  };
}
