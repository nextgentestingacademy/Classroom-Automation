import { describe, it, expect } from 'vitest';
import { validateAcademicSubject } from '../src/lib/curriculum/academic-subject-validator';
import { verifyReferenceBook } from '../src/lib/curriculum/reference-book-service';
import { analyzeSubjectDomain } from '../src/lib/curriculum/domain-analyzer';
import { generateMockCurriculumTree } from '../src/lib/dev/demo-store';
import { validateSubjectRelevance } from '../src/lib/curriculum/subject-relevance-validator';
import { validateCurriculumDeterministically } from '../src/lib/curriculum/deterministic-validator';

describe('Curriculum Generation Engine Rebuild & Validation', () => {
  describe('1. Universal Academic Subject & Gibberish Validator', () => {
    it('accepts valid academic subjects across diverse disciplines', () => {
      const validSubjects = [
        'Java for Beginners',
        'Digital Photography',
        'French for Beginners',
        'Art of Programming using C',
        'Software Testing & QA',
        'Indian Classical Music',
        'Organic Chemistry',
        'Business Communication',
        'Digital Marketing',
        'Graphic Design',
      ];

      validSubjects.forEach((subject) => {
        const result = validateAcademicSubject(subject);
        expect(result.valid).toBe(true);
      });
    });

    it('rejects meaningless gibberish inputs', () => {
      const gibberishInputs = [
        'Rwrerw4t4',
        'tretererert',
        'xyzabc123',
        'asdfghjkl',
        '12345678',
        '???!!!...',
        'qwertyuiopasdf',
      ];

      gibberishInputs.forEach((gibberish) => {
        const result = validateAcademicSubject(gibberish);
        expect(result.valid).toBe(false);
        expect(result.error).toBeDefined();
      });
    });
  });

  describe('2. Authoritative Reference Book Verification Service', () => {
    it('accepts a valid and relevant reference book', async () => {
      const result = await verifyReferenceBook(
        'Introduction to Java Programming',
        'Daniel Liang',
        'Java for Beginners'
      );
      expect(result.exists).toBe(true);
      expect(result.authorMatched).toBe(true);
      expect(result.relevant).toBe(true);
    }, 15000);

    it('rejects an authentic book that is irrelevant to the subject domain', async () => {
      const result = await verifyReferenceBook(
        'The C Programming Language',
        'Brian Kernighan',
        'Digital Photography'
      );
      expect(result.exists).toBe(true);
      expect(result.relevant).toBe(false);
    });

    it('rejects non-existent book titles', async () => {
      const result = await verifyReferenceBook(
        'NonexistentFantasyBookXYZ999888',
        'Unknown Author',
        'Java for Beginners'
      );
      expect(result.exists).toBe(false);
    });

    it('rejects mismatched author for a known book', async () => {
      const result = await verifyReferenceBook(
        'Introduction to Java Programming',
        'William Shakespeare',
        'Java for Beginners'
      );
      expect(result.authorMatched).toBe(false);
    });

    it('rejects blank book name or author name', async () => {
      const result1 = await verifyReferenceBook('', 'Daniel Liang', 'Java');
      expect(result1.exists).toBe(false);
      const result2 = await verifyReferenceBook('Java', '', 'Java');
      expect(result2.exists).toBe(false);
    });
  });

  describe('3. Isolated Blueprints & Anti-Contamination (Subject Matrix)', () => {
    it('generates Java curriculum with 0% C contamination and authentic Java topics', () => {
      const javaTheory = generateMockCurriculumTree({
        courseTitle: 'Java for Beginners',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 2,
        technologyContext: { programmingLanguage: 'Java' },
      });

      const javaPractical = generateMockCurriculumTree({
        courseTitle: 'Java for Beginners',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2,
        technologyContext: { programmingLanguage: 'Java' },
      });

      // Combine text for contamination audit
      const allJavaText = [
        ...javaTheory.modules.flatMap((m) => m.sessions.flatMap((s) => [s.title, ...s.learningObjectives, ...s.topics.map((t) => t.title)])),
        ...javaPractical.modules.flatMap((m) => m.sessions.flatMap((s) => [s.title, ...s.learningObjectives, ...s.topics.map((t) => t.title)])),
      ].join(' ').toLowerCase();

      // STRICT NEGATIVE TEST: Zero C contamination
      const cArtifacts = [
        'malloc',
        'free()',
        'pointer arithmetic',
        'dereferenc',
        '#include',
        '<stdio.h>',
        'printf()',
        'scanf()',
        'fopen(',
        'fclose(',
        'file pointer',
        'dangling pointer',
      ];

      cArtifacts.forEach((term) => {
        expect(allJavaText).not.toContain(term.toLowerCase());
      });

      // POSITIVE TEST: Authentic Java content
      expect(allJavaText).toContain('java');
      expect(allJavaText).toContain('jvm');
      expect(allJavaText).toContain('class');
      expect(allJavaText).toContain('inheritance');
      expect(allJavaText).toContain('interface');

      // Relevance validation
      const relResult = validateSubjectRelevance(javaTheory, {
        subjectName: 'Java for Beginners',
        trackType: 'THEORY',
        technologyContext: { programmingLanguage: 'Java' },
      });
      expect(relResult.valid).toBe(true);
      expect(relResult.errors).toHaveLength(0);
    });

    it('generates Digital Photography with 0% programming or language contamination', () => {
      const photoCurriculum = generateMockCurriculumTree({
        courseTitle: 'Digital Photography',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 2,
      });

      const fullText = photoCurriculum.modules
        .flatMap((m) => m.sessions.flatMap((s) => [s.title, ...s.learningObjectives, ...s.topics.map((t) => t.title)]))
        .join(' ')
        .toLowerCase();

      // Negative check: no programming
      const programmingTerms = ['compiler', 'syntax', 'malloc', 'pointer', 'for loop', 'while loop', 'database schema', 'sql query'];
      programmingTerms.forEach((term) => {
        expect(fullText).not.toContain(term);
      });

      // Negative check: no language drills
      expect(fullText).not.toContain('verb conjugation');
      expect(fullText).not.toContain('nasal sounds');

      // Positive check: authentic photography
      expect(fullText).toContain('aperture');
      expect(fullText).toContain('shutter');
      expect(fullText).toContain('iso');
      expect(fullText).toContain('exposure');

      const relResult = validateSubjectRelevance(photoCurriculum, {
        subjectName: 'Digital Photography',
        trackType: 'THEORY',
      });
      expect(relResult.valid).toBe(true);
    });

    it('generates French for Beginners with 0% photography or programming contamination', () => {
      const frenchCurriculum = generateMockCurriculumTree({
        courseTitle: 'French for Beginners',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 2,
      });

      const fullText = frenchCurriculum.modules
        .flatMap((m) => m.sessions.flatMap((s) => [s.title, ...s.learningObjectives, ...s.topics.map((t) => t.title)]))
        .join(' ')
        .toLowerCase();

      // Negative check: no photography
      expect(fullText).not.toContain('aperture');
      expect(fullText).not.toContain('shutter speed');
      expect(fullText).not.toContain('raw capture');

      // Negative check: no programming
      expect(fullText).not.toContain('compiler');
      expect(fullText).not.toContain('malloc');
      expect(fullText).not.toContain('syntax error');

      // Positive check: authentic French
      expect(fullText).toContain('french');
      expect(fullText).toContain('salutations');

      const relResult = validateSubjectRelevance(frenchCurriculum, {
        subjectName: 'French for Beginners',
        trackType: 'THEORY',
      });
      expect(relResult.valid).toBe(true);
    });
  });

  describe('4. Deterministic Invariants Check', () => {
    it('verifies exact session counts, hours, and duration invariants for generated curricula', () => {
      const testCases = [
        { name: 'Java for Beginners', track: 'THEORY' as const, count: 15, hours: 2 },
        { name: 'Java for Beginners', track: 'PRACTICAL' as const, count: 10, hours: 2 },
        { name: 'Digital Photography', track: 'THEORY' as const, count: 12, hours: 3 },
        { name: 'French for Beginners', track: 'THEORY' as const, count: 16, hours: 1.5 },
      ];

      testCases.forEach((tc) => {
        const curr = generateMockCurriculumTree({
          courseTitle: tc.name,
          trackType: tc.track,
          sessionCount: tc.count,
          hoursPerSession: tc.hours,
        });

        const detResult = validateCurriculumDeterministically({
          curriculum: curr,
          expectedSessionCount: tc.count,
          expectedHoursPerSession: tc.hours,
          expectedTotalHours: tc.count * tc.hours,
          trackType: tc.track,
        });

        expect(detResult.valid).toBe(true);
        expect(detResult.errors).toHaveLength(0);
      });
    });
  });

  describe('5. Cross-Domain Sequential Synthesis Resilience', () => {
    it('prevents memory/state leak when synthesizing C -> Java -> Photography -> French consecutively', () => {
      const subjects = [
        { name: 'Art of Programming using C', lang: 'C', forbidden: ['jvm', 'aperture', 'salutations'] },
        { name: 'Java for Beginners', lang: 'Java', forbidden: ['malloc', 'free()', '#include', 'aperture', 'salutations'] },
        { name: 'Digital Photography', forbidden: ['compiler', 'malloc', 'jvm', 'salutations'] },
        { name: 'French for Beginners', forbidden: ['compiler', 'malloc', 'jvm', 'aperture', 'shutter'] },
        { name: 'Business Communication', forbidden: ['compiler', 'malloc', 'osi', 'tcp/ip', 'ethernet', 'subnetting'] },
      ];

      subjects.forEach((s) => {
        const curr = generateMockCurriculumTree({
          courseTitle: s.name,
          trackType: 'THEORY',
          sessionCount: 15,
          hoursPerSession: 2,
          technologyContext: s.lang ? { programmingLanguage: s.lang } : undefined,
        });

        const text = curr.modules
          .flatMap((m) => m.sessions.flatMap((sess) => [sess.title, ...sess.learningObjectives]))
          .join(' ')
          .toLowerCase();

        s.forbidden.forEach((term) => {
          expect(text).not.toContain(term.toLowerCase());
        });
      });
    });
  });
});
