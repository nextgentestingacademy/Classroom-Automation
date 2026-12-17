import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setTestAiMockProvider, aiClient } from '@/lib/ai/client';
import { curriculumGenerationPrompt } from '@/lib/ai/prompts/curriculum-generation';
import { validateCurriculumDeterministically } from '@/lib/curriculum/deterministic-validator';
import type { StructuredCurriculumOutput } from '@/lib/curriculum/types';

describe('AI Curriculum Benchmark Fixtures (6 Canonical Archetypes)', () => {
  // Helper to build deterministic mock fixtures conforming to schema
  const buildMockCurriculum = (
    title: string,
    sessionCount: number,
    hoursPerSession: number,
    moduleNames: string[],
    topicsPerSession: string[]
  ): StructuredCurriculumOutput => {
    const totalHours = sessionCount * hoursPerSession;
    const sessionsPerMod = Math.ceil(sessionCount / moduleNames.length);

    return {
      courseTitle: title,
      totalHours,
      courseLearningOutcomes: [
        {
          outcomeCode: 'CLO-1',
          description: `Attain professional competency in ${title}.`,
          bloomLevel: 'APPLY',
        },
      ],
      modules: moduleNames.map((modName, mIdx) => {
        const startSession = mIdx * sessionsPerMod + 1;
        const count = Math.min(sessionsPerMod, Math.max(1, sessionCount - mIdx * sessionsPerMod));
        const sessions = Array.from({ length: count }, (_, sIdx) => {
          const sNum = startSession + sIdx;
          return {
            sessionNumber: sNum,
            title: `${modName}: Session ${sNum}`,
            durationHours: hoursPerSession,
            sequenceOrder: sNum,
            prerequisites: sNum > 1 ? [`Session ${sNum - 1}`] : [],
            learningObjectives: [`Master concepts of ${modName} in Session ${sNum}`],
            keyTopics: [
              {
                topicNumber: 1,
                title: topicsPerSession[sIdx % topicsPerSession.length] || 'Core Subject Matter',
                sequenceOrder: 1,
                subtopics: [{ title: 'Hands-on exploration', sequence: 1 }],
              },
            ],
          };
        });

        return {
          moduleNumber: mIdx + 1,
          moduleTitle: modName,
          moduleDescription: `Module covering ${modName}`,
          estimatedHours: sessions.length * hoursPerSession,
          sessions,
        };
      }),
    };
  };

  afterEach(() => {
    setTestAiMockProvider(null);
  });

  // Archetype 1: Programming Subject
  it('Benchmark 1: Programming Subject (Backend Web Services with Python & FastAPI)', async () => {
    const sessionCount = 15;
    const hoursPerSession = 1.5;

    setTestAiMockProvider(async () =>
      buildMockCurriculum(
        'Backend Web Services with Python & FastAPI',
        sessionCount,
        hoursPerSession,
        ['FastAPI Core & Pydantic', 'Async DB with SQLAlchemy', 'Authentication & OAuth2'],
        ['Pydantic Schema Validation', 'Dependency Injection', 'JWT Tokens']
      )
    );

    const result = await aiClient.executePrompt(curriculumGenerationPrompt, {
      subjectName: 'Backend Web Services with Python & FastAPI',
      subjectCode: 'CS-405',
      trackType: 'THEORY',
      sessionCount,
      hoursPerSession,
      totalHours: sessionCount * hoursPerSession,
      programmingLanguage: 'Python',
      languageVersion: '3.12',
      frameworkLibrary: 'FastAPI',
    });

    expect(result.data.courseTitle).toContain('Python');
    const det = validateCurriculumDeterministically({
      curriculum: {
        ...result.data,
        trackType: 'THEORY',
        totalSessions: sessionCount,
        hoursPerSession,
        modules: result.data.modules.map((m) => ({
          ...m,
          title: m.moduleTitle,
          sequenceOrder: m.moduleNumber,
          sessions: m.sessions.map((s) => ({
            ...s,
            sessionType: 'THEORY',
            topics: s.keyTopics,
          })),
        })),
        courseLearningOutcomes: result.data.courseLearningOutcomes.map((clo, i) => ({
          ...clo,
          sequenceOrder: i + 1,
        })),
      },
      expectedSessionCount: sessionCount,
      expectedHoursPerSession: hoursPerSession,
      expectedTotalHours: sessionCount * hoursPerSession,
      trackType: 'THEORY',
    });

    expect(det.valid).toBe(true);
  });

  // Archetype 2: Database Subject
  it('Benchmark 2: Database Subject (PostgreSQL Relational Engineering)', async () => {
    const sessionCount = 12;
    const hoursPerSession = 2.0;

    setTestAiMockProvider(async () =>
      buildMockCurriculum(
        'PostgreSQL Relational Engineering',
        sessionCount,
        hoursPerSession,
        ['Relational Algebra & Normalization', 'Indexing & Query Optimization', 'Transactions & WAL'],
        ['B-Tree Index Anatomy', 'EXPLAIN ANALYZE', 'Isolation Levels']
      )
    );

    const result = await aiClient.executePrompt(curriculumGenerationPrompt, {
      subjectName: 'PostgreSQL Relational Engineering',
      subjectCode: 'DB-301',
      trackType: 'THEORY',
      sessionCount,
      hoursPerSession,
      totalHours: sessionCount * hoursPerSession,
    });

    expect(result.data.modules.length).toBeGreaterThanOrEqual(3);
  });

  // Archetype 3: Non-Programming Practical Subject
  it('Benchmark 3: Non-Programming Practical Subject (Computer Networks Lab with Cisco Packet Tracer)', async () => {
    const sessionCount = 10;
    const hoursPerSession = 2.0;

    setTestAiMockProvider(async () =>
      buildMockCurriculum(
        'Computer Networks Lab',
        sessionCount,
        hoursPerSession,
        ['VLANs & Trunking', 'OSPF Routing', 'ACL Security'],
        ['Packet Tracer Router Setup', 'Switchport Trunk Configuration', 'Wildcard Masking']
      )
    );

    const result = await aiClient.executePrompt(curriculumGenerationPrompt, {
      subjectName: 'Computer Networks Lab',
      subjectCode: 'NET-202',
      trackType: 'PRACTICAL',
      sessionCount,
      hoursPerSession,
      totalHours: sessionCount * hoursPerSession,
      practicalAssessmentType: 'NON_PROGRAMMING',
      toolPlatform: 'Cisco Packet Tracer',
      toolVersion: '8.2',
    });

    expect(result.data.courseTitle).toContain('Computer Networks Lab');
  });

  // Archetype 4: Mixed Practical Subject
  it('Benchmark 4: Mixed Practical Subject (Embedded IoT with Arduino C++ & Proteus)', async () => {
    const sessionCount = 8;
    const hoursPerSession = 2.0;

    setTestAiMockProvider(async () =>
      buildMockCurriculum(
        'Embedded IoT Lab',
        sessionCount,
        hoursPerSession,
        ['GPIO & Interrupts', 'SPI & I2C Bus Communication', 'Cloud Telemetry'],
        ['Proteus Schematic Wireup', 'UART Transceiver Code', 'MQTT Payload Parsing']
      )
    );

    const result = await aiClient.executePrompt(curriculumGenerationPrompt, {
      subjectName: 'Embedded IoT Lab',
      subjectCode: 'IOT-301',
      trackType: 'PRACTICAL',
      sessionCount,
      hoursPerSession,
      totalHours: sessionCount * hoursPerSession,
      practicalAssessmentType: 'MIXED',
      toolPlatform: 'Proteus Design Suite',
      programmingLanguage: 'C++',
      languageVersion: 'Embedded C++17',
    });

    expect(result.data.totalHours).toBe(16.0);
  });

  // Archetype 5: Theory-Only Subject
  it('Benchmark 5: Theory-Only Subject (Discrete Mathematics & Graph Theory)', async () => {
    const sessionCount = 20;
    const hoursPerSession = 1.0;

    setTestAiMockProvider(async () =>
      buildMockCurriculum(
        'Discrete Mathematics',
        sessionCount,
        hoursPerSession,
        ['Propositional Logic', 'Combinatorics', 'Graph Theory', 'Number Theory'],
        ['Truth Tables & Proofs', 'Pigeonhole Principle', 'Eulerian Circuits', 'Modular Arithmetic']
      )
    );

    const result = await aiClient.executePrompt(curriculumGenerationPrompt, {
      subjectName: 'Discrete Mathematics',
      subjectCode: 'MATH-201',
      trackType: 'THEORY',
      sessionCount,
      hoursPerSession,
      totalHours: sessionCount * hoursPerSession,
    });

    expect(result.data.totalHours).toBe(20.0);
  });

  // Archetype 6: Practical-Only Subject
  it('Benchmark 6: Practical-Only Subject (Data Structures & Algorithms Laboratory)', async () => {
    const sessionCount = 14;
    const hoursPerSession = 2.0;

    setTestAiMockProvider(async () =>
      buildMockCurriculum(
        'Data Structures Laboratory',
        sessionCount,
        hoursPerSession,
        ['Linear Structures Lab', 'Tree & Heap Lab', 'Graph Algorithms Lab'],
        ['Linked List Reversal', 'AVL Balancing', 'Dijkstra Implementation']
      )
    );

    const result = await aiClient.executePrompt(curriculumGenerationPrompt, {
      subjectName: 'Data Structures Laboratory',
      subjectCode: 'CS-202L',
      trackType: 'PRACTICAL',
      sessionCount,
      hoursPerSession,
      totalHours: sessionCount * hoursPerSession,
      practicalAssessmentType: 'PROGRAMMING',
      programmingLanguage: 'Java',
      languageVersion: '21-LTS',
    });

    expect(result.data.totalHours).toBe(28.0);
  });
});
