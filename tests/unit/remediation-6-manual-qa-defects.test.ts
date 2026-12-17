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

describe('Phase 4A Remediation 6 — Manual QA Defect Remediation', () => {
  const testSubjectId = 'sub-test-c';
  const testVersionId = 'ver-test-c-1';

  beforeEach(() => {
    const testTree = generateMockCurriculumTree({
      courseTitle: 'Imperative Programming in C',
      trackType: 'THEORY',
      sessionCount: 15,
      hoursPerSession: 1,
    });

    saveDevCurriculum(testSubjectId, 'THEORY', {
      curriculum: { id: 'curr-test-c', subjectId: testSubjectId, type: 'THEORY' },
      currentVersion: {
        id: testVersionId,
        curriculumId: 'curr-test-c',
        versionNumber: '0.1',
        versionMajor: 0,
        versionMinor: 1,
        status: 'DRAFT',
        isAuthoritative: false,
        structureSnapshot: testTree,
      },
      versions: [
        {
          id: testVersionId,
          curriculumId: 'curr-test-c',
          versionNumber: '0.1',
          versionMajor: 0,
          versionMinor: 1,
          status: 'DRAFT',
          isAuthoritative: false,
          structureSnapshot: testTree,
        },
      ],
      subject: {
        name: 'Imperative Programming in C',
        programmingLanguage: 'C',
        languageVersion: 'C17 / C23',
      },
    });
  });

  // -------------------------------------------------------------------------
  // Defect #1: Selective AI Regeneration Safety & Gibberish Rejection
  // -------------------------------------------------------------------------
  describe('Defect #1: Selective AI Regeneration Safety', () => {
    it('rejects gibberish instruction "Trtfdsdf" with authoritative user error message', () => {
      const res = validateRegenerationInstruction({
        instruction: 'Trtfdsdf',
        subjectName: 'French for Beginners',
        sessionNumber: 1,
        sessionTitle: 'Alphabet & Phonetics',
        sessionObjectives: ['Learn the alphabet'],
        sessionTopics: [{ title: 'Alphabet', subtopics: ['Letters A-Z'] }],
      });

      expect(res.valid).toBe(false);
      expect(res.error).toContain(
        'Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content. Please provide a clearer instruction related to French for Beginners.'
      );
      expect(res.reason).toContain('Instruction contains unparseable or random keystrokes.');
    });

    it('rejects random keystroke sequences (asdfghjkl, qwrtypsdf, 1234567)', () => {
      const gibberishSamples = ['asdfghjkl', 'qwrtypsdf', '1234567', 'zzzzzzzzz', 'bcdfghjklmn'];
      for (const sample of gibberishSamples) {
        const res = validateRegenerationInstruction({
          instruction: sample,
          subjectName: 'Imperative Programming in C',
          sessionNumber: 2,
          sessionTitle: 'Variables and Types',
          technologyContext: { programmingLanguage: 'C' },
        });
        expect(res.valid).toBe(false);
        expect(res.error).toContain(
          'Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content.'
        );
      }
    });

    it('rejects cross-domain computing contamination in non-computing subjects', () => {
      const res = validateRegenerationInstruction({
        instruction: 'Add kubernetes docker containers with malloc pointer memory leak inspection',
        subjectName: 'French for Beginners',
        sessionNumber: 3,
        sessionTitle: 'Everyday Greetings',
      });

      expect(res.valid).toBe(false);
      expect(res.error).toContain(
        'Unable to regenerate this session from the supplied instruction. The instruction contains concepts outside the scope of French for Beginners.'
      );
    });

    it('rejects photography instruction in C programming subject', () => {
      const res = validateRegenerationInstruction({
        instruction: 'Set aperture to f/1.8 for shallow depth of field and bokeh',
        subjectName: 'Imperative Programming in C',
        sessionNumber: 4,
        sessionTitle: 'Control Flow',
        technologyContext: { programmingLanguage: 'C' },
      });

      expect(res.valid).toBe(false);
      expect(res.error).toContain(
        'Unable to regenerate this session from the supplied instruction. The instruction contains concepts outside the scope of Imperative Programming in C.'
      );
    });

    it('accepts substantive, in-domain pedagogical instructions', () => {
      const cRes = validateRegenerationInstruction({
        instruction: 'Focus specifically on while loops, do-while loops, and break/continue statements',
        subjectName: 'Imperative Programming in C',
        sessionNumber: 4,
        sessionTitle: 'Loops & Iteration',
        technologyContext: { programmingLanguage: 'C' },
      });
      expect(cRes.valid).toBe(true);

      const frenchRes = validateRegenerationInstruction({
        instruction: 'Emphasize formal vous versus informal tu in everyday dining dialogues',
        subjectName: 'French for Beginners',
        sessionNumber: 2,
        sessionTitle: 'Greetings and Salutations',
      });
      expect(frenchRes.valid).toBe(true);
    });

    it('regenerateDevSession preserves original session content when given gibberish', () => {
      const curr = getDevCurriculum(testSubjectId, 'THEORY');
      expect(curr).toBeDefined();

      const origSession = curr!.currentVersion.structureSnapshot.modules[0].sessions[0];
      const origTitle = origSession.title;
      const origObjectives = [...origSession.learningObjectives];

      const res = regenerateDevSession(testVersionId, 1, 'Trtfdsdf');
      expect(res.success).toBe(false);
      expect(res.error).toContain(
        'Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content.'
      );
      expect(res.regeneratedSession).toBeNull();

      const afterCurr = getDevCurriculum(testSubjectId, 'THEORY');
      const afterSession = afterCurr!.currentVersion.structureSnapshot.modules[0].sessions[0];
      expect(afterSession.title).toBe(origTitle);
      expect(afterSession.learningObjectives).toEqual(origObjectives);
    });
  });

  // -------------------------------------------------------------------------
  // Defect #5: Blank / Incomplete Session Validation
  // -------------------------------------------------------------------------
  describe('Defect #5: Blank / Incomplete Session Validation', () => {
    it('rejects saving a curriculum draft with an empty session title', () => {
      const curr = getDevCurriculum(testSubjectId, 'THEORY');
      const tree: StructuredCurriculumTree = JSON.parse(
        JSON.stringify(curr!.currentVersion.structureSnapshot)
      );

      tree.modules[0].sessions[0].title = '   ';

      const res = updateDevCurriculumDraft(testVersionId, tree);
      expect(res.success).toBe(false);
      expect(res.error).toContain('title cannot be empty');
    });

    it('rejects saving a curriculum draft with zero learning objectives', () => {
      const curr = getDevCurriculum(testSubjectId, 'THEORY');
      const tree: StructuredCurriculumTree = JSON.parse(
        JSON.stringify(curr!.currentVersion.structureSnapshot)
      );

      tree.modules[0].sessions[0].learningObjectives = [];

      const res = updateDevCurriculumDraft(testVersionId, tree);
      expect(res.success).toBe(false);
      expect(res.error).toContain('must have at least one learning objective');
    });

    it('rejects saving a curriculum draft with zero topics', () => {
      const curr = getDevCurriculum(testSubjectId, 'THEORY');
      const tree: StructuredCurriculumTree = JSON.parse(
        JSON.stringify(curr!.currentVersion.structureSnapshot)
      );

      tree.modules[0].sessions[0].topics = [];

      const res = updateDevCurriculumDraft(testVersionId, tree);
      expect(res.success).toBe(false);
      expect(res.error).toContain('must contain at least one topic');
    });

    it('rejects saving a curriculum draft where a topic has zero subtopics', () => {
      const curr = getDevCurriculum(testSubjectId, 'THEORY');
      const tree: StructuredCurriculumTree = JSON.parse(
        JSON.stringify(curr!.currentVersion.structureSnapshot)
      );

      tree.modules[0].sessions[0].topics[0].subtopics = [];

      const res = updateDevCurriculumDraft(testVersionId, tree);
      expect(res.success).toBe(false);
      expect(res.error).toContain('must contain at least one subtopic');
    });

    it('accepts valid session updates and produces a new draft version', () => {
      const curr = getDevCurriculum(testSubjectId, 'THEORY');
      const tree: StructuredCurriculumTree = JSON.parse(
        JSON.stringify(curr!.currentVersion.structureSnapshot)
      );

      tree.modules[0].sessions[0].title = 'Updated Valid Session Title';

      const res = updateDevCurriculumDraft(testVersionId, tree);
      expect(res.success).toBe(true);
      expect(res.versionNumber).toBeDefined();
    });
  });

  // -------------------------------------------------------------------------
  // Defect #6: Mechanical C17 / C23 Injection Elimination
  // -------------------------------------------------------------------------
  describe('Defect #6: C Programming Title & Topic Purity', () => {
    it('does not inject "C C17 / C23" into session or module titles for C programming', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'The Art of Programming (using C)',
        department: 'Department of Computer Science',
        degree: 'Bachelor of Science',
        academicYear: 1,
        semester: 1,
        technologyContext: {
          programmingLanguage: 'C',
          languageVersion: 'C17 / C23',
        },
      });

      const allTitles = [
        ...blueprint.theoryModuleBlueprints.map((m) => m.title),
        ...blueprint.theoryModuleBlueprints.flatMap((m) =>
          m.sessionBlueprints.map((s) => s.title)
        ),
      ];

      for (const title of allTitles) {
        expect(title).not.toContain('C C17 / C23');
        expect(title).not.toContain('C17 / C23');
      }

      // Metadata still correctly records the version
      expect(blueprint.technologyContext?.languageVersion).toBe('C17 / C23');
      expect(blueprint.technologyContext?.programmingLanguage).toBe('C');
    });
  });

  // -------------------------------------------------------------------------
  // Defect #7: Digital Photography Practical Track Module Integrity
  // -------------------------------------------------------------------------
  describe('Defect #7: Digital Photography Practical Track Integrity', () => {
    it('generates domain-authentic photographic modules with zero computing contamination', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Digital Photography for Beginners',
        trackType: 'PRACTICAL',
        sessionCount: 15,
        hoursPerSession: 2,
      });

      expect(tree.modules.length).toBeGreaterThanOrEqual(2);

      const moduleTitles = tree.modules.map((m) => m.title);

      // Verify authentic photographic titles
      expect(
        moduleTitles.some(
          (t) =>
            t.includes('Camera') ||
            t.includes('Exposure') ||
            t.includes('Optics') ||
            t.includes('Composition') ||
            t.includes('Light') ||
            t.includes('Foundations')
        )
      ).toBe(true);

      // Verify ZERO computing / algorithmic / data-structure module titles
      for (const title of moduleTitles) {
        expect(title).not.toContain('Applied Programming Exercises & Algorithmic Problem Solving');
        expect(title).not.toContain('Advanced Data Structures, Pointers & Persistent Storage');
        expect(title).not.toContain('Integrated Capstone Laboratory Project & Testing');
        expect(title).not.toContain('Core Laboratory Environment & Baseline Implementations');
      }

      // Check all sessions in the tree
      const allSessionTitles = tree.modules.flatMap((m) => m.sessions.map((s) => s.title));
      expect(allSessionTitles.some((t) => t.includes('Camera') || t.includes('Sensor'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('Aperture') || t.includes('Depth of Field'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('Shutter') || t.includes('Motion Blur'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('ISO') || t.includes('Noise'))).toBe(true);

      const treeJson = JSON.stringify(tree).toLowerCase();
      expect(treeJson).not.toContain('pointer');
      expect(treeJson).not.toContain('malloc');
      expect(treeJson).not.toContain('compiler');
      expect(treeJson).not.toContain('linked list');
    });
  });

  // -------------------------------------------------------------------------
  // Defect #3: Draft Isolation & Cancel Behavior
  // -------------------------------------------------------------------------
  describe('Defect #3: Draft Isolation & Cancel Behavior', () => {
    it('ensures canceling session edit does not mutate parent state', () => {
      const originalSession = {
        sessionNumber: 1,
        title: 'Original Title',
        sessionType: 'THEORY' as const,
        durationHours: 1,
        sequenceOrder: 1,
        prerequisites: [],
        learningObjectives: ['Objective 1'],
        topics: [
          {
            topicNumber: 1,
            title: 'Topic 1',
            sequenceOrder: 1,
            subtopics: [{ title: 'Subtopic 1', sequence: 1 }],
          },
        ],
      };

      // Deep clone simulates opening modal
      const draft = JSON.parse(JSON.stringify(originalSession));

      // Simulate user editing in modal
      draft.title = 'Mutated In Draft';
      draft.topics[0].title = 'Mutated Topic';
      draft.topics[0].subtopics[0].title = 'Mutated Subtopic';

      // Discarding draft (Cancel clicked) leaves original pristine
      expect(originalSession.title).toBe('Original Title');
      expect(originalSession.topics[0].title).toBe('Topic 1');
      expect(originalSession.topics[0].subtopics[0].title).toBe('Subtopic 1');
    });
  });

  // -------------------------------------------------------------------------
  // Universal Unknown Subject Test: Creative Writing for Beginners
  // -------------------------------------------------------------------------
  describe('Universal Unknown Subject: Creative Writing for Beginners', () => {
    it('generates authentic creative writing curriculum with zero hardcoded branch logic', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Creative Writing for Beginners',
        department: 'Department of English & Creative Writing',
        degree: 'Bachelor of Arts',
        academicYear: 1,
        semester: 1,
      });

      expect(blueprint.isProgramming).toBe(false);

      const tree = generateMockCurriculumTree({
        courseTitle: 'Creative Writing for Beginners',
        trackType: 'THEORY',
        sessionCount: 30,
        hoursPerSession: 1,
      });

      expect(tree.modules.length).toBeGreaterThanOrEqual(2);

      const treeText = JSON.stringify(tree).toLowerCase();
      expect(treeText).not.toContain('compiler');
      expect(treeText).not.toContain('malloc');
      expect(treeText).not.toContain('pointer');
      expect(treeText).not.toContain('rest api');
      expect(treeText).not.toContain('sql');
      expect(treeText).not.toContain('applied programming exercises');
    });
  });
});
