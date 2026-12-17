import { describe, it, expect } from 'vitest';
import { SelectiveRegenerationEngine } from '@/lib/curriculum/selective-regeneration-engine';
import type { CurriculumSessionItem } from '@/lib/curriculum/types';

describe('Universal Subject-Aware Selective Regeneration Engine', () => {
  const baseSession: CurriculumSessionItem = {
    sessionNumber: 3,
    title: 'Original Session Title',
    sessionType: 'THEORY',
    durationHours: 1.5,
    sequenceOrder: 3,
    prerequisites: ['Prior module fundamentals.'],
    learningObjectives: ['Original objective 1', 'Original objective 2'],
    topics: [
      {
        topicNumber: 1,
        title: 'Original Topic 1',
        description: 'Original topic description',
        sequenceOrder: 1,
        subtopics: [{ title: 'Original Subtopic 1', sequence: 1 }],
      },
    ],
  };

  const genericBannedTerms = [
    'applied methods',
    'core concepts',
    'implementation workflow',
    'edge cases and validation',
    'quality standards and best practices',
    'architectural invariants',
    'behavioral protocols',
  ];

  // ---------------------------------------------------------------------------
  // 1. C Programming
  // ---------------------------------------------------------------------------
  it('regenerates C Programming session with domain-authentic variables and arithmetic operators', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Focus specifically on variables, constants, fundamental data types, and arithmetic operators with beginner exercises',
      subjectName: 'Art of Programming using C',
      technologyContext: { programmingLanguage: 'C', languageVersion: 'C17' },
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(true);
    expect(result.regeneratedSession).not.toBeNull();
    const session = result.regeneratedSession!;

    // Invariants
    expect(session.sessionNumber).toBe(3);
    expect(session.sessionType).toBe('THEORY');
    expect(session.durationHours).toBe(1.5);
    expect(session.sequenceOrder).toBe(3);

    // Content authenticity
    expect(session.title.toLowerCase()).toContain('variables');
    expect(session.title.toLowerCase()).toContain('arithmetic');
    expect(session.learningObjectives.some((obj) => obj.includes('int, float, double, char'))).toBe(true);
    expect(session.learningObjectives.some((obj) => obj.toLowerCase().includes('arithmetic'))).toBe(true);

    // Topics
    expect(session.topics.length).toBeGreaterThanOrEqual(2);
    expect(session.topics[0].title.toLowerCase()).toContain('variable');
    expect(session.topics[1].title.toLowerCase()).toContain('arithmetic');

    // No generic fallback phrases
    const raw = JSON.stringify(session).toLowerCase();
    expect(raw).not.toContain('implementation workflow');
    expect(raw).not.toContain('edge cases and validation');
  });

  it('regenerates C Programming session with bitwise operators and bitmasking', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Add a deep dive into Bitwise Operations, Bitmasks, and Low-Level Memory Representation',
      subjectName: 'Art of Programming using C',
      technologyContext: { programmingLanguage: 'C' },
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(true);
    const session = result.regeneratedSession!;
    expect(session.title.toLowerCase()).toContain('bitwise');
    expect(session.topics.some((t) => t.title.toLowerCase().includes('bitwise'))).toBe(true);
    expect(session.topics.some((t) => t.title.toLowerCase().includes('bitmask'))).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // 2. Software Testing & QA
  // ---------------------------------------------------------------------------
  it('regenerates Software Testing session with Boundary Value Analysis and Equivalence Partitioning', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Focus specifically on boundary value analysis and equivalence class partitioning with realistic test cases',
      subjectName: 'Software Testing and Quality Assurance',
      department: 'Computer Science',
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(true);
    const session = result.regeneratedSession!;
    expect(session.title.toLowerCase()).toContain('boundary value analysis');
    expect(session.title.toLowerCase()).toContain('equivalence');
    expect(session.topics[0].title.toLowerCase()).toContain('boundary value analysis');
    expect(session.topics[1].title.toLowerCase()).toContain('equivalence class partitioning');

    // Invariants
    expect(session.sessionNumber).toBe(baseSession.sessionNumber);
    expect(session.durationHours).toBe(baseSession.durationHours);
  });

  // ---------------------------------------------------------------------------
  // 3. Digital Photography
  // ---------------------------------------------------------------------------
  it('regenerates Digital Photography session with panoramic capture, frame overlap, and image stitching without generic boilerplate', () => {
    const photoSession: CurriculumSessionItem = {
      ...baseSession,
      title: 'Lab 4: Landscape Photography Basics',
      sessionType: 'PRACTICAL',
    };

    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Focus specifically on panoramic capture, camera movement, frame overlap, and image stitching',
      subjectName: 'Digital Photography and Visual Arts',
      department: 'Fine Arts',
      existingSession: photoSession,
    });

    expect(result.success).toBe(true);
    const session = result.regeneratedSession!;

    // Invariants
    expect(session.sessionNumber).toBe(3);
    expect(session.sessionType).toBe('PRACTICAL');

    // Authentic photography terminology
    expect(session.title).toContain('Lab 3: Panoramic Photography');
    expect(session.topics[0].title).toContain('Panoramic In-Camera Capture & Camera Movement');
    expect(session.topics[1].title).toContain('Parallax Prevention & Multi-Frame Image Stitching');

    // Subtopics include domain-specific concepts
    const subtopicTitles = session.topics.flatMap((t) => t.subtopics.map((st) => st.title));
    expect(subtopicTitles.some((s) => s.includes('30-50%'))).toBe(true);
    expect(subtopicTitles.some((s) => s.includes('Nodal') || s.includes('Parallax'))).toBe(true);

    // CRITICAL: Absolutely NO generic fallback templates
    const raw = JSON.stringify(session).toLowerCase();
    for (const term of genericBannedTerms) {
      expect(raw).not.toContain(term);
    }
  });

  // ---------------------------------------------------------------------------
  // 4. French for Beginners
  // ---------------------------------------------------------------------------
  it('regenerates French Language session with authentic greetings and formal/informal registers', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Focus specifically on French greetings, polite inquiries, phonetics, and the difference between formal vous and informal tu',
      subjectName: 'French for Beginners',
      department: 'Foreign Languages',
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(true);
    const session = result.regeneratedSession!;

    expect(session.title).toContain('French Salutations');
    expect(session.title).toContain('Vous/Tu');
    expect(session.topics[0].title).toContain('Foundational French Greetings');
    expect(session.topics[1].title).toContain("Formal 'Vous' vs Informal 'Tu'");

    const raw = JSON.stringify(session).toLowerCase();
    for (const term of genericBannedTerms) {
      expect(raw).not.toContain(term);
    }
  });

  // ---------------------------------------------------------------------------
  // 5. Java Data Structures & Algorithms
  // ---------------------------------------------------------------------------
  it('regenerates Java DSA session with Binary Search Trees and tree traversals', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Focus on Binary Search Trees, node insertion, search, and depth-first/breadth-first tree traversals in Java',
      subjectName: 'Data Structures & Algorithms in Java',
      technologyContext: { programmingLanguage: 'Java' },
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(true);
    const session = result.regeneratedSession!;

    expect(session.title).toContain('Binary Search Trees');
    expect(session.topics[0].title).toContain('BST Node Implementation');
    expect(session.topics[1].title).toContain('Tree Traversal Algorithms');
    expect(session.learningObjectives.some((o) => o.includes('TreeNode') || o.includes('Binary Search Tree'))).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // 6. Macroeconomics (Business / Social Sciences)
  // ---------------------------------------------------------------------------
  it('regenerates Macroeconomics session with universal domain mapping', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Teach Fiscal Policy, Keynesian Multiplier and Government Deficits',
      subjectName: 'Principles of Macroeconomics',
      department: 'Economics',
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(true);
    const session = result.regeneratedSession!;

    expect(session.title).toContain('Fiscal Policy, Keynesian Multiplier and Government Deficits');
    expect(session.topics.length).toBeGreaterThanOrEqual(2);
    expect(session.pedagogicalNotes).toContain('Principles of Macroeconomics');
  });

  // ---------------------------------------------------------------------------
  // 7. Computer Networks (Engineering / Infrastructure)
  // ---------------------------------------------------------------------------
  it('regenerates Computer Networks session with subnetting and VLSM', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Teach Subnetting, IPv4 Address Classes and Variable Length Subnet Masking (VLSM)',
      subjectName: 'Computer Networks and Protocols',
      department: 'Information Technology',
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(true);
    const session = result.regeneratedSession!;

    expect(session.title).toContain('Subnetting, IPv4 Address Classes and Variable Length Subnet Masking');
    expect(session.topics[0].title).toContain('Subnetting');
  });

  // ---------------------------------------------------------------------------
  // 8. Anti-Contamination & Cross-Domain Safety
  // ---------------------------------------------------------------------------
  it('rejects cross-domain instruction (Photography in C Programming)', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Focus specifically on camera apertures, focal lengths, and portrait lighting',
      subjectName: 'Art of Programming using C',
      technologyContext: { programmingLanguage: 'C' },
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(false);
    expect(result.regeneratedSession).toBeNull();
    expect(result.error).toContain('outside the scope of Art of Programming using C');
  });

  it('rejects cross-domain instruction (French greetings in C Programming)', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Focus on French pronunciation and formal vous greetings',
      subjectName: 'Art of Programming using C',
      technologyContext: { programmingLanguage: 'C' },
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(false);
    expect(result.regeneratedSession).toBeNull();
    expect(result.error).toContain('outside the scope of Art of Programming using C');
  });

  // ---------------------------------------------------------------------------
  // 9. Gibberish & Entropy Validation
  // ---------------------------------------------------------------------------
  it('rejects pure consonant gibberish instruction "Trtfdsdf"', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'Trtfdsdf',
      subjectName: 'Art of Programming using C',
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(false);
    expect(result.regeneratedSession).toBeNull();
    expect(result.error).toContain('does not contain meaningful subject-relevant content');
  });

  it('rejects random gibberish phrase "asdfghjk qwerty"', () => {
    const result = SelectiveRegenerationEngine.regenerateSession({
      instruction: 'asdfghjk qwerty',
      subjectName: 'Art of Programming using C',
      existingSession: { ...baseSession },
    });

    expect(result.success).toBe(false);
    expect(result.regeneratedSession).toBeNull();
    expect(result.error).toContain('does not contain meaningful subject-relevant content');
  });
});
