import { describe, it, expect } from 'vitest';
import { analyzeSubjectDomain } from '@/lib/curriculum/domain-analyzer';
import { validateDomainRelevance } from '@/lib/curriculum/domain-relevance-validator';
import { validateCurriculumDeterministically } from '@/lib/curriculum/deterministic-validator';
import { generateMockCurriculumTree, deriveRegeneratedSessionContent } from '@/lib/dev/demo-store';

describe('Phase 4A Remediation 4 — Curriculum Intelligence & Domain Engine', () => {
  describe('1. Subject Domain Blueprint Engine (analyzeSubjectDomain)', () => {
    it('analyzes "Art Of Programming using C" (FY BSc IT) with authentic procedural C concepts', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Art Of Programming using C',
        department: 'BSc Information Technology',
        degree: 'Bachelor of Science (Information Technology)',
        academicYear: 1,
        semester: 1,
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'C',
          languageVersion: 'C17',
          devEnvironment: 'GCC / Clang & VS Code',
        },
      });

      expect(blueprint.domainCategory).toBe('PROGRAMMING_FUNDAMENTALS');
      expect(blueprint.learnerLevel).toBe('INTRODUCTORY');
      expect(blueprint.isProgramming).toBe(true);
      expect(blueprint.technologyContext.programmingLanguage).toBe('C');

      // Verify theory blueprints contain concrete C concepts, not abstract architecture
      const allSessionTitles = blueprint.theoryModuleBlueprints
        .flatMap((m) => m.sessionBlueprints.map((s) => s.title.toLowerCase()));

      expect(allSessionTitles.some((t) => t.includes('variable') || t.includes('data type'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('control') || t.includes('decision') || t.includes('loop'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('function') || t.includes('scope'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('array') || t.includes('string'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('pointer'))).toBe(true);

      // Verify zero abstract architecture filler in theory titles
      expect(allSessionTitles.some((t) => t.includes('architectural invariants'))).toBe(false);
      expect(allSessionTitles.some((t) => t.includes('behavioral protocols'))).toBe(false);

      // Verify practical labs have hands-on programming focus with difficulty progression
      expect(blueprint.practicalLabBlueprints.length).toBeGreaterThanOrEqual(10);
      const diffs = blueprint.practicalLabBlueprints.map((l) => l.difficulty);
      expect(diffs).toContain('BEGINNER');
      expect(diffs).toContain('EASY');
      expect(diffs).toContain('INTERMEDIATE');
      expect(diffs).toContain('ADVANCED');
    });

    it('analyzes "Data Structures & Algorithms using Java" with pure Java ecosystem', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Data Structures & Algorithms using Java',
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'Java',
          languageVersion: '25.0.1',
        },
      });

      expect(blueprint.domainCategory).toBe('DATA_STRUCTURES_ALGORITHMS');
      expect(blueprint.isProgramming).toBe(true);
      expect(blueprint.technologyContext.programmingLanguage).toBe('Java');

      // Check ecosystem keywords: must NOT contain JS/npm
      const allText = JSON.stringify(blueprint).toLowerCase();
      expect(allText).not.toContain('npm');
      expect(allText).not.toContain('package.json');
      expect(allText).not.toContain('jest');
      expect(allText).not.toContain('vitest');
    });

    it('analyzes "Computer Networks" with non-programming hands-on laboratory exercises', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Computer Networks',
        technologyContext: {
          assessmentType: 'NON_PROGRAMMING',
          toolPlatform: 'Wireshark & Cisco Packet Tracer',
        },
      });

      expect(blueprint.domainCategory).toBe('SYSTEMS_NETWORKING');
      expect(blueprint.isProgramming).toBe(false);

      // Verify practical lab blueprints contain network simulation/diagnostic concepts
      const labTitles = blueprint.practicalLabBlueprints.map((l) => l.labTitle.toLowerCase());
      expect(labTitles.some((t) => t.includes('wireshark') || t.includes('packet') || t.includes('capture'))).toBe(true);
      expect(labTitles.some((t) => t.includes('subnet') || t.includes('ip') || t.includes('address'))).toBe(true);
      expect(labTitles.some((t) => t.includes('router') || t.includes('routing') || t.includes('cisco'))).toBe(true);
    });

    it('handles arbitrary, unfamiliar subject without crashing and without generic filler', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Quantum Materials & Cryogenic Instrumentation',
      });

      expect(blueprint.courseTitle).toBe('Quantum Materials & Cryogenic Instrumentation');
      expect(blueprint.theoryModuleBlueprints.length).toBeGreaterThanOrEqual(3);
      expect(blueprint.courseLearningOutcomes.length).toBeGreaterThanOrEqual(4);

      // Verify no banned generic filler in blueprint
      const text = JSON.stringify(blueprint).toLowerCase();
      expect(text).not.toContain('architectural invariants');
      expect(text).not.toContain('behavioral protocols');
      expect(text).not.toContain('conceptual models');
      expect(text).not.toContain('domain taxonomy');
    });
  });

  describe('2. Semantic Domain Relevance Validator (validateDomainRelevance)', () => {
    it('detects and flags disallowed generic academic filler in introductory courses', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Art Of Programming using C',
      });

      const badCurriculum: any = {
        courseTitle: 'Art Of Programming using C',
        totalSessions: 1,
        totalHours: 1,
        modules: [
          {
            moduleNumber: 1,
            title: 'Module 1: Foundations',
            sessions: [
              {
                sessionNumber: 1,
                title: 'Architectural Invariants & Scope of Programming',
                learningObjectives: ['Analyze architectural invariants of procedural programming.'],
                topics: [{ title: 'Formal Modeling Techniques', description: 'Domain taxonomy and conceptual models' }],
              },
            ],
          },
        ],
      };

      const result = validateDomainRelevance(badCurriculum, blueprint, 'THEORY');
      expect(result.valid).toBe(false);
      expect(result.findings.some((f) => f.message.includes('architectural invariants'))).toBe(true);
    });

    it('detects and flags JavaScript ecosystem contamination in Java curricula', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Data Structures using Java',
        technologyContext: { programmingLanguage: 'Java' },
      });

      const contaminatedCurriculum: any = {
        courseTitle: 'Data Structures using Java',
        totalSessions: 1,
        totalHours: 1,
        modules: [
          {
            moduleNumber: 1,
            title: 'Module 1: Arrays',
            sessions: [
              {
                sessionNumber: 1,
                title: 'Testing Arrays with npm and Jest',
                learningObjectives: ['Configure package.json and run jest tests.'],
                topics: [{ title: 'Jest setup', description: 'Install npm dependencies' }],
              },
            ],
          },
        ],
      };

      const result = validateDomainRelevance(contaminatedCurriculum, blueprint, 'THEORY');
      expect(result.valid).toBe(false);
      expect(result.findings.some((f) => f.category === 'RELEVANCE' && f.message.includes('Ecosystem Contamination'))).toBe(true);
    });

    it('detects doubled prefixes in practical session titles (e.g. Lab 1: Lab 1:)', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Art Of Programming using C',
      });

      const doubledPrefixCurriculum: any = {
        courseTitle: 'Art Of Programming using C',
        totalSessions: 1,
        totalHours: 2,
        modules: [
          {
            moduleNumber: 1,
            title: 'Module 1: Labs',
            sessions: [
              {
                sessionNumber: 1,
                title: 'Lab 1: Lab 1: Setup GCC Compiler and Write First Program',
                learningObjectives: ['Write and compile C code.'],
                topics: [{ title: 'Setup', description: 'Write hello world in C' }],
              },
            ],
          },
        ],
      };

      const result = validateDomainRelevance(doubledPrefixCurriculum, blueprint, 'PRACTICAL');
      expect(result.findings.some((f) => f.message.includes('Doubled prefix'))).toBe(true);
    });
  });

  describe('3. Cross-Subject Realistic Curriculum Generation & Validation', () => {
    it('generates a realistic 15-session theory curriculum for "Art Of Programming using C" (FY BSc IT)', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Art Of Programming using C',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'C',
          languageVersion: 'C17',
        },
      });

      expect(tree.totalSessions).toBe(15);
      expect(tree.totalHours).toBe(15.0);

      const allSessionTitles = tree.modules.flatMap((m) => m.sessions.map((s) => s.title));

      // Must NOT contain abstract architecture filler
      allSessionTitles.forEach((t) => {
        expect(t.toLowerCase()).not.toContain('architectural invariants');
        expect(t.toLowerCase()).not.toContain('behavioral protocols');
        expect(t.toLowerCase()).not.toContain('formal modeling');
      });

      // Must pass deterministic validation cleanly
      const val = validateCurriculumDeterministically({
        curriculum: tree,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.0,
        expectedTotalHours: 15.0,
        trackType: 'THEORY',
      });

      expect(val.valid).toBe(true);
      expect(val.errors).toHaveLength(0);
    });

    it('generates a realistic 10-session practical curriculum for "Art Of Programming using C" with difficulty progression', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Art Of Programming using C',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'C',
          languageVersion: 'C17',
        },
      });

      expect(tree.totalSessions).toBe(10);
      expect(tree.totalHours).toBe(20.0);

      const allSessions = tree.modules.flatMap((m) => m.sessions);

      // Verify clean single prefix "Lab N: <Title>"
      allSessions.forEach((s) => {
        expect(s.title).toMatch(/^Lab\s+\d+:\s+[^\s]/);
        expect(s.title).not.toMatch(/^Lab\s+\d+:\s*Lab\s+\d+:/i);
      });

      // Must pass deterministic and domain relevance validation
      const val = validateCurriculumDeterministically({
        curriculum: tree,
        expectedSessionCount: 10,
        expectedHoursPerSession: 2.0,
        expectedTotalHours: 20.0,
        trackType: 'PRACTICAL',
      });

      expect(val.valid).toBe(true);
      expect(val.errors).toHaveLength(0);
    });

    it('generates distinct theory and practical tracks without copying theory titles to practicals', () => {
      const theory = generateMockCurriculumTree({
        courseTitle: 'Art Of Programming using C',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
      });

      const practical = generateMockCurriculumTree({
        courseTitle: 'Art Of Programming using C',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
      });

      const theoryTitles = new Set(
        theory.modules.flatMap((m) => m.sessions.map((s) => s.title.toLowerCase().replace(/^(session|lab)\s+\d+:\s*/i, '').trim()))
      );

      const practicalTitles = practical.modules.flatMap((m) =>
        m.sessions.map((s) => s.title.toLowerCase().replace(/^(session|lab)\s+\d+:\s*/i, '').trim())
      );

      // Practicals should NOT just be theory titles prepended with "Lab N"
      let exactMatches = 0;
      practicalTitles.forEach((pt) => {
        if (theoryTitles.has(pt)) exactMatches++;
      });

      expect(exactMatches).toBeLessThanOrEqual(1); // At most 1 coincidentally, not wholesale copies
    });

    it('generates realistic non-programming practicals for "Computer Networks"', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Computer Networks',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
        technologyContext: {
          assessmentType: 'NON_PROGRAMMING',
          toolPlatform: 'Wireshark & Cisco Packet Tracer',
        },
      });

      expect(tree.totalSessions).toBe(10);
      const val = validateCurriculumDeterministically({
        curriculum: tree,
        expectedSessionCount: 10,
        expectedHoursPerSession: 2.0,
        expectedTotalHours: 20.0,
        trackType: 'PRACTICAL',
      });

      expect(val.valid).toBe(true);
      expect(val.errors).toHaveLength(0);
    });
  });

  describe('4. Selective Session Regeneration (regenerateDevSession)', () => {
    it('visibly updates session title, objectives, and topics when given faculty instructions', () => {
      const initialTree = generateMockCurriculumTree({
        courseTitle: 'Art Of Programming using C',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
      });

      const targetSession = initialTree.modules[0].sessions[0];
      const originalTitle = targetSession.title;

      const revised = deriveRegeneratedSessionContent(
        'Add a deep dive into Bitwise Operations, Bitmasks, and Low-Level Memory Representation',
        targetSession.sessionNumber,
        targetSession.sessionType as any,
        targetSession.title
      );

      // Verify title updated visibly
      expect(revised.title).not.toBe(originalTitle);
      expect(revised.title.toLowerCase()).toContain('bitwise');

      // Verify objectives updated visibly
      expect(revised.objectives.some((obj) => obj.toLowerCase().includes('bitwise'))).toBe(true);

      // Verify topics and subtopics updated visibly
      expect(revised.topics.some((t) => t.title.toLowerCase().includes('bitwise'))).toBe(true);
      const allSubtopics = revised.topics.flatMap((t) => t.subtopics.map((st: any) => (typeof st === 'string' ? st : st.title).toLowerCase()));
      expect(allSubtopics.some((st) => st.includes('bitmask') || st.includes('bitwise'))).toBe(true);

      // Verify NO generic architecture filler was introduced during regeneration
      const fullText = JSON.stringify(revised).toLowerCase();
      expect(fullText).not.toContain('architectural invariants');
      expect(fullText).not.toContain('behavioral protocols');
    });
  });
});
