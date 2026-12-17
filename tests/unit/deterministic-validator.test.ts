import { describe, it, expect } from 'vitest';
import { validateCurriculumDeterministically } from '@/lib/curriculum/deterministic-validator';
import type { StructuredCurriculumTree } from '@/lib/curriculum/types';

describe('Deterministic Capacity & Integrity Validator (src/lib/curriculum/deterministic-validator.ts)', () => {
  const createValidCurriculum = (
    sessionCount: number = 4,
    hoursPerSession: number = 1.5
  ): StructuredCurriculumTree => {
    const sessionsPerMod = Math.ceil(sessionCount / 2);
    return {
      courseTitle: 'Database Systems Architecture',
      trackType: 'THEORY',
      totalSessions: sessionCount,
      totalHours: sessionCount * hoursPerSession,
      hoursPerSession,
      courseLearningOutcomes: [
        {
          outcomeCode: 'CLO-1',
          description: 'Design normalized relational schemas.',
          bloomLevel: 'CREATE',
          sequenceOrder: 1,
        },
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Relational Model & SQL',
          description: 'Foundations of database architecture',
          estimatedHours: sessionsPerMod * hoursPerSession,
          sequenceOrder: 1,
          sessions: Array.from({ length: sessionsPerMod }, (_, i) => ({
            sessionNumber: i + 1,
            title: `Theory Lecture ${i + 1}`,
            sessionType: 'THEORY',
            durationHours: hoursPerSession,
            sequenceOrder: i + 1,
            prerequisites: [],
            learningObjectives: [`Master concept ${i + 1}`],
            topics: [
              {
                topicNumber: 1,
                title: `Relational Algebra Part ${i + 1}`,
                sequenceOrder: 1,
                subtopics: [{ title: 'Selections and Projections', sequence: 1 }],
              },
            ],
          })),
        },
        {
          moduleNumber: 2,
          title: 'Transaction Management & Concurrency',
          description: 'ACID properties and isolation levels',
          estimatedHours: (sessionCount - sessionsPerMod) * hoursPerSession,
          sequenceOrder: 2,
          sessions: Array.from(
            { length: sessionCount - sessionsPerMod },
            (_, i) => ({
              sessionNumber: sessionsPerMod + i + 1,
              title: `Theory Lecture ${sessionsPerMod + i + 1}`,
              sessionType: 'THEORY',
              durationHours: hoursPerSession,
              sequenceOrder: sessionsPerMod + i + 1,
              prerequisites: [`Theory Lecture ${sessionsPerMod}`],
              learningObjectives: [`Master transaction isolation ${i + 1}`],
              topics: [
                {
                  topicNumber: 1,
                  title: `Two-Phase Locking Part ${i + 1}`,
                  sequenceOrder: 1,
                  subtopics: [{ title: 'Deadlock detection', sequence: 1 }],
                },
              ],
            })
          ),
        },
      ],
    };
  };

  it('validates a correct curriculum conforming to exact bounds (4 sessions x 1.5h = 6h)', () => {
    const curr = createValidCurriculum(4, 1.5);
    const result = validateCurriculumDeterministically({
      curriculum: curr,
      expectedSessionCount: 4,
      expectedHoursPerSession: 1.5,
      expectedTotalHours: 6.0,
      trackType: 'THEORY',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  describe('Session Count Constraints', () => {
    it('rejects curriculum with fewer sessions than configured (3 sessions instead of 4)', () => {
      const curr = createValidCurriculum(3, 1.5);
      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('Exact Session Count Mismatch'))).toBe(true);
    });

    it('rejects curriculum with more sessions than configured (5 sessions instead of 4)', () => {
      const curr = createValidCurriculum(5, 1.5);
      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('Exact Session Count Mismatch'))).toBe(true);
    });
  });

  describe('Duration and Capacity Constraints', () => {
    it('rejects session with duration mismatched from configured hours (2.0h instead of 1.5h)', () => {
      const curr = createValidCurriculum(4, 1.5);
      curr.modules[0].sessions[0].durationHours = 2.0;

      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('does not match configured duration'))).toBe(true);
    });

    it('rejects curriculum when total hours sum deviates from F x G capacity budget', () => {
      const curr = createValidCurriculum(4, 1.5);
      curr.modules[1].sessions[1].durationHours = 1.0; // 0.5h short

      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('Total Allotted Hours Mismatch'))).toBe(true);
    });
  });

  describe('Structural & Content Integrity', () => {
    it('rejects session with empty title or whitespace-only title', () => {
      const curr = createValidCurriculum(4, 1.5);
      curr.modules[0].sessions[0].title = '   ';

      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('empty or blank title'))).toBe(true);
    });

    it('rejects session missing learning objectives', () => {
      const curr = createValidCurriculum(4, 1.5);
      curr.modules[0].sessions[0].learningObjectives = [];

      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('missing learning objectives'))).toBe(true);
    });

    it('rejects session missing topics', () => {
      const curr = createValidCurriculum(4, 1.5);
      curr.modules[0].sessions[0].topics = [];

      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('no topics assigned'))).toBe(true);
    });

    it('detects duplicate session numbers within the curriculum', () => {
      const curr = createValidCurriculum(4, 1.5);
      curr.modules[1].sessions[0].sessionNumber = 1; // duplicate with module 0 session 1

      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('Duplicate session number 1 detected'))).toBe(true);
    });

    it('detects gaps in sequential numbering (e.g. sessions 1, 2, 4)', () => {
      const curr = createValidCurriculum(4, 1.5);
      curr.modules[0].sessions[1].sessionNumber = 4; // gap at 2

      const result = validateCurriculumDeterministically({
        curriculum: curr,
        expectedSessionCount: 4,
        expectedHoursPerSession: 1.5,
        expectedTotalHours: 6.0,
        trackType: 'THEORY',
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('sequence gap or disorder'))).toBe(true);
    });
  });
});
