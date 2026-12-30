import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as sessionModule from '@/lib/auth/session';
import { aiClient, AiServiceError } from '@/lib/ai/client';
import {
  computeCurriculumContentHash,
  computeStableFindingId,
  reconcileFindingsLifecycle,
  computeFindingCounts,
  formatReviewTimestamp,
  markFindingsStale,
} from '@/lib/curriculum/quality-review-service';
import {
  generateCurriculumAction,
  updateCurriculumDraftAction,
  rerunQualityReviewAction,
  getQualityReviewHistoryAction,
  getCurriculumAction,
} from '@/lib/actions/curriculum';
import { DEMO_IDS } from '@/lib/dev/demo-data';
import {
  saveDevSubject,
  saveDevCurriculum,
  getDevCurriculum,
  appendDevQualityReview,
  getDevQualityReviews,
} from '@/lib/dev/demo-store';
import type { StructuredCurriculumTree, QualityFinding } from '@/lib/curriculum/types';

function makeMarathaTree(overrides?: Partial<StructuredCurriculumTree>): StructuredCurriculumTree {
  const titles = [
    'Geopolitical Landscape of the 17th Century Deccan',
    'Early Life and Swarajya Vision of Shivaji Maharaj',
    'Military Innovations and Fort Architecture',
    'Conflict with Bijapur and the Afzal Khan Episode',
    'Conflict with the Mughal Empire and Treaty of Purandar',
    'Agra Visit, Escape, and Strategic Recovery',
    'Coronation at Raigad and Hindavi Swarajya',
    'Ashta Pradhan Mandal and Civil Administration',
    'Revenue Systems, Agriculture, and Maratha Economy',
    'Maratha Navy and Coastal Defense along the Konkan',
    'Sambhaji Maharaj and the War of Twenty-Seven Years',
    'Rise of the Peshwas and Expansion Under Baji Rao I',
    'The Battle of Panipat (1761)',
    'Anglo-Maratha Wars and Regional Confederacy',
    'Cultural Legacy, Architecture, and Historiography',
  ];

  const sessions = titles.map((title, idx) => ({
    sessionNumber: idx + 1,
    title,
    sessionType: 'THEORY' as const,
    durationHours: 1,
    sequenceOrder: idx + 1,
    prerequisites: idx === 0 ? [] : [`Session ${idx}`],
    pedagogicalNotes: 'Use primary sources and maps.',
    learningObjectives: [`Analyze key historical developments in ${title}`],
    cloAlignment: ['CLO-1'],
    topics: [
      {
        topicNumber: 1,
        title: `Core Concepts of ${title}`,
        description: `Detailed examination of ${title}`,
        sequenceOrder: 1,
        subtopics: [
          { title: 'Historical Context and Primary Sources', sequence: 1 },
          { title: 'Strategic Impact and Evaluation', sequence: 2 },
        ],
      },
    ],
  }));

  return {
    courseTitle: 'History of Maratha Empire',
    trackType: 'THEORY',
    totalSessions: 15,
    totalHours: 15,
    hoursPerSession: 1,
    modules: [
      { moduleNumber: 1, title: 'Foundations', estimatedHours: 5, sequenceOrder: 1, sessions: sessions.slice(0, 5) },
      { moduleNumber: 2, title: 'Consolidation', estimatedHours: 5, sequenceOrder: 2, sessions: sessions.slice(5, 10) },
      { moduleNumber: 3, title: 'Expansion & Legacy', estimatedHours: 5, sequenceOrder: 3, sessions: sessions.slice(10, 15) },
    ],
    courseLearningOutcomes: [
      { outcomeCode: 'CLO-1', description: 'Analyze the rise and evolution of the Maratha Empire.', bloomLevel: 'ANALYZE', sequenceOrder: 1 },
    ],
    ...overrides,
  };
}

function seedMarathaCurriculum(subjectId: string, initialFindings: QualityFinding[] = []) {
  const curriculumId = `dev-curr-${subjectId}-theory`;
  const versionId = `dev-ver-${subjectId}-theory-v0.1`;
  const tree = makeMarathaTree();
  const contentHash = computeCurriculumContentHash(tree);
  const initialTimestamp = '2026-12-20T10:00:00.000Z';

  saveDevSubject({
    id: subjectId,
    instituteId: DEMO_IDS.INSTITUTE,
    facultyId: DEMO_IDS.FACULTY_USER,
    name: 'History of Maratha Empire',
    code: 'HIST-301',
    theoryRequired: true,
    practicalRequired: false,
    theoryCurriculumReady: false,
    theorySessionsCount: 15,
    theoryHoursPerSession: '1',
    status: 'READY_FOR_GENERATION',
  });

  const taggedFindings: QualityFinding[] = initialFindings.map((f) => ({
    ...f,
    id: f.id || computeStableFindingId(f),
    status: 'ACTIVE',
    firstDetectedAt: initialTimestamp,
  }));

  const counts = computeFindingCounts([], [], taggedFindings);

  const summary = {
    deterministicValid: true,
    errors: [],
    warnings: [],
    qualityFindings: taggedFindings,
    canApprove: counts.errorCount === 0,
    aiAuditStatus: 'EXECUTED' as const,
    lastReviewedAt: initialTimestamp,
    lastReviewId: `rev-init-${subjectId}`,
    lastReviewTrigger: 'INITIAL_GENERATION' as const,
    lastReviewStatus: 'COMPLETED' as const,
    lastReviewContentHash: contentHash,
    currentContentHash: contentHash,
    isStale: false,
    reviewHistoryCount: 1,
  };

  saveDevCurriculum(subjectId, 'THEORY', {
    curriculum: {
      id: curriculumId,
      instituteId: DEMO_IDS.INSTITUTE,
      subjectId,
      type: 'THEORY',
      status: 'READY_FOR_REVIEW',
      currentVersionId: versionId,
      createdAt: new Date(initialTimestamp),
      updatedAt: new Date(initialTimestamp),
    },
    currentVersion: {
      id: versionId,
      curriculumId,
      versionNumber: '0.1',
      versionMajor: 0,
      versionMinor: 1,
      status: 'READY_FOR_REVIEW',
      isAuthoritative: false,
      title: 'History of Maratha Empire - THEORY Curriculum (v0.1)',
      totalSessions: 15,
      totalHours: '15',
      structureSnapshot: tree,
      validationFindings: summary,
      createdBy: DEMO_IDS.FACULTY_USER,
      createdAt: initialTimestamp,
      updatedAt: initialTimestamp,
    },
    versions: [
      {
        id: versionId,
        curriculumId,
        versionNumber: '0.1',
        versionMajor: 0,
        versionMinor: 1,
        status: 'READY_FOR_REVIEW',
        isAuthoritative: false,
        title: 'History of Maratha Empire - THEORY Curriculum (v0.1)',
        totalSessions: 15,
        totalHours: '15',
        structureSnapshot: tree,
        validationFindings: summary,
        createdBy: DEMO_IDS.FACULTY_USER,
        createdAt: initialTimestamp,
        updatedAt: initialTimestamp,
      },
    ],
  });

  appendDevQualityReview({
    id: `rev-init-${subjectId}`,
    instituteId: DEMO_IDS.INSTITUTE,
    subjectId,
    curriculumId,
    curriculumVersionId: versionId,
    curriculumVersionNumber: '0.1',
    contentHash,
    reviewedAt: initialTimestamp,
    actorId: DEMO_IDS.FACULTY_USER,
    trigger: 'INITIAL_GENERATION',
    status: 'COMPLETED',
    deterministicValid: true,
    deterministicErrors: [],
    deterministicWarnings: [],
    errorCount: counts.errorCount,
    warningCount: counts.warningCount,
    infoCount: counts.infoCount,
    aiAuditStatus: 'EXECUTED',
    findings: taggedFindings,
    resolvedFindings: [],
  });

  return { curriculumId, versionId, tree, contentHash, initialTimestamp };
}

function mockAiQualityFindings(findings: QualityFinding[]) {
  return vi.spyOn(aiClient, 'executePrompt').mockResolvedValueOnce({
    data: {
      overallAssessment: 'Evaluated curriculum quality.',
      findings: findings.map((f) => ({
        severity: f.severity,
        category: f.category,
        sessionNumber: f.sessionNumber ?? null,
        message: f.message,
        recommendation: f.recommendation ?? null,
      })),
    },
    rawText: '{}',
    model: 'gemini-3.1-flash-lite',
    promptId: 'CURRICULUM_QUALITY_CHECK_V1',
    promptVersion: '2.0.0',
    durationMs: 250,
    attempts: 1,
  });
}

describe('Curriculum Quality Assurance Revalidation Workflow', () => {
  const originalEnv = { ...process.env };
  const facultyUser: sessionModule.AuthenticatedUser = {
    id: DEMO_IDS.FACULTY_USER,
    instituteId: DEMO_IDS.INSTITUTE,
    email: 'faculty@demo.local',
    role: 'FACULTY',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      ENABLE_DEMO_SEED: 'true',
      GEMINI_API_KEY: 'AQ.fake_qa_revalidation_test_key_00000000000',
    };
    vi.spyOn(sessionModule, 'assertAuthenticatedUser').mockResolvedValue(facultyUser);
    vi.spyOn(sessionModule, 'getAuthenticatedUser').mockResolvedValue(facultyUser);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('formats UTC timestamps cleanly and displays Never reviewed when missing', () => {
    expect(formatReviewTimestamp(null)).toBe('Never reviewed');
    expect(formatReviewTimestamp(undefined)).toBe('Never reviewed');
    expect(formatReviewTimestamp('invalid-date')).toBe('Never reviewed');
    const formatted = formatReviewTimestamp('2026-12-20T10:30:00.000Z');
    expect(formatted).toMatch(/^\d{2} [A-Za-z]{3} 2026, \d{2}:\d{2}$/);
  });

  it('A. triggers AUTOMATIC quality revalidation after editing Session 11 and references updated version', async () => {
    const subjectId = `qa-auto-${Date.now()}`;
    const { curriculumId, versionId, tree } = seedMarathaCurriculum(subjectId, [
      {
        severity: 'WARNING',
        category: 'PREREQUISITE',
        sessionNumber: 11,
        message: 'Session 11 lacks clear prerequisite link to the Coronation and Administration.',
        recommendation: 'Add Coronation and Ashta Pradhan context to prerequisites.',
      },
    ]);

    const updatedTree = JSON.parse(JSON.stringify(tree)) as StructuredCurriculumTree;
    updatedTree.modules[2].sessions[0].prerequisites = ['Session 7: Coronation at Raigad', 'Session 8: Ashta Pradhan Mandal'];
    updatedTree.modules[2].sessions[0].title = 'Sambhaji Maharaj, Administration Continuity, and the War of Twenty-Seven Years';

    // AI review after edit no longer detects Session 11 prerequisite issue
    mockAiQualityFindings([]);

    const res = await updateCurriculumDraftAction(versionId, updatedTree);
    expect(res.success).toBe(true);
    expect(res.versionNumber).toBe('0.2');
    expect(res.autoRevalidated).toBe(true);
    expect(res.reviewRecord?.trigger).toBe('AUTOMATIC');
    expect(res.reviewRecord?.curriculumVersionNumber).toBe('0.2');
    expect(res.reviewRecord?.resolvedFindings.length).toBe(1);
    expect(res.reviewRecord?.resolvedFindings[0].category).toBe('PREREQUISITE');
    expect(res.summary.isStale).toBe(false);
    expect(res.summary.lastReviewTrigger).toBe('AUTOMATIC');
    expect(res.summary.lastReviewStatus).toBe('COMPLETED');
    expect(res.summary.qualityFindings.filter((f) => f.category === 'PREREQUISITE')).toHaveLength(0);

    const history = getDevQualityReviews(curriculumId);
    expect(history).toHaveLength(2);
    expect(history[0].trigger).toBe('AUTOMATIC');
    expect(history[1].trigger).toBe('INITIAL_GENERATION');
    // Original history record untouched (immutable)
    expect(history[1].findings).toHaveLength(1);
    expect(history[1].findings[0].category).toBe('PREREQUISITE');
  });

  it('B. executes MANUAL Re-run Quality Review against latest persisted curriculum without modifying content', async () => {
    const subjectId = `qa-manual-${Date.now()}`;
    const { versionId, tree } = seedMarathaCurriculum(subjectId, [
      { severity: 'WARNING', category: 'BALANCE', sessionNumber: 5, message: 'Session 5 covers too many campaigns for 1 hour.' },
    ]);
    const originalHash = computeCurriculumContentHash(tree);

    mockAiQualityFindings([
      { severity: 'INFO', category: 'PEDAGOGY', sessionNumber: 8, message: 'Consider comparative chart of Ashta Pradhan roles.' },
    ]);

    const res = await rerunQualityReviewAction(versionId, 'MANUAL');
    expect(res.success).toBe(true);
    expect(res.reviewRecord?.trigger).toBe('MANUAL');
    expect(res.reviewRecord?.warningCount).toBe(0);
    expect(res.reviewRecord?.infoCount).toBe(1);
    expect(res.reviewRecord?.resolvedFindings.some((f) => f.category === 'BALANCE')).toBe(true);
    expect(res.summary?.lastReviewTrigger).toBe('MANUAL');
    expect(res.summary?.lastReviewedAt).toBeTruthy();

    // Curriculum content strictly untouched
    const latest = getDevCurriculum(subjectId, 'THEORY');
    expect(computeCurriculumContentHash(latest.currentVersion.structureSnapshot)).toBe(originalHash);
    expect(latest.currentVersion.status).toBe('READY_FOR_REVIEW'); // never auto-approved
  });

  it('C, D, E, F. correlates lifecycle across PREREQUISITE, BLOOM, BALANCE, and PEDAGOGY findings', () => {
    const t1 = '2026-12-20T10:00:00.000Z';
    const t2 = '2026-12-20T10:15:00.000Z';

    const review1: QualityFinding[] = [
      {
        severity: 'WARNING',
        category: 'PREREQUISITE',
        sessionNumber: 11,
        message: 'Session 11 lacks prerequisite linkage to earlier Swarajya administrative institutions.',
      },
      {
        severity: 'INFO',
        category: 'BLOOM',
        sessionNumber: 12,
        message: 'Learning objectives rely on recall rather than higher-order evaluation of Peshwa diplomacy.',
      },
      {
        severity: 'WARNING',
        category: 'BALANCE',
        sessionNumber: 13,
        message: 'Session 13 is overloaded with military campaigns and political treaties.',
      },
      {
        severity: 'INFO',
        category: 'PEDAGOGY',
        sessionNumber: 15,
        message: 'Core concept of Hindavi Swarajya progression should be synthesized in the final lecture.',
      },
    ];

    const stale = markFindingsStale(review1.map((f) => ({ ...f, status: 'ACTIVE' as const })));
    expect(stale.every((f) => f.status === 'STALE')).toBe(true);

    // Review 2: PREREQUISITE and BALANCE resolved; BLOOM (minor wording diff) & PEDAGOGY still ACTIVE
    const review2Detected: QualityFinding[] = [
      {
        severity: 'INFO',
        category: 'BLOOM',
        sessionNumber: 12,
        message: 'Objectives still rely on recall without higher-order evaluation task for Peshwa diplomacy.',
      },
      {
        severity: 'INFO',
        category: 'PEDAGOGY',
        sessionNumber: 15,
        message: 'Core concept of Hindavi Swarajya progression should be synthesized in the final lecture.',
      },
    ];

    const { activeFindings, resolvedFindings } = reconcileFindingsLifecycle(
      review1.map((f) => ({ ...f, id: computeStableFindingId(f), status: 'ACTIVE', firstDetectedAt: t1 })),
      review2Detected,
      t2
    );

    expect(activeFindings).toHaveLength(2);
    expect(activeFindings.every((f) => f.status === 'ACTIVE')).toBe(true);
    expect(activeFindings.every((f) => f.firstDetectedAt === t1)).toBe(true);

    expect(resolvedFindings).toHaveLength(2);
    expect(resolvedFindings.map((f) => f.category).sort()).toEqual(['BALANCE', 'PREREQUISITE']);
    expect(resolvedFindings.every((f) => f.status === 'RESOLVED' && f.resolvedAt === t2)).toBe(true);

    const counts = computeFindingCounts([], [], activeFindings);
    expect(counts).toEqual({ errorCount: 0, warningCount: 0, infoCount: 2 });
  });

  it('G. preserves immutable audit history across multiple reviews and returns history via getCurriculumAction', async () => {
    const subjectId = `qa-history-${Date.now()}`;
    const { curriculumId, versionId, tree } = seedMarathaCurriculum(subjectId, [
      { severity: 'WARNING', category: 'PREREQUISITE', sessionNumber: 11, message: 'Missing prerequisite link for Sambhaji era.' },
    ]);

    mockAiQualityFindings([
      { severity: 'WARNING', category: 'PREREQUISITE', sessionNumber: 11, message: 'Missing prerequisite link for Sambhaji era.' },
      { severity: 'INFO', category: 'BLOOM', sessionNumber: 14, message: 'Add evaluation objective on trade revenue.' },
    ]);
    await rerunQualityReviewAction(versionId, 'MANUAL');

    const edited = JSON.parse(JSON.stringify(tree)) as StructuredCurriculumTree;
    edited.modules[2].sessions[0].pedagogicalNotes = 'Connect to Ashta Pradhan administrative continuity.';
    mockAiQualityFindings([
      { severity: 'INFO', category: 'BLOOM', sessionNumber: 14, message: 'Add evaluation objective on trade revenue.' },
    ]);
    await updateCurriculumDraftAction(versionId, edited);

    const histRes = await getQualityReviewHistoryAction(curriculumId);
    expect(histRes.success).toBe(true);
    expect(histRes.reviews).toHaveLength(3);
    expect(histRes.reviews.map((r) => r.trigger)).toEqual(['AUTOMATIC', 'MANUAL', 'INITIAL_GENERATION']);

    // Verify immutability of earlier snapshots
    expect(histRes.reviews[2].warningCount).toBe(1);
    expect(histRes.reviews[1].warningCount).toBe(1);
    expect(histRes.reviews[1].infoCount).toBe(1);
    expect(histRes.reviews[0].warningCount).toBe(0);
    expect(histRes.reviews[0].infoCount).toBe(1);
    expect(histRes.reviews[0].resolvedFindings).toHaveLength(1);

    // Refresh/navigation retrieval includes full reviewHistory
    const reloaded = await getCurriculumAction(subjectId, 'THEORY');
    expect(reloaded.reviewHistory).toHaveLength(3);
  });

  it('H. preserves faculty edits and previous successful review when Gemini fails, and allows manual retry', async () => {
    const subjectId = `qa-fail-${Date.now()}`;
    const { curriculumId, versionId, tree, initialTimestamp } = seedMarathaCurriculum(subjectId, [
      { severity: 'WARNING', category: 'BALANCE', sessionNumber: 4, message: 'Overloaded Bijapur campaign session.' },
    ]);

    const edited = JSON.parse(JSON.stringify(tree)) as StructuredCurriculumTree;
    edited.modules[2].sessions[0].title = 'Faculty Custom Edited Session 11 Title';

    vi.spyOn(aiClient, 'executePrompt').mockRejectedValueOnce(
      new AiServiceError('Gemini API request timed out after 180000ms.', 'TIMEOUT')
    );

    const editRes = await updateCurriculumDraftAction(versionId, edited);
    expect(editRes.success).toBe(true); // Faculty edits SAVED!
    expect(editRes.autoRevalidated).toBe(false);
    expect(editRes.reviewError).toContain('Your curriculum changes have been preserved');
    expect(editRes.summary.lastReviewStatus).toBe('FAILED');
    expect(editRes.summary.lastReviewedAt).toBe(initialTimestamp); // Previous successful timestamp preserved!
    expect(editRes.summary.lastFailedReviewAt).toBeTruthy();
    expect(editRes.summary.isStale).toBe(true);

    // Confirm faculty edit persisted intact
    const saved = getDevCurriculum(subjectId, 'THEORY');
    expect(saved.currentVersion.structureSnapshot.modules[2].sessions[0].title).toBe(
      'Faculty Custom Edited Session 11 Title'
    );

    // Previous successful review still intact in audit history alongside failed attempt
    const historyBeforeRetry = getDevQualityReviews(curriculumId);
    expect(historyBeforeRetry).toHaveLength(2);
    expect(historyBeforeRetry[0].status).toBe('FAILED');
    expect(historyBeforeRetry[1].status).toBe('COMPLETED');

    // Manual retry succeeds
    mockAiQualityFindings([]);
    const retryRes = await rerunQualityReviewAction(versionId, 'MANUAL');
    expect(retryRes.success).toBe(true);
    expect(retryRes.summary?.lastReviewStatus).toBe('COMPLETED');
    expect(retryRes.summary?.isStale).toBe(false);
    expect(retryRes.summary?.lastFailedReviewAt).toBeNull();
  });

  it('I1. rejects duplicate concurrent quality review requests for the same curriculum', async () => {
    const subjectId = `qa-lock-${Date.now()}`;
    const { versionId } = seedMarathaCurriculum(subjectId, []);

    let resolveAi!: (val: any) => void;
    let markStarted!: () => void;
    const started = new Promise<void>((r) => { markStarted = r; });

    vi.spyOn(aiClient, 'executePrompt').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAi = resolve;
          markStarted();
        })
    );

    const firstPromise = rerunQualityReviewAction(versionId, 'MANUAL');
    await started;

    // Immediately trigger second request while first is still running
    const secondRes = await rerunQualityReviewAction(versionId, 'MANUAL');
    expect(secondRes.success).toBe(false);
    expect(secondRes.code).toBe('REVIEW_ALREADY_IN_PROGRESS');

    resolveAi({
      data: { overallAssessment: 'OK', findings: [] },
      rawText: '{}',
      model: 'gemini-3.1-flash-lite',
      promptId: 'CURRICULUM_QUALITY_CHECK_V1',
      promptVersion: '2.0.0',
      durationMs: 100,
      attempts: 1,
    });

    const firstRes = await firstPromise;
    expect(firstRes.success).toBe(true);
  });

  it('I2. detects concurrent curriculum edits during a running review and refuses to mark newer version validated', async () => {
    const subjectId = `qa-race-${Date.now()}`;
    const { versionId, tree, initialTimestamp } = seedMarathaCurriculum(subjectId, [
      { severity: 'WARNING', category: 'PEDAGOGY', sessionNumber: 2, message: 'Original finding.' },
    ]);

    let resolveAi!: (val: any) => void;
    let markStarted!: () => void;
    const started = new Promise<void>((r) => { markStarted = r; });

    vi.spyOn(aiClient, 'executePrompt').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAi = resolve;
          markStarted();
        })
    );

    const reviewPromise = rerunQualityReviewAction(versionId, 'MANUAL');
    await started;

    // Simulate faculty editing curriculum while the review is still in flight
    const edited = JSON.parse(JSON.stringify(tree)) as StructuredCurriculumTree;
    edited.modules[0].sessions[1].title = 'Concurrent Edit During Running Review';
    const editRes = await updateCurriculumDraftAction(versionId, edited, { autoRevalidate: false });
    expect(editRes.success).toBe(true);
    expect(editRes.summary.isStale).toBe(true);

    // Now the earlier review finishes
    resolveAi({
      data: { overallAssessment: 'Stale eval.', findings: [] },
      rawText: '{}',
      model: 'gemini-3.1-flash-lite',
      promptId: 'CURRICULUM_QUALITY_CHECK_V1',
      promptVersion: '2.0.0',
      durationMs: 100,
      attempts: 1,
    });

    const reviewRes = await reviewPromise;
    expect(reviewRes.success).toBe(false);
    expect(reviewRes.code).toBe('CONCURRENT_CURRICULUM_EDIT');
    expect(reviewRes.stale).toBe(true);

    // Newer version must STILL be marked stale/PENDING_REVALIDATION, NOT overwritten!
    const latest = getDevCurriculum(subjectId, 'THEORY');
    expect(latest.currentVersion.validationFindings.isStale).toBe(true);
    expect(latest.currentVersion.validationFindings.lastReviewStatus).toBe('PENDING_REVALIDATION');
    expect(latest.currentVersion.validationFindings.lastReviewedAt).toBe(initialTimestamp);
  });

  it('enforces role authorization and tenant isolation for review actions and history', async () => {
    const subjectId = `qa-auth-${Date.now()}`;
    const { curriculumId, versionId } = seedMarathaCurriculum(subjectId, []);

    vi.spyOn(sessionModule, 'assertAuthenticatedUser').mockResolvedValue({
      id: 'student-1',
      instituteId: DEMO_IDS.INSTITUTE,
      email: 'student@demo.local',
      role: 'PARTICIPANT',
    });

    await expect(rerunQualityReviewAction(versionId, 'MANUAL')).rejects.toThrow();
    await expect(getQualityReviewHistoryAction(curriculumId)).rejects.toThrow();

    vi.spyOn(sessionModule, 'assertAuthenticatedUser').mockResolvedValue({
      id: 'other-fac',
      instituteId: 'other-institute-id',
      email: 'other@demo.local',
      role: 'FACULTY',
    });

    await expect(rerunQualityReviewAction(versionId, 'MANUAL')).rejects.toThrow();
    const crossTenantHist = await getQualityReviewHistoryAction(curriculumId);
    expect(crossTenantHist.success).toBe(false);
  });
});
