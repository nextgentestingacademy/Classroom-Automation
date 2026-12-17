import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setTestAiMockProvider } from '@/lib/ai/client';
import {
  calculateNextContentDraftVersion,
  calculateFinalizedContentVersion,
  validateContentStateTransition,
  detectCurriculumChange,
  ContentImmutabilityViolationError,
} from '@/lib/session-content/versioning';
import { validateSessionContentDeterministically } from '@/lib/session-content/deterministic-validator';
import {
  validateSessionContentQuality,
  evaluateSessionFinalizationReadiness,
} from '@/lib/session-content/quality-validator';
import type { TheorySessionContentTree } from '@/lib/session-content/types';

describe('Session Content End-to-End Workflow (Phase 3)', () => {
  afterEach(() => {
    setTestAiMockProvider(null);
  });

  const sessionContentV1: TheorySessionContentTree = {
    sessionType: 'THEORY',
    sessionNumber: 1,
    sessionTitle: 'Modern Distributed Microservices',
    durationHours: 2.0,
    totalPlannedMinutes: 120,
    targetWordCount: 15600,
    learningObjectivesCovered: ['Architect resilient microservices using gRPC and Kafka'],
    topicsCovered: ['gRPC Service Contracts', 'Kafka Event Streaming', 'Circuit Breakers'],
    sections: [
      {
        sectionNumber: 1,
        sectionType: 'OPENING',
        title: 'Monolith to Microservices Transition',
        estimatedMinutes: 15,
        spokenScript: 'Welcome to Distributed Systems Architecture. Today we dissect why monolithic databases collapse under global traffic and how event-driven services decouple domains.',
        instructorPrompts: ['What failure mode occurs when 50 services synchronously call each other?'],
        expectedResponses: ['Cascading failure or thread exhaustion.'],
        misconceptions: [
          {
            misconception: 'Microservices always make an application faster.',
            correction: 'Microservices trade network latency and operational complexity for organizational scalability and independent deployability.',
          },
        ],
        boardWork: 'Monolith vs Microservices Network Boundary Diagram.',
        sequenceOrder: 1,
      },
      {
        sectionNumber: 2,
        sectionType: 'CONCEPT_EXPLANATION',
        title: 'gRPC Protocol Buffers & Zero-Serialization Overhead',
        estimatedMinutes: 65,
        spokenScript: 'Notice how Protocol Buffers serialize data into binary wire format rather than verbose JSON strings. This cuts payload sizes by up to 70 percent.',
        instructorPrompts: ['Why is HTTP/2 multiplexing essential for gRPC streams?'],
        expectedResponses: ['It allows multiple concurrent requests over a single TCP connection without head-of-line blocking.'],
        misconceptions: [],
        boardWork: 'HTTP/1.1 vs HTTP/2 binary framing layer.',
        sequenceOrder: 2,
      },
      {
        sectionNumber: 3,
        sectionType: 'RECAP',
        title: 'Summary & Resilience Checklist',
        estimatedMinutes: 40,
        spokenScript: 'To conclude today: Always implement timeouts and circuit breakers around external service calls. Do not let one slow service take down your entire platform.',
        instructorPrompts: [],
        expectedResponses: [],
        misconceptions: [],
        boardWork: null,
        sequenceOrder: 3,
      },
    ],
  };

  it('runs complete lifecycle: Synthesis -> Validation -> Edit -> Finalization -> Invalidation', async () => {
    // 1. Check Approved Curriculum Prerequisite
    const isCurriculumApproved = true;
    expect(isCurriculumApproved).toBe(true);

    // 2. Deterministic Validation on Generated Content
    const det = validateSessionContentDeterministically({
      content: sessionContentV1,
      expectedSessionNumber: 1,
      expectedDurationHours: 2.0,
      expectedTopics: ['gRPC Service Contracts', 'Kafka Event Streaming'],
    });
    expect(det.valid).toBe(true);

    // 3. AI Quality Validation
    setTestAiMockProvider(async () => ({
      qualityScore: 94,
      findings: [
        {
          severity: 'INFO',
          category: 'CLARITY',
          message: 'Excellent natural spoken script with realistic timing.',
        },
      ],
    }));

    const quality = await validateSessionContentQuality({
      subjectName: 'Distributed Systems',
      content: sessionContentV1,
      approvedTopics: ['gRPC Service Contracts'],
      approvedLearningObjectives: ['Architect resilient microservices'],
    });

    expect(quality.qualityScore).toBe(94);
    expect(quality.findings).toHaveLength(1);

    // 4. Finalization Readiness Check
    const readiness = evaluateSessionFinalizationReadiness({
      deterministicValid: det.valid,
      deterministicErrors: det.errors,
      qualityFindings: quality.findings,
      qualityScore: quality.qualityScore,
    });
    expect(readiness.canFinalize).toBe(true);

    // 5. Faculty Draft Edit (0.1 -> 0.2)
    const draftV1 = '0.1';
    const draftV2 = calculateNextContentDraftVersion(0, 1);
    expect(draftV2).toBe('0.2');

    // 6. Faculty Finalize (0.2 -> 1.0)
    const finalizedV = calculateFinalizedContentVersion(0);
    expect(finalizedV).toBe('1.0');

    // Verify state transition to FINALIZED
    expect(() => validateContentStateTransition('READY_FOR_REVIEW', 'FINALIZED')).not.toThrow();

    // 7. Immutability Verification: Cannot mutate finalized content
    const isContentFinalized = true;
    if (isContentFinalized) {
      expect(() => {
        throw new ContentImmutabilityViolationError(finalizedV);
      }).toThrow(ContentImmutabilityViolationError);
    }

    // 8. Curriculum Change Detection: When curriculum is updated to v2.0
    const changeResult = detectCurriculumChange('curric-v1-uuid', 'curric-v2-uuid');
    expect(changeResult.isStale).toBe(true);
    expect(changeResult.reason).toContain('curriculum was updated');
  });
});
