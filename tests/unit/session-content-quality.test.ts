import { describe, it, expect, afterEach } from 'vitest';
import { setTestAiMockProvider } from '@/lib/ai/client';
import {
  validateSessionContentQuality,
  evaluateSessionFinalizationReadiness,
} from '@/lib/session-content/quality-validator';
import type { TheorySessionContentTree } from '@/lib/session-content/types';

describe('Session Content Quality Validator (Phase 3)', () => {
  afterEach(() => {
    setTestAiMockProvider(null);
  });

  const dummyContent: TheorySessionContentTree = {
    sessionType: 'THEORY',
    sessionNumber: 1,
    sessionTitle: 'Test Session',
    durationHours: 1.0,
    totalPlannedMinutes: 60,
    targetWordCount: 7800,
    learningObjectivesCovered: ['Test LO'],
    topicsCovered: ['Test Topic'],
    sections: [
      {
        sectionNumber: 1,
        sectionType: 'OPENING',
        title: 'Opening',
        estimatedMinutes: 10,
        spokenScript: 'Welcome everyone to this session on computer science foundations.',
        instructorPrompts: [],
        expectedResponses: [],
        misconceptions: [],
        sequenceOrder: 1,
      },
      {
        sectionNumber: 2,
        sectionType: 'CONCEPT_EXPLANATION',
        title: 'Core Concepts',
        estimatedMinutes: 30,
        spokenScript: 'Let us discuss the algorithmic complexity of search operations.',
        instructorPrompts: [],
        expectedResponses: [],
        misconceptions: [],
        sequenceOrder: 2,
      },
      {
        sectionNumber: 3,
        sectionType: 'CLOSING',
        title: 'Closing',
        estimatedMinutes: 20,
        spokenScript: 'That concludes our lecture for today. Please review the practice questions.',
        instructorPrompts: [],
        expectedResponses: [],
        misconceptions: [],
        sequenceOrder: 3,
      },
    ],
  };

  it('evaluates session content quality and categorizes findings', async () => {
    setTestAiMockProvider(async () => ({
      qualityScore: 92,
      findings: [
        {
          severity: 'INFO',
          category: 'CLARITY',
          sectionNumber: 2,
          message: 'Explanation is very lucid.',
        },
        {
          severity: 'WARNING',
          category: 'PACING',
          sectionNumber: 2,
          message: 'Concept section is slightly long; consider adding an interim student check-in.',
        },
      ],
    }));

    const result = await validateSessionContentQuality({
      subjectName: 'Data Structures',
      content: dummyContent,
      approvedTopics: ['Binary Search'],
      approvedLearningObjectives: ['Master search operations'],
    });

    expect(result.qualityScore).toBe(92);
    expect(result.findings).toHaveLength(2);
    expect(result.findings.some((f) => f.severity === 'WARNING')).toBe(true);

    // Advisory WARNING should NOT block finalization if score is high and 0 ERROR findings
    const readiness = evaluateSessionFinalizationReadiness({
      deterministicValid: true,
      deterministicErrors: [],
      qualityFindings: result.findings,
      qualityScore: result.qualityScore,
    });

    expect(readiness.canFinalize).toBe(true);
  });

  it('strictly blocks finalization when unresolved ERROR findings exist', () => {
    const readiness = evaluateSessionFinalizationReadiness({
      deterministicValid: true,
      deterministicErrors: [],
      qualityFindings: [
        {
          severity: 'ERROR',
          category: 'COVERAGE',
          message: 'Approved core topic "Red-Black Trees" was completely omitted from the presenter script.',
        },
      ],
      qualityScore: 65,
    });

    expect(readiness.canFinalize).toBe(false);
    expect(readiness.blockingReasons.some((r) => r.includes('Unresolved ERROR findings'))).toBe(true);
  });
});
