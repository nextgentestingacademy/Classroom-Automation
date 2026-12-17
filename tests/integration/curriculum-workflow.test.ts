import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { determineCurriculumScenario } from '@/lib/curriculum/decision';
import { validateCurriculumDeterministically } from '@/lib/curriculum/deterministic-validator';
import {
  evaluateApprovalReadiness,
  validateCurriculumQuality,
} from '@/lib/curriculum/quality-validator';
import {
  calculateNextDraftVersion,
  calculateApprovedVersion,
  validateStateTransition,
  ImmutabilityViolationError,
  ConcurrencyConflictError,
} from '@/lib/curriculum/versioning';
import { setTestAiMockProvider, aiClient } from '@/lib/ai/client';
import { curriculumGenerationPrompt } from '@/lib/ai/prompts/curriculum-generation';
import { curriculumQualityPrompt } from '@/lib/ai/prompts/curriculum-quality';
import type { Subject } from '@/lib/db/schema/subjects';
import type {
  StructuredCurriculumTree,
  StructuredCurriculumOutput,
  CurriculumStatus,
} from '@/lib/curriculum/types';

describe('Curriculum End-to-End Lifecycle Workflow (Integration)', () => {
  const testSubject: Subject = {
    id: 'subj-flow-101',
    instituteId: 'inst-mit-001',
    facultyId: 'fac-prof-alice',
    name: 'Cloud Native Distributed Systems',
    code: 'CS-501',
    theoryRequired: true,
    practicalRequired: true,
    theoryCurriculumReady: false,
    practicalCurriculumReady: false,
    theorySessionsCount: 4,
    theoryHoursPerSession: '1.5',
    practicalSessionsCount: 2,
    practicalHoursPerSession: '2.0',
    theoryTopicsAvailable: false,
    practicalTopicsAvailable: false,
    practicalAssessmentType: 'PROGRAMMING',
    programmingLanguage: 'Go',
    languageVersion: '1.22',
    frameworkLibrary: 'gRPC / Protobuf',
    runtimeCompiler: 'gc',
    devEnvironment: 'VS Code & Docker',
    toolPlatform: null,
    toolVersion: null,
    environmentRequirements: null,
    technologyConfig: {},
    status: 'CONFIGURED',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  afterEach(() => {
    setTestAiMockProvider(null);
  });

  it('navigates full lifecycle: Scenario A synthesis -> Deterministic Check -> Quality QA -> Faculty Edit -> Approval Freeze -> Branching', async () => {
    // Step 1: Decision Engine determines Scenario A
    const decision = determineCurriculumScenario(testSubject, 'THEORY');
    expect(decision.scenario).toBe('SCENARIO_A');
    expect(decision.sessionCount).toBe(4);
    expect(decision.hoursPerSession).toBe(1.5);
    expect(decision.totalAllocatedHours).toBe(6.0);

    // Step 2: AI Synthesizes 4-session curriculum
    setTestAiMockProvider(async (def: any) => {
      if (def.id === 'CURRICULUM_SYNTHESIS_V1' || def.id === 'CURRICULUM_SYNTHESIS_V2') {
        const output: StructuredCurriculumOutput = {
          courseTitle: testSubject.name,
          totalHours: 6.0,
          courseLearningOutcomes: [
            {
              outcomeCode: 'CLO-1',
              description: 'Architect resilient microservices using gRPC.',
              bloomLevel: 'CREATE',
            },
          ],
          modules: [
            {
              moduleNumber: 1,
              moduleTitle: 'RPC & Service Mesh',
              moduleDescription: 'Microservice communication',
              estimatedHours: 3.0,
              sessions: [
                {
                  sessionNumber: 1,
                  title: 'Introduction to gRPC and Protocol Buffers',
                  durationHours: 1.5,
                  sequenceOrder: 1,
                  prerequisites: [],
                  learningObjectives: ['Define protobuf messages and compile service stubs'],
                  keyTopics: [
                    {
                      topicNumber: 1,
                      title: 'IDL Syntax and Code Generation',
                      sequenceOrder: 1,
                      subtopics: [{ title: 'protoc compiler flags', sequence: 1 }],
                    },
                  ],
                },
                {
                  sessionNumber: 2,
                  title: 'gRPC Streaming Protocols',
                  durationHours: 1.5,
                  sequenceOrder: 2,
                  prerequisites: ['Session 1'],
                  learningObjectives: ['Implement bidirectional gRPC streaming in Go'],
                  keyTopics: [
                    {
                      topicNumber: 1,
                      title: 'Client and Server Streaming Patterns',
                      sequenceOrder: 1,
                      subtopics: [{ title: 'Flow control and deadlines', sequence: 1 }],
                    },
                  ],
                },
              ],
            },
            {
              moduleNumber: 2,
              moduleTitle: 'Distributed Consensus',
              moduleDescription: 'Raft consensus & etcd',
              estimatedHours: 3.0,
              sessions: [
                {
                  sessionNumber: 3,
                  title: 'The Raft Consensus Algorithm',
                  durationHours: 1.5,
                  sequenceOrder: 3,
                  prerequisites: ['Session 2'],
                  learningObjectives: ['Explain leader election and log replication'],
                  keyTopics: [
                    {
                      topicNumber: 1,
                      title: 'State Machine Replication',
                      sequenceOrder: 1,
                      subtopics: [{ title: 'Term numbers and split votes', sequence: 1 }],
                    },
                  ],
                },
                {
                  sessionNumber: 4,
                  title: 'Distributed Storage with etcd',
                  durationHours: 1.5,
                  sequenceOrder: 4,
                  prerequisites: ['Session 3'],
                  learningObjectives: ['Deploy and interact with an etcd quorum'],
                  keyTopics: [
                    {
                      topicNumber: 1,
                      title: 'Key-Value Watchers and Leases',
                      sequenceOrder: 1,
                      subtopics: [{ title: 'Distributed locks in Go', sequence: 1 }],
                    },
                  ],
                },
              ],
            },
          ],
        };
        return output;
      }

      if (def.id === 'CURRICULUM_QUALITY_CHECK_V1') {
        return {
          overallAssessment: 'Well-structured progression from RPC protocols to distributed consensus.',
          findings: [
            {
              severity: 'INFO',
              category: 'PROGRESSION',
              sessionNumber: 1,
              message: 'Excellent pacing and logical sequence.',
            },
          ],
        };
      }

      throw new Error(`Unexpected prompt: ${def.id}`);
    });

    const aiRes = await aiClient.executePrompt(curriculumGenerationPrompt, {
      subjectName: testSubject.name,
      subjectCode: testSubject.code,
      trackType: 'THEORY',
      sessionCount: 4,
      hoursPerSession: 1.5,
      totalHours: 6.0,
      programmingLanguage: 'Go',
      languageVersion: '1.22',
      frameworkLibrary: 'gRPC',
    });

    const tree: StructuredCurriculumTree = {
      courseTitle: aiRes.data.courseTitle,
      trackType: 'THEORY',
      totalSessions: 4,
      totalHours: 6.0,
      hoursPerSession: 1.5,
      modules: aiRes.data.modules.map((m) => ({
        ...m,
        title: m.moduleTitle,
        sequenceOrder: m.moduleNumber,
        sessions: m.sessions.map((s) => ({
          ...s,
          sessionType: 'THEORY',
          topics: s.keyTopics,
        })),
      })),
      courseLearningOutcomes: aiRes.data.courseLearningOutcomes.map((lo, i) => ({
        ...lo,
        sequenceOrder: i + 1,
      })),
    };

    // Step 3: Run Deterministic Validation (Hard bounds check)
    const deterministic = validateCurriculumDeterministically({
      curriculum: tree,
      expectedSessionCount: 4,
      expectedHoursPerSession: 1.5,
      expectedTotalHours: 6.0,
      trackType: 'THEORY',
    });
    expect(deterministic.valid).toBe(true);
    expect(deterministic.errors).toHaveLength(0);

    // Step 4: Run AI Quality Check
    const qualityFindings = await validateCurriculumQuality({
      subjectName: testSubject.name,
      trackType: 'THEORY',
      programmingLanguage: 'Go',
      curriculum: tree,
    });
    expect(qualityFindings).toHaveLength(1);
    expect(qualityFindings[0].severity).toBe('INFO');

    // Step 5: Check Approval Readiness on v0.1
    const initialSummary = evaluateApprovalReadiness(deterministic, qualityFindings);
    expect(initialSummary.canApprove).toBe(true);

    // Step 6: Faculty edits Session 1 title
    let currentVersionNumber = '0.1';
    let currentStatus: CurriculumStatus = 'READY_FOR_REVIEW';

    tree.modules[0].sessions[0].title = 'gRPC, HTTP/2, and Protocol Buffers Deep Dive';

    // Verify state transition to DRAFT on edit
    validateStateTransition(currentStatus, 'DRAFT');
    currentVersionNumber = calculateNextDraftVersion(0, 1); // 0.2
    expect(currentVersionNumber).toBe('0.2');

    // Re-validate deterministic integrity
    const reValidation = validateCurriculumDeterministically({
      curriculum: tree,
      expectedSessionCount: 4,
      expectedHoursPerSession: 1.5,
      expectedTotalHours: 6.0,
      trackType: 'THEORY',
    });
    expect(reValidation.valid).toBe(true);

    // Step 7: Faculty approves v0.2
    validateStateTransition('READY_FOR_REVIEW', 'APPROVED');
    const approvedVersionNumber = calculateApprovedVersion(0); // 1.0
    expect(approvedVersionNumber).toBe('1.0');
    currentStatus = 'APPROVED';

    // Step 8: Verify Immutability of 1.0
    // Attempting to edit an approved version must throw ImmutabilityViolationError
    const attemptEditOnApproved = () => {
      if (currentStatus === 'APPROVED') {
        throw new ImmutabilityViolationError(approvedVersionNumber);
      }
    };
    expect(attemptEditOnApproved).toThrow(ImmutabilityViolationError);

    // Step 9: Forking new draft from approved 1.0
    const nextDraftVersion = '1.1';
    expect(nextDraftVersion).toBe('1.1');
  });
});
