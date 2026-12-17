import { describe, it, expect } from 'vitest';
import { validateParticipantNotesDeterministically } from '@/lib/participant-notes/deterministic-validator';
import type {
  TheoryParticipantNotesTree,
  PracticalParticipantNotesTree,
} from '@/lib/participant-notes/types';

describe('Participant Notes Deterministic Validator Unit Tests (Phase 4A)', () => {
  const validTheoryNotes: TheoryParticipantNotesTree = {
    sessionNumber: 1,
    sessionTitle: 'ACID Transactions and Concurrency Control',
    sessionType: 'THEORY',
    learningObjectives: [
      'Define the four fundamental ACID properties of relational databases.',
      'Explain isolation anomalies including dirty reads and non-repeatable reads.',
    ],
    sections: [
      {
        sectionNumber: 1,
        title: 'Atomicity and Consistency',
        summary:
          'Atomicity guarantees all-or-nothing database transactions. Consistency guarantees valid states.',
        keyConcepts: [
          {
            concept: 'Atomicity',
            definition: 'The property that requires every transaction to execute completely or abort.',
            explanation:
              'If any query within a transaction block fails, the database automatically rolls back all intermediate operations.',
            examples: ['Bank account transfer debiting Alice and crediting Bob'],
            formulas: ['T = {op_1, op_2, ..., op_n} -> Commit(T) or Abort(T)'],
          },
        ],
        boardWorkSummary: 'State machine diagram illustrating active -> partially committed -> committed vs failed -> aborted.',
        commonMisconceptions: [
          'Assuming atomicity prevents concurrent data races; atomicity only governs failure atomicity, not concurrency.',
        ],
        takeaways: [
          'Transactions must always leave the database in a valid state.',
          'Always use explicit transaction blocks for multi-step mutations.',
        ],
      },
    ],
    sessionRecap:
      'We explored how ACID properties ensure relational database integrity under high concurrent loads and crash scenarios.',
    keyTakeaways: [
      'Atomicity ensures all-or-nothing execution.',
      'Isolation levels trade off throughput against consistency anomalies.',
    ],
  };

  const validProgrammingNotes: PracticalParticipantNotesTree = {
    sessionNumber: 2,
    sessionTitle: 'Implementing Concurrency with Go Goroutines',
    sessionType: 'PRACTICAL',
    practicalType: 'PROGRAMMING',
    learningObjectives: [
      'Implement goroutines and sync.WaitGroup for concurrent task execution.',
    ],
    requiredToolsAndPlatforms: [
      {
        name: 'Go Toolchain',
        version: '1.22+',
        purpose: 'Compile and execute concurrent Go programs',
      },
    ],
    prerequisites: ['Go syntax familiarity', 'Terminal CLI basics'],
    setupInstructions: [
      'Initialize go module: go mod init concurrency-lab',
      'Verify installation: go version',
    ],
    activities: [
      {
        activityNumber: 1,
        title: 'Concurrent Worker Pool with sync.WaitGroup',
        activityType: 'PROGRAMMING',
        stepByStepProcedure: [
          'Instantiate a sync.WaitGroup pointer in main().',
          'Increment WaitGroup counter by calling wg.Add(1) before launching goroutine.',
          'Pass wg to worker and call defer wg.Done().',
          'Call wg.Wait() in main thread to block until all workers finish.',
        ],
        commandsOrCode: [
          {
            description: 'Safe Goroutine Synchronization with WaitGroup',
            codeOrCommand: `package main\nimport (\n\t"fmt"\n\t"sync"\n)\nfunc main() {\n\tvar wg sync.WaitGroup\n\twg.Add(1)\n\tgo func() {\n\t\tdefer wg.Done()\n\t\tfmt.Println("Worker completed")\n\t}()\n\twg.Wait()\n}`,
            languageOrTool: 'Go',
            expectedOutput: 'Worker completed',
          },
        ],
        verificationChecklist: [
          'Program terminates cleanly without deadlocks',
          'Stdout matches "Worker completed"',
        ],
        troubleshootingTips: [
          'If deadlock occurs, ensure wg.Done() is called on all code paths using defer.',
        ],
      },
    ],
    keyTakeaways: [
      'Always call wg.Add before launching goroutines.',
      'Always use defer wg.Done() to guarantee decrement.',
    ],
  };

  it('passes validation for clean, publication-ready theory participant notes', () => {
    const result = validateParticipantNotesDeterministically({
      notes: validTheoryNotes,
      expectedSessionNumber: 1,
      expectedSessionTitle: 'ACID Transactions and Concurrency Control',
      expectedTopics: ['Atomicity', 'Consistency'],
      expectedLearningObjectives: validTheoryNotes.learningObjectives,
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('passes validation for clean, runnable programming practical notes', () => {
    const result = validateParticipantNotesDeterministically({
      notes: validProgrammingNotes,
      expectedSessionNumber: 2,
      expectedSessionTitle: 'Implementing Concurrency with Go Goroutines',
      expectedTopics: ['Goroutines', 'WaitGroup'],
      expectedLearningObjectives: validProgrammingNotes.learningObjectives,
      practicalType: 'PROGRAMMING',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('strictly rejects participant notes containing faculty presentation markers', () => {
    const contaminatedNotes: TheoryParticipantNotesTree = JSON.parse(
      JSON.stringify(validTheoryNotes)
    );
    contaminatedNotes.sections[0].summary +=
      ' As we discuss here, [BOARD_WORK] write the ACID acronym on the board and [ASK_STUDENTS] what does A stand for?';

    const result = validateParticipantNotesDeterministically({
      notes: contaminatedNotes,
      expectedSessionNumber: 1,
      expectedTopics: ['Atomicity'],
      expectedLearningObjectives: validTheoryNotes.learningObjectives,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Forbidden faculty-only presentation marker'))).toBe(
      true
    );
  });

  it('strictly rejects notes containing unfinished placeholder tokens', () => {
    const placeholderNotes: PracticalParticipantNotesTree = JSON.parse(
      JSON.stringify(validProgrammingNotes)
    );
    placeholderNotes.activities[0].commandsOrCode[0].codeOrCommand =
      'func main() { // TODO: implement your code here }';

    const result = validateParticipantNotesDeterministically({
      notes: placeholderNotes,
      expectedSessionNumber: 2,
      expectedTopics: ['Goroutines'],
      expectedLearningObjectives: validProgrammingNotes.learningObjectives,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Unfinished placeholder text detected'))).toBe(
      true
    );
  });

  it('detects session number mismatches and empty titles', () => {
    const corruptedNotes = {
      ...validTheoryNotes,
      sessionNumber: 99,
      sessionTitle: '',
    };

    const result = validateParticipantNotesDeterministically({
      notes: corruptedNotes,
      expectedSessionNumber: 1,
      expectedTopics: [],
      expectedLearningObjectives: validTheoryNotes.learningObjectives,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Session number mismatch'))).toBe(true);
    expect(result.errors.some((e) => e.includes('Session title is missing or empty'))).toBe(true);
  });

  it('validates mixed practical notes requiring both tool and programming activities', () => {
    const mixedNotesWithoutCode: PracticalParticipantNotesTree = {
      sessionNumber: 3,
      sessionTitle: 'Mixed Hardware Simulator and Embedded C Lab',
      sessionType: 'PRACTICAL',
      practicalType: 'MIXED',
      learningObjectives: ['Simulate circuit and write firmware'],
      requiredToolsAndPlatforms: [
        { name: 'SimulIDE', version: '1.0', purpose: 'Circuit Simulator' },
      ],
      setupInstructions: ['Open simulator'],
      activities: [
        {
          activityNumber: 1,
          title: 'Circuit Wiring in Simulator',
          activityType: 'TOOL_NON_PROGRAMMING',
          stepByStepProcedure: ['Connect virtual resistor'],
          commandsOrCode: [
            {
              description: 'Place components',
              codeOrCommand: 'Wire Pin 13 to LED Anode',
              languageOrTool: 'Simulator GUI',
              expectedOutput: 'Connected indicator turns green',
            },
          ],
          verificationChecklist: ['LED connected'],
          troubleshootingTips: ['Check polarity'],
        },
      ],
      keyTakeaways: ['Simulation verified'],
    };

    const result = validateParticipantNotesDeterministically({
      notes: mixedNotesWithoutCode,
      expectedSessionNumber: 3,
      expectedTopics: ['Simulation'],
      expectedLearningObjectives: ['Simulate circuit and write firmware'],
      practicalType: 'MIXED',
    });

    expect(result.valid).toBe(false);
    expect(
      result.errors.some((e) =>
        e.includes(
          'Mixed practical notes must contain both TOOL_NON_PROGRAMMING and PROGRAMMING activities'
        )
      )
    ).toBe(true);
  });
});
