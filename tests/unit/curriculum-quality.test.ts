import { describe, it, expect } from 'vitest';
import {
  evaluateApprovalReadiness,
  formatCurriculumForAudit,
} from '@/lib/curriculum/quality-validator';
import type {
  StructuredCurriculumTree,
  QualityFinding,
  DeterministicValidationResult,
} from '@/lib/curriculum/types';

describe('Curriculum Quality Assurance & Approval Evaluator (src/lib/curriculum/quality-validator.ts)', () => {
  const sampleTree: StructuredCurriculumTree = {
    courseTitle: 'Data Structures & Algorithms',
    trackType: 'THEORY',
    totalSessions: 2,
    totalHours: 2.0,
    hoursPerSession: 1.0,
    courseLearningOutcomes: [
      {
        outcomeCode: 'CLO-1',
        description: 'Implement core graph algorithms.',
        bloomLevel: 'APPLY',
        sequenceOrder: 1,
      },
    ],
    modules: [
      {
        moduleNumber: 1,
        title: 'Graphs & Traversals',
        estimatedHours: 2.0,
        sequenceOrder: 1,
        sessions: [
          {
            sessionNumber: 1,
            title: 'Breadth-First Search',
            sessionType: 'THEORY',
            durationHours: 1.0,
            sequenceOrder: 1,
            prerequisites: ['Queues'],
            learningObjectives: ['Trace BFS execution on unweighted graphs.'],
            topics: [
              {
                topicNumber: 1,
                title: 'Queue-based Traversal',
                sequenceOrder: 1,
                subtopics: [{ title: 'Visited Set', sequence: 1 }],
              },
            ],
          },
          {
            sessionNumber: 2,
            title: 'Dijkstras Shortest Path',
            sessionType: 'THEORY',
            durationHours: 1.0,
            sequenceOrder: 2,
            prerequisites: ['Priority Queues', 'BFS'],
            learningObjectives: ['Implement Dijkstra algorithm.'],
            topics: [
              {
                topicNumber: 1,
                title: 'Greedy Shortest Path',
                sequenceOrder: 1,
                subtopics: [{ title: 'Relaxation Step', sequence: 1 }],
              },
            ],
          },
        ],
      },
    ],
  };

  describe('formatCurriculumForAudit', () => {
    it('produces a concise, structured string containing modules, sessions, duration, and topics', () => {
      const formatted = formatCurriculumForAudit(sampleTree);
      expect(formatted).toContain('COURSE: Data Structures & Algorithms');
      expect(formatted).toContain('MODULE 1: Graphs & Traversals');
      expect(formatted).toContain('Session 1: "Breadth-First Search" [1h]');
      expect(formatted).toContain('Prerequisites: Queues');
      expect(formatted).toContain('Topics: Queue-based Traversal (Visited Set)');
    });
  });

  describe('evaluateApprovalReadiness', () => {
    const validDeterministic: DeterministicValidationResult = {
      valid: true,
      errors: [],
      warnings: [],
    };

    it('grants approval readiness when deterministic validation passes and zero ERROR findings exist', () => {
      const findings: QualityFinding[] = [
        {
          severity: 'INFO',
          category: 'PROGRESSION',
          sessionNumber: 1,
          message: 'Good conceptual introduction.',
        },
        {
          severity: 'WARNING',
          category: 'BALANCE',
          sessionNumber: 2,
          message: 'Session 2 is dense; consider an extra code walkthrough.',
          recommendation: 'Allocate 10 mins for whiteboard trace.',
        },
      ];

      const summary = evaluateApprovalReadiness(validDeterministic, findings);
      expect(summary.canApprove).toBe(true);
      expect(summary.deterministicValid).toBe(true);
      expect(summary.errors).toHaveLength(0);
      expect(summary.warnings).toHaveLength(0);
      expect(summary.qualityFindings).toHaveLength(2);
    });

    it('strictly blocks approval readiness when quality findings contain an ERROR severity finding', () => {
      const findingsWithBlockingError: QualityFinding[] = [
        {
          severity: 'ERROR',
          category: 'PREREQUISITE',
          sessionNumber: 2,
          message: 'Dijkstras Algorithm is introduced before Breadth-First Search or Graph representations.',
          recommendation: 'Swap Session 1 and Session 2 to maintain prerequisite order.',
        },
      ];

      const summary = evaluateApprovalReadiness(validDeterministic, findingsWithBlockingError);
      expect(summary.canApprove).toBe(false);
      expect(summary.deterministicValid).toBe(true);
    });

    it('strictly blocks approval readiness when deterministic validation failed', () => {
      const failedDeterministic: DeterministicValidationResult = {
        valid: false,
        errors: ['Exact Session Count Mismatch: expected 20, got 19.'],
        warnings: [],
      };

      const cleanFindings: QualityFinding[] = [];

      const summary = evaluateApprovalReadiness(failedDeterministic, cleanFindings);
      expect(summary.canApprove).toBe(false);
      expect(summary.deterministicValid).toBe(false);
      expect(summary.errors).toContain('Exact Session Count Mismatch: expected 20, got 19.');
    });
  });
});
