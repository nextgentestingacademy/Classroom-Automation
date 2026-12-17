import { describe, it, expect } from 'vitest';
import { SelectiveRegenerationEngine } from '@/lib/curriculum/selective-regeneration-engine';
import type { CurriculumSessionItem } from '@/lib/curriculum/types';

describe('Adversarial 12-Input & 7-Subject Matrix Verification', () => {
  const baseSession: CurriculumSessionItem = {
    sessionNumber: 1,
    title: 'Introduction to Programming and C Language',
    sessionType: 'THEORY',
    durationHours: 1.5,
    sequenceOrder: 1,
    prerequisites: [],
    learningObjectives: ['Understand C structure', 'Write first program'],
    topics: [
      {
        topicNumber: 1,
        title: 'C Basics',
        description: 'Core syntax and main function.',
        sequenceOrder: 1,
        subtopics: [{ title: 'Main function and return', sequence: 1 }],
      },
    ],
  };

  const inputs = [
    'tretererert',
    'Trtfdsdf',
    'xyzabc123',
    'SQL joins',
    'pointer arithmetic in C',
    'French nasal vowels',
    'Add another topic',
    'Make this beginner friendly',
    'Add examples',
    'Add practical exercises',
    'Add beginner-level exercises covering variables, data types and arithmetic operators in C.',
    'Add another topic explaining how to capture panoramic scenes, including camera movement, overlapping frames and image stitching.',
  ];

  it('evaluates all 12 inputs against Art of Programming using C', () => {
    const results = inputs.map((instruction) => {
      const res = SelectiveRegenerationEngine.regenerateSession({
        instruction,
        subjectName: 'Art of Programming using C',
        technologyContext: { programmingLanguage: 'C' },
        existingSession: baseSession,
      });

      return {
        instruction,
        success: res.success,
        error: res.error,
        title: res.regeneratedSession?.title,
        topics: res.regeneratedSession?.topics.map((t) => t.title),
      };
    });

    console.log('12 ADVERSARIAL INPUTS IN C RESULTS:');
    console.log(JSON.stringify(results, null, 2));

    // 1. tretererert -> REJECTED
    expect(results[0].success).toBe(false);
    expect(results[0].error).toContain('does not contain meaningful subject-relevant content');

    // 2. Trtfdsdf -> REJECTED
    expect(results[1].success).toBe(false);
    expect(results[1].error).toContain('does not contain meaningful subject-relevant content');

    // 3. xyzabc123 -> REJECTED
    expect(results[2].success).toBe(false);
    expect(results[2].error).toContain('does not contain meaningful subject-relevant content');

    // 4. SQL joins -> REJECTED (Database term outside C scope)
    expect(results[3].success).toBe(false);
    expect(results[3].error).toContain('outside the scope of Art of Programming using C');

    // 5. pointer arithmetic in C -> ACCEPTED with genuine pointer arithmetic topics
    expect(results[4].success).toBe(true);
    expect(results[4].title?.toLowerCase()).toContain('pointer');
    expect(results[4].topics?.[0].toLowerCase()).toContain('pointer');

    // 6. French nasal vowels -> REJECTED (Language term outside C scope)
    expect(results[5].success).toBe(false);
    expect(results[5].error).toContain('outside the scope of Art of Programming using C');

    // 7. Add another topic -> REJECTED (Lacks topic name)
    expect(results[6].success).toBe(false);
    expect(results[6].error).toContain('Please specify the topic or concept to add');

    // 8. Make this beginner friendly -> ACCEPTED with beginner-friendly walkthroughs
    expect(results[7].success).toBe(true);
    expect(results[7].topics?.[0]).toContain('Beginner Pacing');

    // 9. Add examples -> ACCEPTED with worked examples
    expect(results[8].success).toBe(true);
    expect(results[8].topics?.[0]).toContain('Worked Examples');

    // 10. Add practical exercises -> ACCEPTED with hands-on exercises
    expect(results[9].success).toBe(true);
    expect(results[9].topics?.[0]).toContain('Practical Exercises');

    // 11. Add beginner-level exercises covering variables, data types and arithmetic operators in C. -> ACCEPTED
    expect(results[10].success).toBe(true);
    expect(results[10].title?.toLowerCase()).toContain('variables');
    expect(results[10].topics?.[0].toLowerCase()).toContain('variable');
    expect(results[10].topics?.[1].toLowerCase()).toContain('arithmetic');

    // 12. Panoramic photography in C -> REJECTED (Photography outside C scope)
    expect(results[11].success).toBe(false);
    expect(results[11].error).toContain('outside the scope of Art of Programming using C');
  });

  it('evaluates all 7 subjects across acceptance criteria', () => {
    const subjects = [
      { name: 'Art of Programming using C', validReq: 'Add beginner-level exercises covering variables, data types and arithmetic operators in C.' },
      { name: 'Software Testing & Quality Assurance', validReq: 'Focus specifically on boundary value analysis and equivalence class partitioning with realistic test cases' },
      { name: 'Digital Photography', validReq: 'Add another topic explaining how to capture panoramic scenes, including camera movement, overlapping frames and image stitching.' },
      { name: 'French for Beginners', validReq: 'Focus specifically on French greetings, polite inquiries, phonetics, and the difference between formal vous and informal tu' },
      { name: 'Data Structures & Algorithms using Java', validReq: 'Focus on Binary Search Trees, node insertion, search, and depth-first/breadth-first tree traversals in Java' },
      { name: 'Computer Networks and Protocols', validReq: 'Teach Subnetting, IPv4 Address Classes and Variable Length Subnet Masking (VLSM)' },
      { name: 'Principles of Macroeconomics', validReq: 'Teach Fiscal Policy, Keynesian Multiplier and Government Deficits' },
    ];

    for (const s of subjects) {
      // A. Valid regeneration
      const validRes = SelectiveRegenerationEngine.regenerateSession({
        instruction: s.validReq,
        subjectName: s.name,
        existingSession: baseSession,
      });
      expect(validRes.success).toBe(true);
      expect(validRes.regeneratedSession).not.toBeNull();

      // Invariants
      expect(validRes.regeneratedSession?.sessionNumber).toBe(1);
      expect(validRes.regeneratedSession?.durationHours).toBe(1.5);
      expect(validRes.regeneratedSession?.sessionType).toBe('THEORY');

      // B. Gibberish rejection
      const gibRes = SelectiveRegenerationEngine.regenerateSession({
        instruction: 'tretererert',
        subjectName: s.name,
        existingSession: baseSession,
      });
      expect(gibRes.success).toBe(false);
      expect(gibRes.regeneratedSession).toBeNull();

      // C. Unrelated-domain rejection (French nasal vowels in non-French subjects)
      if (s.name !== 'French for Beginners') {
        const unrelatedRes = SelectiveRegenerationEngine.regenerateSession({
          instruction: 'French nasal vowels and pronunciation drills',
          subjectName: s.name,
          existingSession: baseSession,
        });
        expect(unrelatedRes.success).toBe(false);
        expect(unrelatedRes.regeneratedSession).toBeNull();
      }
    }
  });
});
