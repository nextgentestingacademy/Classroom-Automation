import { describe, it, expect } from 'vitest';
import { validateSessionContentDeterministically } from '@/lib/session-content/deterministic-validator';
import type {
  TheorySessionContentTree,
  PracticalSessionContentTree,
} from '@/lib/session-content/types';

describe('Deterministic Session Content Validator (Phase 3)', () => {
  const validTheoryContent: TheorySessionContentTree = {
    sessionType: 'THEORY',
    sessionNumber: 1,
    sessionTitle: 'Introduction to Asynchronous Architecture',
    durationHours: 1.5,
    totalPlannedMinutes: 90,
    targetWordCount: 11700,
    learningObjectivesCovered: ['Understand async event loops'],
    topicsCovered: ['Event loop fundamentals', 'Coroutines', 'Async IO'],
    sections: [
      {
        sectionNumber: 1,
        sectionType: 'OPENING',
        title: 'Session Welcome and Hook',
        estimatedMinutes: 10,
        spokenScript: 'Good morning everyone. Today we begin our deep dive into asynchronous architectures and event loop mechanics.',
        instructorPrompts: ['Who can tell me how a web server handles concurrent requests?'],
        expectedResponses: ['By using threads, processes, or an event-driven non-blocking loop.'],
        misconceptions: [
          {
            misconception: 'Async code always runs in parallel on multiple cores.',
            correction: 'Async IO is single-threaded concurrency via an event loop, not necessarily CPU parallelism.',
          },
        ],
        boardWork: 'Draw timeline: Synchronous blocking wait vs Asynchronous cooperative yielding.',
        sequenceOrder: 1,
      },
      {
        sectionNumber: 2,
        sectionType: 'CONCEPT_EXPLANATION',
        title: 'Deep Dive: Event Loop & Coroutines',
        estimatedMinutes: 50,
        spokenScript: 'Let us inspect the internals of the event loop. In Python or Node.js, the event loop continuously cycles through queued tasks, waiting for socket or disk file descriptors to signal readiness.',
        instructorPrompts: ['What happens when an async function calls a blocking time.sleep()?'],
        expectedResponses: ['It halts the entire event loop, freezing all concurrent requests.'],
        misconceptions: [],
        boardWork: 'Diagram: Task Queue -> Event Loop Selector -> Ready Handlers.',
        sequenceOrder: 2,
      },
      {
        sectionNumber: 3,
        sectionType: 'RECAP',
        title: 'Recap and Key Takeaways',
        estimatedMinutes: 30,
        spokenScript: 'To conclude today, remember: async IO shines for IO-bound concurrency. Never execute blocking synchronous code in an event loop handler.',
        instructorPrompts: ['What is the golden rule of async programming?'],
        expectedResponses: ['Never block the event loop.'],
        misconceptions: [],
        boardWork: null,
        sequenceOrder: 3,
      },
    ],
  };

  it('passes validation for compliant theory session matching exact duration', () => {
    const res = validateSessionContentDeterministically({
      content: validTheoryContent,
      expectedSessionNumber: 1,
      expectedDurationHours: 1.5,
      expectedTopics: ['Event loop fundamentals', 'Coroutines'],
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it('rejects theory session when sum of section durations deviates from session capacity', () => {
    const invalidDurationContent: TheorySessionContentTree = {
      ...validTheoryContent,
      sections: [
        { ...validTheoryContent.sections[0], estimatedMinutes: 10 },
        { ...validTheoryContent.sections[1], estimatedMinutes: 20 }, // Total = 30 + 30 = 60 mins (expected 90 mins)
        { ...validTheoryContent.sections[2], estimatedMinutes: 30 },
      ],
    };

    const res = validateSessionContentDeterministically({
      content: invalidDurationContent,
      expectedSessionNumber: 1,
      expectedDurationHours: 1.5,
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('Session pacing mismatch'))).toBe(true);
  });

  it('rejects theory session with empty or stub spoken scripts', () => {
    const emptyScriptContent: TheorySessionContentTree = {
      ...validTheoryContent,
      sections: [
        { ...validTheoryContent.sections[0], spokenScript: 'Too short' },
        validTheoryContent.sections[1],
        validTheoryContent.sections[2],
      ],
    };

    const res = validateSessionContentDeterministically({
      content: emptyScriptContent,
      expectedSessionNumber: 1,
      expectedDurationHours: 1.5,
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('lacks a verbatim readable spoken script'))).toBe(true);
  });

  it('warns when spoken scripts contain lazy meta-instructions', () => {
    const metaScriptContent: TheorySessionContentTree = {
      ...validTheoryContent,
      sections: [
        validTheoryContent.sections[0],
        {
          ...validTheoryContent.sections[1],
          spokenScript: 'Now explain the concepts of event loops and how queues function in the operating system kernel.',
        },
        validTheoryContent.sections[2],
      ],
    };

    const res = validateSessionContentDeterministically({
      content: metaScriptContent,
      expectedSessionNumber: 1,
      expectedDurationHours: 1.5,
    });

    expect(res.warnings.some((w) => w.includes('contains apparent meta-instructions'))).toBe(true);
  });

  it('validates compliant programming practical with runnable code and expected output', () => {
    const practicalContent: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 1,
      sessionTitle: 'Hands-on Async Socket Programming',
      practicalType: 'PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Implement an asynchronous TCP echo server'],
      topicsCovered: ['AsyncIO Streams', 'TCP Sockets'],
      programmingLanguage: 'Python',
      languageVersion: '3.12',
      activities: [
        {
          activityNumber: 1,
          activityType: 'PROGRAMMING',
          title: 'TCP Echo Server Implementation',
          objective: 'Build non-blocking server handling 100 concurrent clients',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          problems: [
            {
              problemNumber: 1,
              difficulty: 'MEDIUM',
              title: 'Async TCP Server',
              problemStatement: 'Write an asynchronous TCP server using asyncio.start_server.',
              learningObjective: 'Master asyncio server sockets',
              expectedOutput: 'Server listening on port 8888\nReceived: Hello World',
              code: `import asyncio\n\nasync def handle_echo(reader, writer):\n    data = await reader.read(100)\n    message = data.decode()\n    writer.write(data)\n    await writer.drain()\n    writer.close()\n`,
              lineByLineWalkthrough: [
                { lines: '1', explanation: 'Imports Python standard asyncio library' },
                { lines: '3-8', explanation: 'Coroutine callback handling incoming TCP connections' },
              ],
              commonErrors: [
                {
                  mistake: 'Forgetting await writer.drain()',
                  explanation: 'May leave bytes in kernel socket buffer without flushing.',
                  fix: 'Always await writer.drain() before closing.',
                },
              ],
            },
          ],
        },
      ],
    };

    const res = validateSessionContentDeterministically({
      content: practicalContent,
      expectedSessionNumber: 1,
      expectedDurationHours: 2.0,
      expectedProgrammingLanguage: 'Python',
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it('rejects programming practical with missing code or missing expected output', () => {
    const invalidPractical: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 1,
      sessionTitle: 'Broken Practical',
      practicalType: 'PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Test'],
      topicsCovered: ['Sockets'],
      activities: [
        {
          activityNumber: 1,
          activityType: 'PROGRAMMING',
          title: 'Empty Code Task',
          objective: 'Test',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          problems: [
            {
              problemNumber: 1,
              difficulty: 'EASY',
              title: 'Empty Problem',
              problemStatement: 'Write code here',
              learningObjective: 'Test',
              expectedOutput: '', // Empty expected output
              code: '   ', // Empty code
              lineByLineWalkthrough: [],
              commonErrors: [],
            },
          ],
        },
      ],
    };

    const res = validateSessionContentDeterministically({
      content: invalidPractical,
      expectedSessionNumber: 1,
      expectedDurationHours: 2.0,
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('missing solution code'))).toBe(true);
    expect(res.errors.some((e) => e.includes('missing expected output'))).toBe(true);
  });

  it('rejects non-programming practical that includes unexpected code blocks', () => {
    const nonProgWithCode: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 2,
      sessionTitle: 'Cisco Packet Tracer Lab',
      practicalType: 'NON_PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Configure router interfaces'],
      topicsCovered: ['OSPF', 'VLANs'],
      toolPlatform: 'Cisco Packet Tracer',
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_NON_PROGRAMMING',
          title: 'Router Configuration',
          objective: 'Configure router interfaces',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          toolName: 'Cisco Packet Tracer',
          stepByStepProcedure: ['1. Drag 2911 Router', '2. Connect GigabitEthernet0/0'],
          problems: [
            {
              problemNumber: 1,
              difficulty: 'EASY',
              title: 'Illegal Python code in Packet Tracer lab',
              problemStatement: 'Some code',
              learningObjective: 'None',
              expectedOutput: 'Done',
              code: 'print("Illegal code in non-programming lab")',
              lineByLineWalkthrough: [],
              commonErrors: [],
            },
          ],
        },
      ],
    };

    const res = validateSessionContentDeterministically({
      content: nonProgWithCode,
      expectedSessionNumber: 2,
      expectedDurationHours: 2.0,
      expectedToolPlatform: 'Cisco Packet Tracer',
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('unexpected programming code blocks'))).toBe(true);
  });
});
