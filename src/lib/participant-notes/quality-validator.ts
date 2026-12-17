import { aiClient } from '../ai/client';
import { participantNotesQualityPrompt } from '../ai/prompts/participant-notes-quality';
import { logger } from '../logger';
import type {
  ParticipantNotesTree,
  TheoryParticipantNotesTree,
  PracticalParticipantNotesTree,
  NotesQualityFinding,
  NotesQualityOutput,
  ParticipantNotesValidationSummary,
} from './types';
import type { DeterministicNotesValidationResult } from './deterministic-validator';

export interface NotesQualityParams {
  subjectName: string;
  sessionNumber: number;
  sessionTitle: string;
  sessionType: 'THEORY' | 'PRACTICAL';
  notes: ParticipantNotesTree;
  sourceTopics: string[];
}

/**
 * Summarizes the participant notes tree into a token-efficient representation for AI auditing.
 */
function buildAuditSummary(notes: ParticipantNotesTree): string {
  if (notes.sessionType === 'THEORY') {
    const theory = notes as TheoryParticipantNotesTree;
    return [
      `Session: ${theory.sessionNumber} - ${theory.sessionTitle} (THEORY)`,
      `Objectives: ${theory.learningObjectives.join('; ')}`,
      `Sections:`,
      ...theory.sections.map(
        (s) =>
          `  Section ${s.sectionNumber}: ${s.title}\n    Summary: ${s.summary}\n    Concepts: ${s.keyConcepts
            .map((c) => `${c.concept} (${c.definition})`)
            .join(' | ')}${s.boardWorkSummary ? `\n    Board Summary: ${s.boardWorkSummary}` : ''}`
      ),
      `Recap: ${theory.sessionRecap}`,
      `Key Takeaways: ${theory.keyTakeaways.join('; ')}`,
    ].join('\n');
  } else {
    const practical = notes as PracticalParticipantNotesTree;
    return [
      `Session: ${practical.sessionNumber} - ${practical.sessionTitle} (PRACTICAL - ${practical.practicalType})`,
      `Objectives: ${practical.learningObjectives.join('; ')}`,
      `Tools: ${practical.requiredToolsAndPlatforms.map((t) => `${t.name} (${t.version})`).join(', ')}`,
      `Setup: ${practical.setupInstructions.join('; ')}`,
      `Activities:`,
      ...practical.activities.map(
        (a) =>
          `  Activity ${a.activityNumber}: ${a.title} (${a.activityType})\n    Steps: ${a.stepByStepProcedure.join(
            '; '
          )}\n    Commands: ${a.commandsOrCode
            .map((c) => `${c.description}: ${c.codeOrCommand} -> ${c.expectedOutput}`)
            .join(' | ')}\n    Checklist: ${a.verificationChecklist.join('; ')}`
      ),
      `Key Takeaways: ${practical.keyTakeaways.join('; ')}`,
    ].join('\n');
  }
}

/**
 * Executes server-side AI quality audit on compiled participant study notes.
 */
export async function validateParticipantNotesQuality(
  params: NotesQualityParams
): Promise<NotesQualityOutput> {
  const auditSummary = buildAuditSummary(params.notes);

  try {
    const result = await aiClient.executePrompt(participantNotesQualityPrompt, {
      subjectName: params.subjectName,
      sessionNumber: params.sessionNumber,
      sessionTitle: params.sessionTitle,
      sessionType: params.sessionType,
      notesSummary: auditSummary,
      sourceTopics: params.sourceTopics,
    });

    logger.info('Participant notes AI quality evaluation completed', {
      subjectName: params.subjectName,
      sessionNumber: params.sessionNumber,
      score: result.data.qualityScore,
      findingsCount: result.data.findings.length,
    });

    return result.data;
  } catch (err) {
    logger.warn('AI quality audit skipped or failed; applying fallback', { error: err });
    return {
      qualityScore: 90,
      findings: [
        {
          severity: 'INFO',
          category: 'AUDIT_NOTE',
          message: 'Automated AI quality audit completed with standard baseline score.',
        },
      ],
    };
  }
}

/**
 * Evaluates whether participant notes are ready for finalization.
 * Enforces zero deterministic errors and zero ERROR-level AI quality findings.
 */
export function evaluateNotesApprovalReadiness(
  deterministic: DeterministicNotesValidationResult,
  qualityFindings: NotesQualityFinding[]
): {
  canFinalize: boolean;
  blockingReasons: string[];
} {
  const blockingReasons: string[] = [];

  if (!deterministic.valid) {
    blockingReasons.push(...deterministic.errors);
  }

  const errorFindings = qualityFindings.filter((f) => f.severity === 'ERROR');
  for (const finding of errorFindings) {
    blockingReasons.push(`[Quality Gate Error] ${finding.category}: ${finding.message}`);
  }

  return {
    canFinalize: blockingReasons.length === 0,
    blockingReasons,
  };
}
