import crypto from 'crypto';
import type {
  StructuredCurriculumTree,
  QualityFinding,
  ValidationSummary,
  CurriculumQualityReviewRecord,
  QualityReviewTrigger,
  CurriculumTrackType,
} from './types';
import { validateCurriculumDeterministically } from './deterministic-validator';
import { validateSubjectRelevance } from './subject-relevance-validator';
import { analyzeSubjectDomain } from './domain-analyzer';
import { validateDomainRelevance } from './domain-relevance-validator';
import { formatCurriculumForAudit, evaluateApprovalReadiness } from './quality-validator';
import { aiClient, sanitizeAiErrorMessage } from '../ai/client';
import { curriculumQualityPrompt } from '../ai/prompts/curriculum-quality';
import { logger } from '../logger';

// ---------------------------------------------------------------------------
// 1. Canonical Content Hashing (for Stale Detection & Optimistic Concurrency)
// ---------------------------------------------------------------------------

export function computeCurriculumContentHash(tree: StructuredCurriculumTree): string {
  const canonical = {
    courseTitle: (tree.courseTitle || '').trim(),
    trackType: tree.trackType,
    totalSessions: tree.totalSessions,
    totalHours: Number(tree.totalHours),
    hoursPerSession: Number(tree.hoursPerSession),
    courseLearningOutcomes: (tree.courseLearningOutcomes || []).map((clo) => ({
      outcomeCode: (clo.outcomeCode || '').trim(),
      description: (clo.description || '').trim(),
      bloomLevel: clo.bloomLevel || 'UNDERSTAND',
    })),
    modules: (tree.modules || []).map((mod) => ({
      moduleNumber: mod.moduleNumber,
      title: (mod.title || '').trim(),
      description: (mod.description || '').trim(),
      estimatedHours: Number(mod.estimatedHours),
      sessions: (mod.sessions || []).map((s) => ({
        sessionNumber: s.sessionNumber,
        title: (s.title || '').trim(),
        sessionType: s.sessionType,
        durationHours: Number(s.durationHours),
        sequenceOrder: s.sequenceOrder,
        prerequisites: (s.prerequisites || []).map((p) => String(p).trim()),
        pedagogicalNotes: (s.pedagogicalNotes || '').trim(),
        learningObjectives: (s.learningObjectives || []).map((o) => String(o).trim()),
        cloAlignment: (s.cloAlignment || []).map((c) => String(c).trim()),
        topics: (s.topics || []).map((t) => ({
          topicNumber: t.topicNumber,
          title: (t.title || '').trim(),
          description: (t.description || '').trim(),
          sequenceOrder: t.sequenceOrder,
          subtopics: (t.subtopics || []).map((st: any) => ({
            title: typeof st === 'string' ? st.trim() : (st?.title || '').trim(),
            sequence: typeof st === 'string' ? 0 : st?.sequence ?? 0,
          })),
        })),
      })),
    })),
  };

  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

// ---------------------------------------------------------------------------
// 2. Stable Finding Identity & Lifecycle Correlation
// ---------------------------------------------------------------------------

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'their',
  'have', 'has', 'are', 'was', 'were', 'been', 'will', 'would', 'should', 'could',
  'does', 'not', 'but', 'than', 'then', 'when', 'where', 'which', 'while', 'about',
  'before', 'after', 'session', 'sessions', 'module', 'curriculum', 'course',
  'topic', 'topics', 'student', 'students', 'learner', 'learners', 'learning',
  'consider', 'ensure', 'include', 'adding', 'add', 'using', 'more', 'very', 'some',
  'such', 'only', 'also', 'over', 'each', 'many', 'most', 'make', 'made', 'well',
]);

function extractContentTokens(text: string): Set<string> {
  const words = (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(words);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function computeStableFindingId(finding: Pick<QualityFinding, 'category' | 'sessionNumber' | 'message'>): string {
  const tokens = Array.from(extractContentTokens(finding.message)).sort().slice(0, 8);
  const raw = `${finding.category}|${finding.sessionNumber ?? 'course'}|${tokens.join('-')}`;
  const hash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12);
  return `qf-${finding.category.toLowerCase()}-${finding.sessionNumber ?? 'all'}-${hash}`;
}

/**
 * Correlates newly detected findings against the previous successful review's active findings.
 * - Matches by exact stable ID first, then by same (category, sessionNumber) with
 *   semantic token Jaccard similarity >= 0.35.
 * - Never marks a finding RESOLVED merely because a session was edited; a finding is
 *   RESOLVED only when the new completed quality assessment no longer detects it.
 */
export function reconcileFindingsLifecycle(
  previousFindings: QualityFinding[],
  detectedFindings: QualityFinding[],
  reviewedAtIso: string
): {
  activeFindings: QualityFinding[];
  resolvedFindings: QualityFinding[];
} {
  const prevActive = previousFindings.filter(
    (f) => f.category !== 'ENVIRONMENT' && f.status !== 'RESOLVED' && f.status !== 'SUPERSEDED'
  );
  const matchedPrevIndexes = new Set<number>();

  const activeFindings: QualityFinding[] = detectedFindings.map((finding) => {
    if (finding.category === 'ENVIRONMENT') {
      return {
        ...finding,
        id: finding.id || computeStableFindingId(finding),
        status: 'ACTIVE',
        firstDetectedAt: finding.firstDetectedAt || reviewedAtIso,
      };
    }

    const candidateId = finding.id || computeStableFindingId(finding);
    const candidateTokens = extractContentTokens(finding.message);

    // 1. Exact stable ID match
    let matchedIdx = prevActive.findIndex(
      (prev, idx) =>
        !matchedPrevIndexes.has(idx) &&
        (prev.id || computeStableFindingId(prev)) === candidateId
    );

    // 2. Semantic fallback within same category and session scope
    if (matchedIdx === -1) {
      let bestScore = 0;
      for (let idx = 0; idx < prevActive.length; idx++) {
        if (matchedPrevIndexes.has(idx)) continue;
        const prev = prevActive[idx];
        if (prev.category !== finding.category) continue;
        if ((prev.sessionNumber ?? null) !== (finding.sessionNumber ?? null)) continue;
        const score = jaccardSimilarity(extractContentTokens(prev.message), candidateTokens);
        if (score >= 0.35 && score > bestScore) {
          bestScore = score;
          matchedIdx = idx;
        }
      }
    }

    if (matchedIdx !== -1) {
      matchedPrevIndexes.add(matchedIdx);
      const prev = prevActive[matchedIdx];
      return {
        ...finding,
        id: prev.id || candidateId,
        status: 'ACTIVE',
        firstDetectedAt: prev.firstDetectedAt || reviewedAtIso,
        resolvedAt: undefined,
      };
    }

    return {
      ...finding,
      id: candidateId,
      status: 'ACTIVE',
      firstDetectedAt: reviewedAtIso,
      resolvedAt: undefined,
    };
  });

  const resolvedFindings: QualityFinding[] = prevActive
    .filter((_prev, idx) => !matchedPrevIndexes.has(idx))
    .map((prev) => ({
      ...prev,
      id: prev.id || computeStableFindingId(prev),
      status: 'RESOLVED',
      firstDetectedAt: prev.firstDetectedAt || reviewedAtIso,
      resolvedAt: reviewedAtIso,
    }));

  return { activeFindings, resolvedFindings };
}

/**
 * Flags previously active findings as STALE after faculty edits, before revalidation completes.
 */
export function markFindingsStale(findings: QualityFinding[]): QualityFinding[] {
  return (findings || []).map((f) => {
    if (f.category === 'ENVIRONMENT' || f.status === 'RESOLVED' || f.status === 'SUPERSEDED') {
      return f;
    }
    return { ...f, status: 'STALE' };
  });
}

// ---------------------------------------------------------------------------
// 3. Derived Finding Counts (always computed from actual findings)
// ---------------------------------------------------------------------------

export function computeFindingCounts(
  deterministicErrors: string[],
  deterministicWarnings: string[],
  findings: QualityFinding[]
): {
  errorCount: number;
  warningCount: number;
  infoCount: number;
} {
  const activePedagogical = (findings || []).filter(
    (f) => f.category !== 'ENVIRONMENT' && f.status !== 'RESOLVED' && f.status !== 'SUPERSEDED'
  );
  return {
    errorCount:
      (deterministicErrors || []).length +
      activePedagogical.filter((f) => f.severity === 'ERROR').length,
    warningCount:
      (deterministicWarnings || []).length +
      activePedagogical.filter((f) => f.severity === 'WARNING').length,
    infoCount: activePedagogical.filter((f) => f.severity === 'INFO').length,
  };
}

// ---------------------------------------------------------------------------
// 4. Timestamp Formatting (UTC stored -> user local timezone displayed)
// ---------------------------------------------------------------------------

export function formatReviewTimestamp(iso?: string | null): string {
  if (!iso) return 'Never reviewed';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Never reviewed';
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-GB', { month: 'short' });
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

// ---------------------------------------------------------------------------
// 5. In-Process Concurrency Lock (Prevents duplicate conflicting reviews)
// ---------------------------------------------------------------------------

const globalForLocks = globalThis as typeof globalThis & {
  _ngtaActiveReviewLocks?: Map<string, string>;
};

if (!globalForLocks._ngtaActiveReviewLocks) {
  globalForLocks._ngtaActiveReviewLocks = new Map<string, string>();
}

const activeReviewLocks = globalForLocks._ngtaActiveReviewLocks;

export function acquireReviewLock(curriculumKey: string): string | null {
  if (activeReviewLocks.has(curriculumKey)) {
    return null;
  }
  const token = crypto.randomUUID();
  activeReviewLocks.set(curriculumKey, token);
  return token;
}

export function releaseReviewLock(curriculumKey: string, token: string): void {
  if (activeReviewLocks.get(curriculumKey) === token) {
    activeReviewLocks.delete(curriculumKey);
  }
}

export function isReviewLocked(curriculumKey: string): boolean {
  return activeReviewLocks.has(curriculumKey);
}

// ---------------------------------------------------------------------------
// 6. Full Strict Quality Review Runner (Deterministic + Domain + Pedagogical AI)
// ---------------------------------------------------------------------------

export interface RunQualityReviewInput {
  subjectId: string;
  subjectName: string;
  subjectDescription?: string | null;
  instituteId: string;
  curriculumId: string;
  curriculumVersionId: string;
  curriculumVersionNumber: string;
  trackType: CurriculumTrackType;
  expectedSessionCount: number;
  expectedHoursPerSession: number;
  expectedTotalHours: number;
  technologyContext?: {
    assessmentType?: string | null;
    toolPlatform?: string | null;
    programmingLanguage?: string | null;
  };
  tree: StructuredCurriculumTree;
  previousFindings: QualityFinding[];
  actorId: string;
  trigger: QualityReviewTrigger;
  isMockKey: boolean;
  apiKey?: string | null;
  priorHistoryCount?: number;
}

export interface RunQualityReviewOutcome {
  success: boolean;
  record: CurriculumQualityReviewRecord;
  summary?: ValidationSummary;
  error?: string;
}

/**
 * Evaluates the complete latest curriculum tree strictly for validation and reporting.
 * NEVER modifies curriculum content, session counts, durations, ordering, or approval status.
 * On AI failure with a configured live key, returns success: false with a FAILED review record
 * so the caller preserves the last successful review and faculty edits.
 */
export async function executeQualityReview(
  input: RunQualityReviewInput
): Promise<RunQualityReviewOutcome> {
  const startTime = Date.now();
  const contentHash = computeCurriculumContentHash(input.tree);
  const reviewId = crypto.randomUUID();

  // 1. Deterministic Capacity & Integrity Checks
  const deterministicResult = validateCurriculumDeterministically({
    curriculum: input.tree,
    expectedSessionCount: input.expectedSessionCount,
    expectedHoursPerSession: input.expectedHoursPerSession,
    expectedTotalHours: input.expectedTotalHours,
    trackType: input.trackType,
  });

  // 2. Domain Relevance & Anti-Contamination Checks
  const relevanceResult = validateSubjectRelevance(input.tree, {
    subjectName: input.subjectName,
    subjectDescription: input.subjectDescription,
    trackType: input.trackType,
    technologyContext: input.technologyContext as any,
  });

  const blueprint = analyzeSubjectDomain({
    subjectName: input.subjectName,
    technologyContext: {
      assessmentType: input.technologyContext?.assessmentType as any,
      toolPlatform: input.technologyContext?.toolPlatform,
      programmingLanguage: input.technologyContext?.programmingLanguage,
    },
  });
  const domainValidation = validateDomainRelevance(input.tree, blueprint, input.trackType);

  let aiFindings: QualityFinding[] = [];
  let aiAuditStatus: 'EXECUTED' | 'NOT_AVAILABLE' | 'SKIPPED_MOCK' = input.isMockKey
    ? 'SKIPPED_MOCK'
    : 'NOT_AVAILABLE';

  if (!input.isMockKey) {
    try {
      const summaryText = formatCurriculumForAudit(input.tree);
      const aiResult = await aiClient.executePrompt(curriculumQualityPrompt, {
        subjectName: input.subjectName,
        trackType: input.trackType,
        practicalAssessmentType: input.technologyContext?.assessmentType,
        toolPlatform: input.technologyContext?.toolPlatform,
        programmingLanguage: input.technologyContext?.programmingLanguage,
        curriculumSummary: summaryText,
      });

      aiFindings = aiResult.data.findings.map((f) => ({
        severity: f.severity,
        category: f.category,
        sessionNumber: f.sessionNumber ?? undefined,
        message: f.message,
        recommendation: f.recommendation ?? undefined,
      }));
      aiAuditStatus = 'EXECUTED';
    } catch (err: unknown) {
      const safeErr = sanitizeAiErrorMessage(
        err instanceof Error ? err.message : String(err),
        input.apiKey
      );
      const reviewedAt = new Date().toISOString();
      const durationMs = Date.now() - startTime;
      logger.warn('Quality review AI evaluation failed; preserving previous successful review', {
        subjectId: input.subjectId,
        curriculumId: input.curriculumId,
        versionId: input.curriculumVersionId,
        trigger: input.trigger,
        error: safeErr,
      });

      const failedRecord: CurriculumQualityReviewRecord = {
        id: reviewId,
        instituteId: input.instituteId,
        subjectId: input.subjectId,
        curriculumId: input.curriculumId,
        curriculumVersionId: input.curriculumVersionId,
        curriculumVersionNumber: input.curriculumVersionNumber,
        contentHash,
        reviewedAt,
        actorId: input.actorId,
        trigger: input.trigger,
        status: 'FAILED',
        deterministicValid: deterministicResult.valid,
        deterministicErrors: deterministicResult.errors,
        deterministicWarnings: deterministicResult.warnings,
        errorCount: deterministicResult.errors.length,
        warningCount: deterministicResult.warnings.length,
        infoCount: 0,
        aiAuditStatus: 'NOT_AVAILABLE',
        findings: [],
        resolvedFindings: [],
        errorMessage: safeErr,
        durationMs,
      };

      return {
        success: false,
        record: failedRecord,
        error: 'Quality review could not be completed. Your curriculum changes have been preserved. Please retry.',
      };
    }
  }

  const reviewedAt = new Date().toISOString();
  const durationMs = Date.now() - startTime;

  const rawCombinedFindings: QualityFinding[] = [
    ...(deterministicResult.qualityFindings || []),
    ...relevanceResult.findings,
    ...domainValidation.findings,
    ...aiFindings,
  ];

  // Reconcile finding lifecycle against previous successful review
  const { activeFindings, resolvedFindings } = reconcileFindingsLifecycle(
    input.previousFindings,
    rawCombinedFindings,
    reviewedAt
  );

  // Deduplicate exact identical stable IDs while preserving first occurrence
  const seenIds = new Set<string>();
  const dedupedActive: QualityFinding[] = [];
  for (const f of activeFindings) {
    const id = f.id || computeStableFindingId(f);
    if (!seenIds.has(id)) {
      seenIds.add(id);
      dedupedActive.push({ ...f, id });
    }
  }

  const counts = computeFindingCounts(
    deterministicResult.errors,
    deterministicResult.warnings,
    dedupedActive
  );

  const readiness = evaluateApprovalReadiness(
    {
      ...deterministicResult,
      qualityFindings: [], // already merged in dedupedActive
    },
    dedupedActive,
    aiAuditStatus
  );

  const record: CurriculumQualityReviewRecord = {
    id: reviewId,
    instituteId: input.instituteId,
    subjectId: input.subjectId,
    curriculumId: input.curriculumId,
    curriculumVersionId: input.curriculumVersionId,
    curriculumVersionNumber: input.curriculumVersionNumber,
    contentHash,
    reviewedAt,
    actorId: input.actorId,
    trigger: input.trigger,
    status: 'COMPLETED',
    deterministicValid: deterministicResult.valid,
    deterministicErrors: deterministicResult.errors,
    deterministicWarnings: deterministicResult.warnings,
    errorCount: counts.errorCount,
    warningCount: counts.warningCount,
    infoCount: counts.infoCount,
    aiAuditStatus,
    findings: dedupedActive,
    resolvedFindings,
    durationMs,
  };

  const summary: ValidationSummary = {
    ...readiness,
    lastReviewedAt: reviewedAt,
    lastReviewId: reviewId,
    lastReviewTrigger: input.trigger,
    lastReviewStatus: 'COMPLETED',
    lastReviewContentHash: contentHash,
    currentContentHash: contentHash,
    isStale: false,
    lastFailedReviewAt: null,
    lastFailedReviewError: null,
    reviewHistoryCount: (input.priorHistoryCount ?? 0) + 1,
  };

  return {
    success: true,
    record,
    summary,
  };
}

/**
 * Helper to determine if a real (non-mock, non-placeholder) Gemini API key is configured.
 */
export function resolveGeminiKeyStatus(): {
  apiKey: string;
  apiKeyPresent: boolean;
  isMockKey: boolean;
} {
  const rawApiKey = process.env.GEMINI_API_KEY;
  let apiKey = rawApiKey ? rawApiKey.trim() : '';
  if (
    (apiKey.startsWith('"') && apiKey.endsWith('"')) ||
    (apiKey.startsWith("'") && apiKey.endsWith("'"))
  ) {
    apiKey = apiKey.slice(1, -1).trim();
  }
  const apiKeyPresent = apiKey.length > 0;
  const isMockKey =
    !apiKeyPresent ||
    apiKey.startsWith('mock_') ||
    apiKey.includes('placeholder') ||
    apiKey === 'mock_gemini_api_key';
  return { apiKey, apiKeyPresent, isMockKey };
}
