import { describe, it, expect } from 'vitest';
import { validateCurriculumDeterministically } from '@/lib/curriculum/deterministic-validator';
import {
  evaluateApprovalReadiness,
  formatCurriculumForAudit,
  validateCurriculumQuality,
} from '@/lib/curriculum/quality-validator';
import {
  generateMockCurriculumTree,
  createDevDraftFromApproved,
  regenerateDevSession,
  approveDevCurriculum,
  saveDevCurriculum,
} from '@/lib/dev/demo-store';
import type {
  StructuredCurriculumTree,
  QualityFinding,
  DeterministicValidationResult,
} from '@/lib/curriculum/types';

describe('Phase 4A Curriculum Quality Remediation Suite', () => {
  // --------------------------------------------------------------------------
  // Scenario 1: STQA 15-Session Theory Curriculum Generation
  // --------------------------------------------------------------------------
  describe('Scenario 1: STQA 15-Session Theory Curriculum Generation', () => {
    it('generates an exact 15-session, 1.5h/session, 22.5h total curriculum with 4 progressive modules', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      expect(curriculum.courseTitle).toBe('Software Testing & Quality Assurance');
      expect(curriculum.trackType).toBe('THEORY');
      expect(curriculum.totalSessions).toBe(15);
      expect(curriculum.hoursPerSession).toBe(1.5);
      expect(curriculum.totalHours).toBe(22.5);
      expect(curriculum.modules).toHaveLength(4);

      // Verify session counts and sequencing
      let sessionCounter = 0;
      for (const mod of curriculum.modules) {
        for (const sess of mod.sessions) {
          sessionCounter++;
          expect(sess.sessionNumber).toBe(sessionCounter);
          expect(sess.durationHours).toBe(1.5);
          expect(sess.sessionType).toBe('THEORY');
          expect(sess.learningObjectives.length).toBeGreaterThan(0);
          expect(sess.topics.length).toBeGreaterThan(0);
        }
      }
      expect(sessionCounter).toBe(15);

      // Run deterministic validation
      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 2: STQA Subject Relevance & Anti-Boilerplate Verification
  // --------------------------------------------------------------------------
  describe('Scenario 2: STQA Subject Relevance (No Generic Boilerplate)', () => {
    it('contains specific testing concepts and does not use repetitive filler phrases', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      const allTitles = curriculum.modules.flatMap((m) => m.sessions.map((s) => s.title));
      const allModTitles = curriculum.modules.map((m) => m.title);

      // Verify no generic placeholder phrases
      for (const title of allTitles) {
        expect(title).not.toMatch(/Core Principles & Analytical Methods/i);
        expect(title).not.toMatch(/Analytical Methods for/i);
      }
      for (const modTitle of allModTitles) {
        expect(modTitle).not.toMatch(/Core Methodologies & System Architecture/i);
      }

      // Verify real testing domain keywords exist across sessions
      const fullText = JSON.stringify(curriculum);
      expect(fullText).toMatch(/Defect Lifecycle|Bug Reporting/i);
      expect(fullText).toMatch(/Boundary Value Analysis|Equivalence Partitioning/i);
      expect(fullText).toMatch(/Control Flow|Cyclomatic Complexity/i);
      expect(fullText).toMatch(/Automation|Page Object Model/i);
      expect(fullText).toMatch(/CI\/CD|Continuous Integration/i);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 3: Duplicate Session Title Detection
  // --------------------------------------------------------------------------
  describe('Scenario 3: Duplicate Session Title Detection', () => {
    it('detects and flags exact duplicate session titles', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // Introduce an exact duplicate title in Module 2
      curriculum.modules[1].sessions[0].title = 'Identical Test Title';
      curriculum.modules[1].sessions[1].title = 'Identical Test Title';

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const duplicateFinding = validation.qualityFindings?.find(
        (f) =>
          (f.category === 'DUPLICATION' || f.category === 'REPETITION') &&
          f.message.includes('Identical Test Title')
      );
      expect(duplicateFinding).toBeDefined();
      expect(duplicateFinding?.severity).toBe('ERROR');
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 4: Near-Duplicate Title Detection
  // --------------------------------------------------------------------------
  describe('Scenario 4: Near-Duplicate Title Detection', () => {
    it('detects near-duplicate titles with high token similarity (>0.8 Jaccard)', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // Introduce near-duplicate titles with trivial word variation
      curriculum.modules[0].sessions[0].title =
        'Introduction to Software Testing Foundations and Principles';
      curriculum.modules[0].sessions[1].title =
        'Introduction to Software Testing Foundations & Principles';

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const nearDupFinding = validation.qualityFindings?.find(
        (f) =>
          (f.category === 'REPETITION' || f.category === 'DUPLICATION') &&
          f.message.toLowerCase().includes('near-duplicate')
      );
      expect(nearDupFinding).toBeDefined();
      expect(nearDupFinding?.severity).toBe('WARNING');
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 5: Duplicate Learning Objective Detection
  // --------------------------------------------------------------------------
  describe('Scenario 5: Duplicate Learning Objective Detection', () => {
    it('flags learning objectives that are repeated across multiple sessions', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      const duplicatedObjective = 'Understand the universal defect life cycle and severity scale.';
      curriculum.modules[0].sessions[0].learningObjectives = [duplicatedObjective];
      curriculum.modules[0].sessions[1].learningObjectives = [duplicatedObjective];
      curriculum.modules[1].sessions[0].learningObjectives = [duplicatedObjective];

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const objFinding = validation.qualityFindings?.find(
        (f) =>
          f.category === 'REPETITION' &&
          f.message.includes('repeated across 3 sessions')
      );
      expect(objFinding).toBeDefined();
      expect(objFinding?.severity).toBe('ERROR');
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 6: Progressive Module Structure Verification
  // --------------------------------------------------------------------------
  describe('Scenario 6: Progressive Module Structure', () => {
    it('structures modules in pedagogical sequence from foundations to integration & devops', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      expect(curriculum.modules[0].title).toContain('Fundamentals');
      expect(curriculum.modules[1].title).toContain('Design Methodologies');
      expect(curriculum.modules[2].title).toMatch(/Automation|Automated/);
      expect(curriculum.modules[3].title).toContain('DevOps');

      // Check estimatedHours equals sum of its session durations
      for (const mod of curriculum.modules) {
        const expectedHours = mod.sessions.reduce((acc, s) => acc + s.durationHours, 0);
        expect(mod.estimatedHours).toBeCloseTo(expectedHours, 2);
      }
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 7: CLO and Session Alignment Verification
  // --------------------------------------------------------------------------
  describe('Scenario 7: CLO and Session Alignment', () => {
    it('defines distinct CLOs and ensures all sessions align to valid CLOs', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      expect(curriculum.courseLearningOutcomes).toBeDefined();
      expect(curriculum.courseLearningOutcomes!.length).toBeGreaterThanOrEqual(4);

      const cloCodes = new Set(curriculum.courseLearningOutcomes!.map((c) => c.outcomeCode));
      const referencedCLOs = new Set<string>();

      for (const mod of curriculum.modules) {
        for (const sess of mod.sessions) {
          expect(sess.cloAlignment).toBeDefined();
          expect(sess.cloAlignment!.length).toBeGreaterThan(0);
          for (const clo of sess.cloAlignment!) {
            expect(cloCodes.has(clo)).toBe(true);
            referencedCLOs.add(clo);
          }
        }
      }

      // Ensure every defined CLO is mapped by at least one session
      for (const code of cloCodes) {
        expect(referencedCLOs.has(code)).toBe(true);
      }
    });

    it('flags unmapped CLO references in sessions', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      curriculum.modules[0].sessions[0].cloAlignment = ['CLO-NONEXISTENT'];

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const cloFinding = validation.qualityFindings?.find(
        (f) => (f.category === 'ALIGNMENT' || f.category === 'PEDAGOGY') && f.message.includes('CLO-NONEXISTENT')
      );
      expect(cloFinding).toBeDefined();
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 8: Bloom Cognitive Progression
  // --------------------------------------------------------------------------
  describe('Scenario 8: Bloom Cognitive Progression', () => {
    it('STQA CLOs cover cognitive progression from UNDERSTAND to CREATE/EVALUATE', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      const bloomLevels = curriculum.courseLearningOutcomes!.map((c) => c.bloomLevel);
      expect(bloomLevels).toContain('UNDERSTAND');
      expect(bloomLevels).toContain('APPLY');
      expect(bloomLevels).toContain('ANALYZE');
      expect(bloomLevels).toContain('EVALUATE');
    });

    it('warns when a 10+ session course has zero higher-order Bloom verbs in objectives', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // Force all session objectives to only use low-level remember verbs
      for (const mod of curriculum.modules) {
        for (const sess of mod.sessions) {
          sess.learningObjectives = ['List the definitions of terms.', 'Recall the vocabulary.'];
        }
      }

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const bloomWarning = validation.qualityFindings?.find(
        (f) => f.category === 'BLOOM' && f.message.toLowerCase().includes('cognitive-level diversity')
      );
      expect(bloomWarning).toBeDefined();
      expect(bloomWarning?.severity).toBe('WARNING');
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 9: Prerequisite Ordering Verification
  // --------------------------------------------------------------------------
  describe('Scenario 9: Prerequisite Ordering Verification', () => {
    it('detects forward/future prerequisite references and flags an ERROR', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // Session 2 references Session 10 as a prerequisite
      curriculum.modules[0].sessions[1].prerequisites = ['Session 10'];

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const prereqFinding = validation.qualityFindings?.find(
        (f) => f.category === 'PREREQUISITE' && f.message.includes('future session')
      );
      expect(prereqFinding).toBeDefined();
      expect(prereqFinding?.severity).toBe('ERROR');
    });

    it('detects self-referential prerequisite and flags an ERROR', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // Session 1 references Session 1 as a prerequisite
      curriculum.modules[0].sessions[0].prerequisites = ['Session 1'];

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const prereqFinding = validation.qualityFindings?.find(
        (f) => f.category === 'PREREQUISITE' && f.message.includes('prerequisite of itself')
      );
      expect(prereqFinding).toBeDefined();
      expect(prereqFinding?.severity).toBe('ERROR');
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 10: Generic Filler Rejection / Flagging
  // --------------------------------------------------------------------------
  describe('Scenario 10: Generic Filler Rejection', () => {
    it('flags repetitive boilerplate phrases matching forbidden patterns', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // Inject repetitive generic boilerplate across 3 sessions to reach detection threshold
      curriculum.modules[0].sessions[0].title = 'Core Principles & Analytical Methods for Testing';
      curriculum.modules[0].sessions[1].title = 'Core Principles & Analytical Methods for Testing Part 2';
      curriculum.modules[1].sessions[0].title = 'Core Principles & Analytical Methods for Testing Part 3';

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      const genericFinding = validation.qualityFindings?.find(
        (f) =>
          (f.category === 'RELEVANCE' || f.category === 'REPETITION') &&
          f.message.includes('generic filler pattern')
      );
      expect(genericFinding).toBeDefined();
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 11: Mock Quality Across Multiple Subjects
  // --------------------------------------------------------------------------
  describe('Scenario 11: Mock Quality Across Multiple Subjects', () => {
    it('generates rich, progressive, domain-specific curricula for DBMS', () => {
      const dbms = generateMockCurriculumTree(
        'Database Management Systems',
        12,
        1.5,
        'THEORY'
      );

      expect(dbms.totalSessions).toBe(12);
      expect(dbms.totalHours).toBe(18.0);
      const fullText = JSON.stringify(dbms);
      expect(fullText).toMatch(/Relational Data Model|ER Modeling/i);
      expect(fullText).toMatch(/SQL Querying|Relational Algebra/i);
      expect(fullText).toMatch(/Normalization|BCNF/i);
      expect(fullText).toMatch(/ACID|Concurrency|Locking/i);

      const validation = validateCurriculumDeterministically({
        curriculum: dbms,
        expectedSessionCount: 12,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 18.0,
        trackType: 'THEORY',
      });
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('generates rich, progressive, domain-specific curricula for Python & Cloud Automation', () => {
      const python = generateMockCurriculumTree(
        'Python Programming & Cloud Automation',
        10,
        2.0,
        'THEORY'
      );

      expect(python.totalSessions).toBe(10);
      expect(python.totalHours).toBe(20.0);
      const fullText = JSON.stringify(python);
      expect(fullText).toMatch(/Pythonic Idioms|Data Structures/i);
      expect(fullText).toMatch(/Object-Oriented Design|Descriptors/i);
      expect(fullText).toMatch(/Asyncio|Concurrent/i);
      expect(fullText).toMatch(/Cloud Infrastructure|CI\/CD|Deployment/i);

      const validation = validateCurriculumDeterministically({
        curriculum: python,
        expectedSessionCount: 10,
        expectedHoursPerSession: 2.0,
        expectedTotalHours: 20.0,
        trackType: 'THEORY',
      });
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('generates structured progressive curricula for arbitrary subjects without generic repetition', () => {
      const aerospace = generateMockCurriculumTree(
        'Avionics Navigation Systems',
        8,
        1.5,
        'THEORY'
      );

      expect(aerospace.totalSessions).toBe(8);
      expect(aerospace.totalHours).toBe(12.0);

      // Verify sessions have distinct titles
      const titles = aerospace.modules.flatMap((m) => m.sessions.map((s) => s.title));
      const uniqueTitles = new Set(titles);
      expect(uniqueTitles.size).toBe(titles.length);

      const validation = validateCurriculumDeterministically({
        curriculum: aerospace,
        expectedSessionCount: 8,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 12.0,
        trackType: 'THEORY',
      });
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 12: AI Quality Review Unavailable Informational State
  // --------------------------------------------------------------------------
  describe('Scenario 12: AI Quality Review Unavailable Informational State', () => {
    it('returns ENVIRONMENT INFO status without misleading COHERENCE warnings when AI is unavailable', async () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // In unit test environment without real API keys, validateCurriculumQuality handles offline/mock
      const auditFindings = await validateCurriculumQuality({
        subjectName: 'Software Testing & Quality Assurance',
        trackType: 'THEORY',
        curriculum,
      });

      expect(auditFindings.length).toBeGreaterThan(0);
      const infoFinding = auditFindings.find(
        (f) => f.category === 'ENVIRONMENT' && f.severity === 'INFO'
      );
      expect(infoFinding).toBeDefined();
      expect(infoFinding?.message).toContain('AI Quality Review — Not Available');

      // Crucial: Must NOT contain a misleading COHERENCE warning
      const coherenceWarning = auditFindings.find(
        (f) => f.category === 'COHERENCE' && f.severity === 'WARNING'
      );
      expect(coherenceWarning).toBeUndefined();

      // evaluateApprovalReadiness should reflect aiAuditStatus NOT_AVAILABLE
      const deterministicRes: DeterministicValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
      };
      const summary = evaluateApprovalReadiness(deterministicRes, auditFindings);
      expect(summary.canApprove).toBe(true);
      expect(summary.aiAuditStatus).toBe('NOT_AVAILABLE');
      expect(summary.warnings).toHaveLength(0);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 13: Real AI Quality Warning / Error State Handling
  // --------------------------------------------------------------------------
  describe('Scenario 13: Real AI Quality Warning / Error State Handling', () => {
    const validDeterministic: DeterministicValidationResult = {
      valid: true,
      errors: [],
      warnings: [],
    };

    it('allows approval with non-blocking WARNING findings while recording warnings', () => {
      const findings: QualityFinding[] = [
        {
          severity: 'WARNING',
          category: 'BALANCE',
          sessionNumber: 5,
          message: 'Session 5 covers multiple testing tools; consider splitting.',
          recommendation: 'Move Playwright setup to next session.',
        },
      ];

      const summary = evaluateApprovalReadiness(validDeterministic, findings);
      expect(summary.canApprove).toBe(true);
      expect(summary.aiAuditStatus).toBe('EXECUTED');
      expect(summary.qualityFindings).toHaveLength(1);
      expect(summary.qualityFindings[0].message).toContain('covers multiple testing tools');
      expect(summary.errors).toHaveLength(0);
    });

    it('blocks approval when findings include an ERROR finding', () => {
      const findings: QualityFinding[] = [
        {
          severity: 'ERROR',
          category: 'REPETITION',
          sessionNumber: 4,
          message: 'Identical learning objectives repeated from Session 3.',
        },
      ];

      const summary = evaluateApprovalReadiness(validDeterministic, findings);
      expect(summary.canApprove).toBe(false);
      expect(summary.aiAuditStatus).toBe('EXECUTED');
      expect(summary.qualityFindings).toHaveLength(1);
      expect(summary.qualityFindings[0].severity).toBe('ERROR');
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 14: Deterministic Capacity Validation Integrity
  // --------------------------------------------------------------------------
  describe('Scenario 14: Deterministic Capacity Validation Integrity', () => {
    it('strictly rejects session count mismatch', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 16, // Expect 16, got 15
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 24.0,
        trackType: 'THEORY',
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors.some((e) => e.includes('Session Count Mismatch'))).toBe(true);
    });

    it('strictly rejects session duration mismatch', () => {
      const curriculum = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      // Alter one session duration
      curriculum.modules[0].sessions[0].durationHours = 2.0;

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 22.5,
        trackType: 'THEORY',
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors.some((e) => e.toLowerCase().includes('duration') && e.toLowerCase().includes('not match'))).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 15: STQA Practical Curriculum Generation
  // --------------------------------------------------------------------------
  describe('Scenario 15: STQA Practical Curriculum Generation', () => {
    it('generates progressive hands-on lab sessions from unit testing to CI/CD gates', () => {
      const practical = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        10,
        2.0,
        'PRACTICAL'
      );

      expect(practical.trackType).toBe('PRACTICAL');
      expect(practical.totalSessions).toBe(10);
      expect(practical.hoursPerSession).toBe(2.0);
      expect(practical.totalHours).toBe(20.0);

      // Verify practical lab progression
      const fullText = JSON.stringify(practical);
      expect(fullText).toMatch(/Test Environment Setup|Test Runner Configuration|Unit Test/i);
      expect(fullText).toMatch(/Boundary Value Analysis|Equivalence Partitioning/i);
      expect(fullText).toMatch(/Page Object Model/i);
      expect(fullText).toMatch(/REST API Automation|REST API Verification|API Integration/i);
      expect(fullText).toMatch(/CI\/CD|Quality Gate/i);

      const validation = validateCurriculumDeterministically({
        curriculum: practical,
        expectedSessionCount: 10,
        expectedHoursPerSession: 2.0,
        expectedTotalHours: 20.0,
        trackType: 'PRACTICAL',
      });

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 16: Java Practical Tooling & Contamination Prevention (Blocker 1)
  // --------------------------------------------------------------------------
  describe('Scenario 16: Java Practical Tooling & Contamination Prevention (Blocker 1)', () => {
    it('uses Java-native tooling (JaCoCo, JUnit 5, AssertJ, Mockito) and contains ZERO JavaScript/Node tooling', () => {
      const javaPractical = generateMockCurriculumTree({
        courseTitle: 'Software Testing & Quality Assurance',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'Java',
          languageVersion: '25.0.1',
        },
      });

      const fullJson = JSON.stringify(javaPractical);

      // Verify Java-native tools are present
      expect(fullJson).toMatch(/JaCoCo/i);
      expect(fullJson).toMatch(/JUnit 5/i);
      expect(fullJson).toMatch(/AssertJ/i);
      expect(fullJson).toMatch(/Mockito/i);
      expect(fullJson).toMatch(/REST-assured/i);
      expect(fullJson).toMatch(/JMeter/i);
      expect(fullJson).toMatch(/SpotBugs/i);
      expect(fullJson).toMatch(/OWASP/i);

      // Verify languageVersion is preserved and reflected
      expect(fullJson).toMatch(/Java 25\.0\.1/);

      // Verify ZERO JavaScript/Node.js tooling contamination
      expect(fullJson).not.toMatch(/Istanbul/i);
      expect(fullJson).not.toMatch(/\bc8\b/i);
      expect(fullJson).not.toMatch(/\bJest\b/i);
      expect(fullJson).not.toMatch(/\bMocha\b/i);
      expect(fullJson).not.toMatch(/\bnpm\b/i);
      expect(fullJson).not.toMatch(/\bnode\.js\b/i);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 17: Single Lab Prefix & Sequential Numbering Across Session Counts (Blocker 2)
  // --------------------------------------------------------------------------
  describe('Scenario 17: Single Lab Prefix & Sequential Numbering Across Session Counts (Blocker 2)', () => {
    const sessionCountCases = [1, 2, 5, 10, 15];

    for (const count of sessionCountCases) {
      it(`enforces strictly sequential Lab 1..${count} with NO doubled prefixes for ${count} sessions`, () => {
        const curriculum = generateMockCurriculumTree({
          courseTitle: 'Software Testing & Quality Assurance',
          trackType: 'PRACTICAL',
          sessionCount: count,
          hoursPerSession: 2.0,
          technologyContext: {
            assessmentType: 'PROGRAMMING',
            programmingLanguage: 'Java',
            languageVersion: '25.0.1',
          },
        });

        const allSessions = curriculum.modules.flatMap((m) => m.sessions);
        expect(allSessions).toHaveLength(count);

        allSessions.forEach((sess, idx) => {
          const expectedNum = idx + 1;
          expect(sess.sessionNumber).toBe(expectedNum);

          // Must have exactly ONE Lab N: prefix
          expect(sess.title).toMatch(new RegExp(`^Lab\\s+${expectedNum}:\\s+`));

          // Must NOT have doubled Lab prefixes like "Lab 3: Lab 1:" or "Lab 6: Lab 3:"
          expect(sess.title).not.toMatch(/Lab\s+\d+:\s*Lab\s+\d+:/i);
          expect(sess.title).not.toMatch(/Session\s+\d+:\s*Session\s+\d+:/i);
          expect(sess.title).not.toMatch(/Lab\s+\d+:\s*Session\s+\d+:/i);
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // Scenario 18: Single Module Prefix & Clean Module Titles (Blocker 3)
  // --------------------------------------------------------------------------
  describe('Scenario 18: Single Module Prefix & Clean Module Titles (Blocker 3)', () => {
    it('generates clean module titles without duplicate "Module X: Module X:" prefixes', () => {
      const theory = generateMockCurriculumTree(
        'Software Testing & Quality Assurance',
        15,
        1.5,
        'THEORY'
      );

      const practical = generateMockCurriculumTree({
        courseTitle: 'Software Testing & Quality Assurance',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'Java',
          languageVersion: '25.0.1',
        },
      });

      for (const curr of [theory, practical]) {
        curr.modules.forEach((mod) => {
          // Stored title must not have duplicate Module X prefix
          expect(mod.title).not.toMatch(/Module\s+\d+:\s*Module\s+\d+:/i);

          // Simulated UI display: "Module {mod.moduleNumber}: {mod.title.replace(/^(Module\s+\d+:\s*)+/i, '')}"
          const cleanTitle = mod.title.replace(/^(Module\s+\d+:\s*)+/i, '');
          const displayHeader = `Module ${mod.moduleNumber}: ${cleanTitle}`;
          expect(displayHeader).not.toMatch(/Module\s+\d+:\s*Module\s+\d+:/i);
          expect(displayHeader).toMatch(new RegExp(`^Module\\s+${mod.moduleNumber}:\\s+[A-Za-z]`));
        });
      }
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 19: DSA Theory 15-Session Academic Quality & Anti-Boilerplate Verification
  // --------------------------------------------------------------------------
  describe('Scenario 19: Data Structures & Algorithms (Theory 15 Sessions)', () => {
    it('generates an exact 15-session DSA theory curriculum with deep algorithmic topics and zero generic boilerplate', () => {
      const curriculum = generateMockCurriculumTree({
        courseTitle: 'Data Structures & Algorithms using Java',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
      });

      expect(curriculum.courseTitle).toBe('Data Structures & Algorithms using Java');
      expect(curriculum.trackType).toBe('THEORY');
      expect(curriculum.totalSessions).toBe(15);
      expect(curriculum.hoursPerSession).toBe(1.0);
      expect(curriculum.totalHours).toBe(15.0);
      expect(curriculum.modules).toHaveLength(4);

      const allSessions = curriculum.modules.flatMap((m) => m.sessions);
      expect(allSessions).toHaveLength(15);

      // Verify consecutive numbering
      allSessions.forEach((s, idx) => {
        expect(s.sessionNumber).toBe(idx + 1);
        expect(s.durationHours).toBe(1.0);
        expect(s.sessionType).toBe('THEORY');
      });

      // Verify ZERO generic placeholders
      const fullText = JSON.stringify(curriculum);
      expect(fullText).not.toMatch(/domain taxonomy/i);
      expect(fullText).not.toMatch(/core definitions & boundaries/i);
      expect(fullText).not.toMatch(/conceptual models/i);
      expect(fullText).not.toMatch(/foundational invariants & core concepts/i);

      // Verify rich DSA-specific academic coverage
      expect(fullText).toMatch(/asymptotic notations|big-o/i);
      expect(fullText).toMatch(/contiguous.*dynamic array/i);
      expect(fullText).toMatch(/linked list/i);
      expect(fullText).toMatch(/stack.*queue/i);
      expect(fullText).toMatch(/binary tree/i);
      expect(fullText).toMatch(/binary search tree|bst/i);
      expect(fullText).toMatch(/avl|red-black/i);
      expect(fullText).toMatch(/binary heap|priority queue/i);
      expect(fullText).toMatch(/hash/i);
      expect(fullText).toMatch(/mergesort|quicksort/i);
      expect(fullText).toMatch(/breadth-first search|depth-first search|bfs|dfs/i);
      expect(fullText).toMatch(/dijkstra/i);
      expect(fullText).toMatch(/dynamic programming/i);

      // Verify deterministic validation passes
      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.0,
        expectedTotalHours: 15.0,
        trackType: 'THEORY',
      });

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 20: DSA Practical 10-Lab Programming Rigor & Zero JS Contamination
  // --------------------------------------------------------------------------
  describe('Scenario 20: Data Structures & Algorithms (Practical 10 Labs in Java 25)', () => {
    it('generates an accredited 10-lab practical curriculum with Java 25, clear difficulty progression, and no JS tools', () => {
      const curriculum = generateMockCurriculumTree({
        courseTitle: 'Data Structures & Algorithms using Java',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
        technologyContext: {
          assessmentType: 'PROGRAMMING',
          programmingLanguage: 'Java',
          languageVersion: '25.0.1',
        },
      });

      expect(curriculum.totalSessions).toBe(10);
      expect(curriculum.hoursPerSession).toBe(2.0);
      expect(curriculum.totalHours).toBe(20.0);
      expect(curriculum.modules).toHaveLength(4);

      const allSessions = curriculum.modules.flatMap((m) => m.sessions);
      expect(allSessions).toHaveLength(10);

      // Verify single clean Lab N prefix without duplication
      allSessions.forEach((s, idx) => {
        const expectedNum = idx + 1;
        expect(s.sessionNumber).toBe(expectedNum);
        expect(s.title).toMatch(new RegExp(`^Lab\\s+${expectedNum}:\\s+`));
        expect(s.title).not.toMatch(/Lab\s+\d+:\s*Lab\s+\d+:/i);
        expect(s.title).not.toMatch(/Session\s+\d+:\s*Session\s+\d+:/i);
      });

      const fullText = JSON.stringify(curriculum);

      // Verify Java 25.0.1 context
      expect(fullText).toMatch(/Java 25\.0\.1/);
      expect(fullText).toMatch(/GenericArray|System\.arraycopy|ArrayList/i);
      expect(fullText).toMatch(/Iterable|Iterator/i);
      expect(fullText).toMatch(/records|Comparable/i);
      expect(fullText).toMatch(/JUnit 5/i);

      // Verify ZERO JavaScript / Node.js contamination
      expect(fullText).not.toMatch(/Istanbul/i);
      expect(fullText).not.toMatch(/\bc8\b/i);
      expect(fullText).not.toMatch(/\bJest\b/i);
      expect(fullText).not.toMatch(/\bMocha\b/i);
      expect(fullText).not.toMatch(/\bnpm\b/i);
      expect(fullText).not.toMatch(/\bnode\.js\b/i);

      // Verify progression: Early (arrays/lists/stacks), Middle (trees/BST/heaps/hash), Late (graphs/Dijkstra)
      expect(allSessions[0].title).toMatch(/Dynamic Array/i);
      expect(allSessions[1].title).toMatch(/Linked List/i);
      expect(allSessions[4].title).toMatch(/Binary Tree/i);
      expect(allSessions[5].title).toMatch(/Binary Search Tree/i);
      expect(allSessions[6].title).toMatch(/Binary Heap/i);
      expect(allSessions[7].title).toMatch(/Hash Table/i);
      expect(allSessions[8].title).toMatch(/Graph.*BFS.*DFS/i);
      expect(allSessions[9].title).toMatch(/Dijkstra/i);

      // Verify deterministic validation passes
      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 10,
        expectedHoursPerSession: 2.0,
        expectedTotalHours: 20.0,
        trackType: 'PRACTICAL',
      });

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 21: Deterministic Validator Rejection of Disallowed Generic Placeholders
  // --------------------------------------------------------------------------
  describe('Scenario 21: Deterministic Validator Rejection of Generic Placeholders', () => {
    it('flags and rejects any curriculum containing disallowed generic placeholders', () => {
      const curriculum = generateMockCurriculumTree({
        courseTitle: 'Data Structures & Algorithms using Java',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
      });

      // Inject disallowed generic placeholder
      curriculum.modules[0].sessions[0].topics[0].title = 'Domain Taxonomy & Principles';
      curriculum.modules[0].sessions[0].topics[0].subtopics = [
        { title: 'Core Definitions & Boundaries', sequence: 1 },
        { title: 'Conceptual Models', sequence: 2 },
      ];

      const validation = validateCurriculumDeterministically({
        curriculum,
        expectedSessionCount: 15,
        expectedHoursPerSession: 1.0,
        expectedTotalHours: 15.0,
        trackType: 'THEORY',
      });

      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      const errorText = validation.errors.join(' ');
      expect(errorText).toMatch(/Domain Taxonomy/i);
      expect(errorText).toMatch(/Core Definitions & Boundaries/i);
      expect(errorText).toMatch(/Conceptual Models/i);
    });
  });

  // --------------------------------------------------------------------------
  // Scenario 22: Selective Session Regeneration & Draft Branching State Integrity
  // --------------------------------------------------------------------------
  describe('Scenario 22: Selective Session Regeneration & Draft Branching State Integrity', () => {
    it('selectively regenerates a session preserving duration and sequence while incorporating faculty instructions', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Data Structures & Algorithms using Java',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
      });

      const testSubjectId = 'dsa-test-subject-01';
      const testVersionId = 'dsa-test-version-v0.1';

      saveDevCurriculum(testSubjectId, 'THEORY', {
        curriculum: { id: 'dsa-curr-1', subjectId: testSubjectId, type: 'THEORY', status: 'READY_FOR_REVIEW' },
        currentVersion: {
          id: testVersionId,
          versionNumber: '0.1',
          versionMajor: 0,
          versionMinor: 1,
          status: 'READY_FOR_REVIEW',
          isAuthoritative: false,
          structureSnapshot: tree,
        },
        versions: [{
          id: testVersionId,
          versionNumber: '0.1',
          versionMajor: 0,
          versionMinor: 1,
          status: 'READY_FOR_REVIEW',
          isAuthoritative: false,
          structureSnapshot: tree,
        }],
      });

      // Selectively regenerate session 3
      const targetSession = tree.modules[0].sessions[2];
      const origDuration = targetSession.durationHours;
      const origNumber = targetSession.sessionNumber;

      const regenResult = regenerateDevSession(
        testVersionId,
        3,
        'Emphasize circular sentinels and memory recycling in linked list implementations'
      );

      expect(regenResult.success).toBe(true);
      expect(regenResult.regeneratedSession?.sessionNumber).toBe(origNumber);
      expect(regenResult.regeneratedSession?.durationHours).toBe(origDuration);
      expect(regenResult.regeneratedSession?.pedagogicalNotes).toMatch(/circular sentinels/i);

      // Now approve the curriculum and branch a new draft
      const approveRes = approveDevCurriculum(testVersionId);
      expect(approveRes.success).toBe(true);
      expect(approveRes.approvedVersionNumber).toBe('1.0');

      const branchRes = createDevDraftFromApproved('dsa-curr-1');
      expect(branchRes.success).toBe(true);
      expect(branchRes.versionNumber).toBe('1.1');
      expect(branchRes.newVersionId).toBeDefined();
    });
  });
});
