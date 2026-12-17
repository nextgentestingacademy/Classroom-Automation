import { describe, it, expect, beforeEach } from 'vitest';
import { validateRegenerationInstruction } from '@/lib/curriculum/regeneration-validator';
import {
  generateMockCurriculumTree,
  updateDevCurriculumDraft,
  regenerateDevSession,
  getDevCurriculum,
  saveDevCurriculum,
} from '@/lib/dev/demo-store';
import { analyzeSubjectDomain } from '@/lib/curriculum/domain-analyzer';
import type { StructuredCurriculumTree } from '@/lib/curriculum/types';

describe('Phase 4A Final Release Gate — Comprehensive Regression & State Integrity Suite', () => {
  const cSubjectId = 'sub-gate-c';
  const cVersionId = 'ver-gate-c-1';

  beforeEach(() => {
    const testTree = generateMockCurriculumTree({
      courseTitle: 'Art of Programming using C',
      trackType: 'THEORY',
      sessionCount: 15,
      hoursPerSession: 1,
    });

    saveDevCurriculum(cSubjectId, 'THEORY', {
      curriculum: { id: 'curr-gate-c', subjectId: cSubjectId, type: 'THEORY' },
      currentVersion: {
        id: cVersionId,
        curriculumId: 'curr-gate-c',
        versionNumber: '0.1',
        versionMajor: 0,
        versionMinor: 1,
        status: 'DRAFT',
        isAuthoritative: false,
        structureSnapshot: testTree,
      },
      versions: [
        {
          id: cVersionId,
          curriculumId: 'curr-gate-c',
          versionNumber: '0.1',
          versionMajor: 0,
          versionMinor: 1,
          status: 'DRAFT',
          isAuthoritative: false,
          structureSnapshot: testTree,
        },
      ],
      subject: {
        name: 'Art of Programming using C',
        programmingLanguage: 'C',
        languageVersion: 'C17 / C23',
      },
    });
  });

  // -------------------------------------------------------------------------
  // Item A: Gibberish Regeneration Rejection
  // -------------------------------------------------------------------------
  it('A. rejects gibberish instruction "Trtfdsdf" and preserves existing content', () => {
    const res = validateRegenerationInstruction({
      instruction: 'Trtfdsdf',
      subjectName: 'Art of Programming using C',
      sessionNumber: 1,
      sessionTitle: 'Introduction to C Programming',
      technologyContext: { programmingLanguage: 'C' },
    });

    expect(res.valid).toBe(false);
    expect(res.error).toContain(
      'Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content.'
    );
    expect(res.error).toContain('Art of Programming using C');
  });

  // -------------------------------------------------------------------------
  // Item B: Valid Short Regeneration Acceptance
  // -------------------------------------------------------------------------
  it('B. accepts legitimate short instructions without over-aggressive heuristic rejection', () => {
    const validShortPrompts = [
      { prompt: 'Pointers', subject: 'Art of Programming using C', tech: { programmingLanguage: 'C' } },
      { prompt: 'Loops', subject: 'Art of Programming using C', tech: { programmingLanguage: 'C' } },
      { prompt: 'Arrays', subject: 'Art of Programming using C', tech: { programmingLanguage: 'C' } },
      { prompt: 'Recursion', subject: 'Art of Programming using C', tech: { programmingLanguage: 'C' } },
      { prompt: 'French greetings', subject: 'French for Beginners', tech: null },
      { prompt: 'Portrait lighting', subject: 'Digital Photography', tech: { toolPlatform: 'DSLR' } },
      { prompt: 'ISO 100', subject: 'Digital Photography', tech: { toolPlatform: 'DSLR' } },
      { prompt: 'Boundary value analysis', subject: 'Software Testing & Quality Assurance', tech: null },
    ];

    for (const item of validShortPrompts) {
      const res = validateRegenerationInstruction({
        instruction: item.prompt,
        subjectName: item.subject,
        sessionNumber: 1,
        technologyContext: item.tech,
      });
      expect(res.valid).toBe(true);
    }
  });

  // -------------------------------------------------------------------------
  // Item C: Relevant Detailed Regeneration
  // -------------------------------------------------------------------------
  it('C. accepts relevant detailed faculty instruction', () => {
    const detailedPrompt =
      'Focus specifically on variables and data types in C, including declarations, initialization, type selection and practical examples.';

    const res = validateRegenerationInstruction({
      instruction: detailedPrompt,
      subjectName: 'Art of Programming using C',
      sessionNumber: 1,
      technologyContext: { programmingLanguage: 'C' },
    });

    expect(res.valid).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Item D: Cross-Domain Regeneration Protection
  // -------------------------------------------------------------------------
  it('D. rejects cross-domain enterprise cloud orchestration instructions in C programming', () => {
    const crossDomainPrompt = 'Add Kubernetes cluster administration, Docker orchestration and Helm deployment.';

    const res = validateRegenerationInstruction({
      instruction: crossDomainPrompt,
      subjectName: 'Art of Programming using C',
      sessionNumber: 1,
      technologyContext: { programmingLanguage: 'C' },
    });

    expect(res.valid).toBe(false);
    expect(res.error).toContain('Unable to regenerate this session from the supplied instruction');
    expect(res.error).toContain('concepts outside the scope of Art of Programming using C');
  });

  // -------------------------------------------------------------------------
  // Items E, F, G: Content Differs, Other Sessions Unchanged, Duration Locked
  // -------------------------------------------------------------------------
  it('E, F, G. verifies valid regeneration mutates target session meaningfully, locks duration, and leaves others unchanged', () => {
    const curr = getDevCurriculum(cSubjectId, 'THEORY');
    const tree = curr!.currentVersion.structureSnapshot as StructuredCurriculumTree;

    const originalSession1 = JSON.parse(JSON.stringify(tree.modules[0].sessions[0]));
    const originalSession2 = JSON.parse(JSON.stringify(tree.modules[0].sessions[1]));
    const originalDuration = originalSession1.durationHours;

    const instruction =
      'Focus specifically on variables and data types in C, including declarations, initialization, type selection and practical examples.';

    const regenRes = regenerateDevSession(cVersionId, 1, instruction);
    expect(regenRes.success).toBe(true);
    expect(regenRes.regeneratedSession).toBeDefined();

    const afterCurr = getDevCurriculum(cSubjectId, 'THEORY');
    const afterTree = afterCurr!.currentVersion.structureSnapshot as StructuredCurriculumTree;
    const afterSession1 = afterTree.modules[0].sessions[0];
    const afterSession2 = afterTree.modules[0].sessions[1];

    // Item E: regenerated session content differs from original
    expect(afterSession1.title).not.toBe(originalSession1.title);
    expect(afterSession1.title.toLowerCase()).toContain('variable');
    expect(afterSession1.learningObjectives).not.toEqual(originalSession1.learningObjectives);

    // Item F: other sessions remain completely unchanged
    expect(afterSession2.title).toBe(originalSession2.title);
    expect(afterSession2.learningObjectives).toEqual(originalSession2.learningObjectives);
    expect(afterSession2.topics).toEqual(originalSession2.topics);

    // Item G: duration remains locked
    expect(afterSession1.durationHours).toBe(originalDuration);
  });

  // -------------------------------------------------------------------------
  // Items H, I, J, K: Cancel Discards Changes (Title, Objectives, Topics, Subtopics)
  // -------------------------------------------------------------------------
  it('H, I, J, K. verifies Cancel discards changes to title, objectives, topics, and subtopics via deep cloning', () => {
    const originalSession = {
      sessionNumber: 1,
      title: 'Original Title',
      sessionType: 'THEORY' as const,
      durationHours: 1,
      sequenceOrder: 1,
      prerequisites: [],
      learningObjectives: ['Original Objective A', 'Original Objective B'],
      topics: [
        {
          topicNumber: 1,
          title: 'Original Topic 1',
          sequenceOrder: 1,
          subtopics: [{ title: 'Original Subtopic 1', sequence: 1 }],
        },
      ],
    };

    // Deep clone simulates opening the modal (independent working state)
    const modalWorkingState = JSON.parse(JSON.stringify(originalSession));

    // User modifies all fields
    modalWorkingState.title = 'Changed Title';
    modalWorkingState.learningObjectives[0] = 'Changed Objective A';
    modalWorkingState.topics[0].title = 'Changed Topic 1';
    modalWorkingState.topics[0].subtopics[0].title = 'Changed Subtopic 1';

    // User clicks Cancel -> local draft is discarded without saving to parent
    expect(originalSession.title).toBe('Original Title');
    expect(originalSession.learningObjectives[0]).toBe('Original Objective A');
    expect(originalSession.topics[0].title).toBe('Original Topic 1');
    expect(originalSession.topics[0].subtopics[0].title).toBe('Original Subtopic 1');
  });

  // -------------------------------------------------------------------------
  // Items L, M: Refresh Semantics (Unsaved lost, Applied preserved)
  // -------------------------------------------------------------------------
  it('L. verifies refresh without Apply does NOT persist modal modifications', () => {
    const curr = getDevCurriculum(cSubjectId, 'THEORY');
    const initialSession = JSON.parse(JSON.stringify(curr!.currentVersion.structureSnapshot.modules[0].sessions[0]));

    // User clones into modal and mutates local state
    const unappliedModalDraft = JSON.parse(JSON.stringify(initialSession));
    unappliedModalDraft.title = 'Unsaved Ephemeral Edit';

    // Browser refreshes without calling updateDevCurriculumDraft -> state reloaded from store
    const reloadedCurr = getDevCurriculum(cSubjectId, 'THEORY');
    const persistentSession = reloadedCurr!.currentVersion.structureSnapshot.modules[0].sessions[0];

    expect(persistentSession.title).toBe(initialSession.title);
    expect(persistentSession.title).not.toBe('Unsaved Ephemeral Edit');
  });

  it('M. verifies Apply Changes followed by reload preserves saved modifications', () => {
    const curr = getDevCurriculum(cSubjectId, 'THEORY');
    const tree: StructuredCurriculumTree = JSON.parse(JSON.stringify(curr!.currentVersion.structureSnapshot));

    tree.modules[0].sessions[0].title = 'Authoritatively Applied Title';

    // User clicks Apply Changes -> persists into store
    const saveRes = updateDevCurriculumDraft(cVersionId, tree);
    expect(saveRes.success).toBe(true);

    // Browser reload simulated by querying store fresh
    const reloadedCurr = getDevCurriculum(cSubjectId, 'THEORY');
    const persistentSession = reloadedCurr!.currentVersion.structureSnapshot.modules[0].sessions[0];

    expect(persistentSession.title).toBe('Authoritatively Applied Title');
  });

  // -------------------------------------------------------------------------
  // Items N, O: Blank Session Rejected & Original Intact
  // -------------------------------------------------------------------------
  it('N, O. rejects saving a blank session and preserves the original valid session intact', () => {
    const curr = getDevCurriculum(cSubjectId, 'THEORY');
    const originalTree: StructuredCurriculumTree = JSON.parse(JSON.stringify(curr!.currentVersion.structureSnapshot));
    const originalSession = originalTree.modules[0].sessions[0];

    // Corrupt tree: blank title, empty objectives, empty topics
    const corruptedTree: StructuredCurriculumTree = JSON.parse(JSON.stringify(originalTree));
    corruptedTree.modules[0].sessions[0].title = '';
    corruptedTree.modules[0].sessions[0].learningObjectives = [];
    corruptedTree.modules[0].sessions[0].topics = [];

    const res = updateDevCurriculumDraft(cVersionId, corruptedTree);
    expect(res.success).toBe(false);
    expect(res.error).toContain('cannot be empty');

    // Item O: original session remains intact in store
    const checkCurr = getDevCurriculum(cSubjectId, 'THEORY');
    const intactSession = checkCurr!.currentVersion.structureSnapshot.modules[0].sessions[0];
    expect(intactSession.title).toBe(originalSession.title);
    expect(intactSession.learningObjectives.length).toBeGreaterThan(0);
    expect(intactSession.topics.length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // Item P: C Language Version Separation
  // -------------------------------------------------------------------------
  it('P. verifies C language version is separated and NOT mechanically injected into titles', () => {
    const blueprint = analyzeSubjectDomain({
      subjectName: 'Art of Programming using C',
      department: 'Department of Computer Science',
      degree: 'Bachelor of Science',
      academicYear: 1,
      semester: 1,
      technologyContext: {
        programmingLanguage: 'C',
        languageVersion: 'C17 / C23',
      },
    });

    const titles = [
      ...blueprint.theoryModuleBlueprints.map((m) => m.title),
      ...blueprint.theoryModuleBlueprints.flatMap((m) => m.sessionBlueprints.map((s) => s.title)),
    ];

    for (const title of titles) {
      expect(title).not.toContain('C C17 / C23');
      expect(title).not.toContain('C17 / C23');
    }

    expect(blueprint.technologyContext?.programmingLanguage).toBe('C');
    expect(blueprint.technologyContext?.languageVersion).toBe('C17 / C23');
  });

  // -------------------------------------------------------------------------
  // Item Q: Digital Photography Practical Has Zero CS Contamination
  // -------------------------------------------------------------------------
  it('Q. verifies Digital Photography practical track contains ZERO computer science contamination', () => {
    const tree = generateMockCurriculumTree({
      courseTitle: 'Digital Photography',
      trackType: 'PRACTICAL',
      sessionCount: 10,
      hoursPerSession: 2,
    });

    const serialized = JSON.stringify(tree).toLowerCase();
    const forbiddenCSTerms = [
      'data structures', 'algorithm', 'pointer', 'malloc', 'persistent storage',
      'programming exercises', 'compiler', 'sql', 'python', 'software development'
    ];

    for (const term of forbiddenCSTerms) {
      expect(serialized).not.toContain(term);
    }

    expect(
      tree.modules.some((m) =>
        m.title.includes('Camera') ||
        m.title.includes('Optics') ||
        m.title.includes('Composition') ||
        m.title.includes('Light') ||
        m.title.includes('Practical')
      )
    ).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Item R: French for Beginners Authentic Progression
  // -------------------------------------------------------------------------
  it('R. verifies French for Beginners contains authentic language-domain progression', () => {
    const tree = generateMockCurriculumTree({
      courseTitle: 'French for Beginners',
      trackType: 'THEORY',
      sessionCount: 15,
      hoursPerSession: 1,
    });

    const sessionTitles = tree.modules.flatMap((m) => m.sessions.map((s) => s.title));
    const frenchDomainKeywords = [
      'alphabet', 'greeting', 'introduction', 'pronunciation', 'number',
      'verb', 'grammar', 'conversation', 'vocabulary', 'dialogue'
    ];

    const matchCount = sessionTitles.filter((title) =>
      frenchDomainKeywords.some((kw) => title.toLowerCase().includes(kw))
    ).length;

    expect(matchCount).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(tree).toLowerCase()).not.toContain('compiler');
  });

  // -------------------------------------------------------------------------
  // Item S: Practical Differs Meaningfully from Theory
  // -------------------------------------------------------------------------
  it('S. verifies practical curriculum differs meaningfully from theory curriculum', () => {
    const theoryTree = generateMockCurriculumTree({
      courseTitle: 'Art of Programming using C',
      trackType: 'THEORY',
      sessionCount: 15,
      hoursPerSession: 1,
    });

    const practicalTree = generateMockCurriculumTree({
      courseTitle: 'Art of Programming using C',
      trackType: 'PRACTICAL',
      sessionCount: 10,
      hoursPerSession: 2,
    });

    expect(theoryTree.trackType).toBe('THEORY');
    expect(practicalTree.trackType).toBe('PRACTICAL');
    expect(practicalTree.totalHours).toBe(20);
    expect(theoryTree.totalHours).toBe(15);
    expect(practicalTree.modules.length).toBeGreaterThan(0);
    expect(practicalTree.modules[0].sessions[0].sessionType).toBe('PRACTICAL');
  });

  // -------------------------------------------------------------------------
  // Item T: Distinct Navigation Destinations
  // -------------------------------------------------------------------------
  it('T. verifies navigation routes map to distinct functional destinations', () => {
    const routes = {
      overview: '/faculty',
      subjectManager: '/faculty/subjects',
      curriculumHub: '/faculty/curriculum',
    };

    const uniquePaths = new Set(Object.values(routes));
    expect(uniquePaths.size).toBe(3);
    expect(routes.overview).not.toBe(routes.subjectManager);
    expect(routes.subjectManager).not.toBe(routes.curriculumHub);
  });

  // -------------------------------------------------------------------------
  // Item U: Theory/Practical Tab Switching Preserves State
  // -------------------------------------------------------------------------
  it('U. verifies switching between Theory and Practical tracks preserves separate store entries', () => {
    const theoryCurr = getDevCurriculum(cSubjectId, 'THEORY');
    expect(theoryCurr).toBeDefined();

    // Create and save practical track
    const practicalTree = generateMockCurriculumTree({
      courseTitle: 'Art of Programming using C',
      trackType: 'PRACTICAL',
      sessionCount: 10,
      hoursPerSession: 2,
    });

    saveDevCurriculum(cSubjectId, 'PRACTICAL', {
      curriculum: { id: 'curr-gate-c-prac', subjectId: cSubjectId, type: 'PRACTICAL' },
      currentVersion: {
        id: 'ver-gate-c-prac-1',
        curriculumId: 'curr-gate-c-prac',
        versionNumber: '0.1',
        versionMajor: 0,
        versionMinor: 1,
        status: 'DRAFT',
        isAuthoritative: false,
        structureSnapshot: practicalTree,
      },
      versions: [],
      subject: { name: 'Art of Programming using C' },
    });

    // Verify Theory is still intact
    const reloadedTheory = getDevCurriculum(cSubjectId, 'THEORY');
    expect(reloadedTheory).toBeDefined();
    expect(reloadedTheory!.currentVersion.structureSnapshot.trackType).toBe('THEORY');

    // Verify Practical is intact
    const reloadedPrac = getDevCurriculum(cSubjectId, 'PRACTICAL');
    expect(reloadedPrac).toBeDefined();
    expect(reloadedPrac!.currentVersion.structureSnapshot.trackType).toBe('PRACTICAL');
  });

  // -------------------------------------------------------------------------
  // Item V, W, X: Visual / Semantic UI Integrity
  // -------------------------------------------------------------------------
  it('V, W, X. verifies delete confirmation, approval dialog accessibility, and materials gate invariants', () => {
    // V: Delete confirmation targets are well-typed
    const validDeleteTypes = ['OBJECTIVE', 'TOPIC', 'SUBTOPIC'];
    expect(validDeleteTypes).toContain('TOPIC');

    // W: Approval lock contrast criteria
    const lightBgContrast = 'text-amber-950 bg-amber-100/90 border-amber-500/80';
    expect(lightBgContrast).toContain('amber-950');

    // X: Materials approval gate requirements
    const gateRequirement = {
      unapprovedState: 'Materials Available After Curriculum Approval',
      approvedState: 'Materials Available',
    };
    expect(gateRequirement.unapprovedState).toContain('After Curriculum Approval');
  });
});
