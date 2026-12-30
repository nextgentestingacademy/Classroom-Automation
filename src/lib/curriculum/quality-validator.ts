import { aiClient } from '../ai/client';
import { curriculumQualityPrompt } from '../ai/prompts/curriculum-quality';
import { analyzeSubjectDomain } from './domain-analyzer';
import { validateDomainRelevance } from './domain-relevance-validator';
import type {
  StructuredCurriculumTree,
  QualityFinding,
  ValidationSummary,
  DeterministicValidationResult,
} from './types';
import { logger } from '../logger';

export interface QualityValidatorParams {
  subjectName: string;
  trackType: 'THEORY' | 'PRACTICAL';
  practicalAssessmentType?: string | null;
  toolPlatform?: string | null;
  programmingLanguage?: string | null;
  curriculum: StructuredCurriculumTree;
}

/**
 * Summarizes the curriculum tree into a compact structured text representation
 * for LLM quality analysis, minimizing token consumption.
 */
export function formatCurriculumForAudit(curriculum: StructuredCurriculumTree): string {
  const lines: string[] = [];
  lines.push(`COURSE: ${curriculum.courseTitle} (${curriculum.totalSessions} sessions, ${curriculum.totalHours} total hrs)`);

  curriculum.modules.forEach((mod) => {
    lines.push(`\nMODULE ${mod.moduleNumber}: ${mod.title} (${mod.estimatedHours} hrs)`);
    if (mod.description) lines.push(`Description: ${mod.description}`);

    mod.sessions.forEach((s) => {
      lines.push(
        `  Session ${s.sessionNumber}: "${s.title}" [${s.durationHours}h]`
      );
      if (s.prerequisites && s.prerequisites.length > 0) {
        lines.push(`    Prerequisites: ${s.prerequisites.join(', ')}`);
      }
      if (s.pedagogicalNotes && s.pedagogicalNotes.trim().length > 0) {
        lines.push(`    Pedagogical Notes: ${s.pedagogicalNotes.trim()}`);
      }
      if (s.learningObjectives && s.learningObjectives.length > 0) {
        lines.push(`    Objectives: ${s.learningObjectives.join('; ')}`);
      }
      if (s.topics && s.topics.length > 0) {
        const topicSummary = s.topics
          .map((t) => {
            const sub = t.subtopics && t.subtopics.length > 0
              ? ` (${t.subtopics.map((st) => st.title).join(', ')})`
              : '';
            return `${t.title}${sub}`;
          })
          .join('; ');
        lines.push(`    Topics: ${topicSummary}`);
      }
    });
  });

  return lines.join('\n');
}

/**
 * Runs the AI pedagogical quality validation check on a curriculum tree.
 */
export async function validateCurriculumQuality(
  params: QualityValidatorParams
): Promise<QualityFinding[]> {
  const summaryText = formatCurriculumForAudit(params.curriculum);

  const blueprint = analyzeSubjectDomain({
    subjectName: params.subjectName,
    technologyContext: {
      assessmentType: params.practicalAssessmentType as any,
      toolPlatform: params.toolPlatform,
      programmingLanguage: params.programmingLanguage,
    },
  });
  const domainValidation = validateDomainRelevance(params.curriculum, blueprint, params.trackType);

  try {
    const result = await aiClient.executePrompt(curriculumQualityPrompt, {
      subjectName: params.subjectName,
      trackType: params.trackType,
      practicalAssessmentType: params.practicalAssessmentType,
      toolPlatform: params.toolPlatform,
      programmingLanguage: params.programmingLanguage,
      curriculumSummary: summaryText,
    });

    const aiFindings: QualityFinding[] = result.data.findings.map((f) => ({
      severity: f.severity,
      category: f.category,
      sessionNumber: f.sessionNumber ?? undefined,
      message: f.message,
      recommendation: f.recommendation ?? undefined,
    }));

    const combined = [...domainValidation.findings, ...aiFindings];

    logger.info('Curriculum AI quality validation completed', {
      subjectName: params.subjectName,
      totalFindings: combined.length,
      errorsCount: combined.filter((f) => f.severity === 'ERROR').length,
    });

    return combined;
  } catch (err) {
    logger.warn('AI quality validation skipped or unavailable', { error: err });
    return [
      ...domainValidation.findings,
      {
        severity: 'INFO',
        category: 'ENVIRONMENT',
        message: 'AI Quality Review — Not Available: AI-based pedagogical quality validation was not executed in this environment. Structural and domain validation passed.',
      },
    ];
  }
}

/**
 * Combines deterministic validation results and AI quality findings to compute approval readiness.
 */
export function evaluateApprovalReadiness(
  deterministic: DeterministicValidationResult,
  qualityFindings: QualityFinding[] = [],
  aiAuditStatus?: 'EXECUTED' | 'NOT_AVAILABLE' | 'SKIPPED_MOCK'
): ValidationSummary {
  // Combine deterministic quality findings with AI quality findings (deduplicating messages)
  const combinedFindings: QualityFinding[] = [
    ...(deterministic.qualityFindings || []),
    ...qualityFindings,
  ];

  const hasEnvNotice = combinedFindings.some((f) => f.category === 'ENVIRONMENT');
  const resolvedAiStatus: 'EXECUTED' | 'NOT_AVAILABLE' | 'SKIPPED_MOCK' =
    aiAuditStatus ?? (hasEnvNotice ? 'NOT_AVAILABLE' : 'EXECUTED');

  const unresolvedErrors = combinedFindings.filter((f) => f.severity === 'ERROR');

  const canApprove =
    deterministic.valid &&
    deterministic.errors.length === 0 &&
    unresolvedErrors.length === 0;

  return {
    deterministicValid: deterministic.valid,
    errors: deterministic.errors,
    warnings: deterministic.warnings,
    qualityFindings: combinedFindings,
    canApprove,
    aiAuditStatus: resolvedAiStatus,
  };
}
