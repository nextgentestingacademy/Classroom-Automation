import { describe, it, expect, afterEach } from 'vitest';
import { setTestAiMockProvider, aiClient } from '@/lib/ai/client';
import { presenterScriptPrompt } from '@/lib/ai/prompts/presenter-script';
import type { TheorySessionContentTree } from '@/lib/session-content/types';

describe('Presenter Script Generation (Phase 3)', () => {
  afterEach(() => {
    setTestAiMockProvider(null);
  });

  it('generates a verbatim read-aloud presenter script with pedagogical cues and duration pacing', async () => {
    const mockOutput: TheorySessionContentTree = {
      sessionType: 'THEORY',
      sessionNumber: 3,
      sessionTitle: 'Relational Indexing Strategies',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      targetWordCount: 15600,
      learningObjectivesCovered: ['Differentiate B-Tree vs Hash indexes', 'Optimize queries using EXPLAIN ANALYZE'],
      topicsCovered: ['B-Tree Internals', 'Partial Indexes', 'Covering Indexes'],
      sections: [
        {
          sectionNumber: 1,
          sectionType: 'OPENING',
          title: 'Opening Hook & Motivation',
          estimatedMinutes: 10,
          spokenScript: 'Welcome back. Imagine trying to find a telephone number in a directory where names are randomly scrambled. You would have to scan every single page. That is what a database engine does when no index exists.',
          instructorPrompts: ['How long would a sequential scan take on 100 million rows?'],
          expectedResponses: ['Several seconds or even minutes depending on disk throughput.'],
          misconceptions: [
            {
              misconception: 'More indexes always improve query performance.',
              correction: 'Indexes speed up reads but add overhead to every INSERT, UPDATE, and DELETE.',
            },
          ],
          boardWork: 'Sketch sequential scan O(N) vs B-Tree search O(log N).',
          sequenceOrder: 1,
        },
        {
          sectionNumber: 2,
          sectionType: 'CONCEPT_EXPLANATION',
          title: 'B-Tree Anatomy and Depth',
          estimatedMinutes: 70,
          spokenScript: 'Let us now open the hood on PostgreSQL B-Tree structures. A B-Tree maintains balanced depth across leaf and internal nodes. When we execute an index scan, the engine traverses root to branch to leaf.',
          instructorPrompts: ['Why does a B-Tree stay balanced after thousands of row deletions?'],
          expectedResponses: ['Because nodes merge and redistribute keys when occupancy drops below the fill factor threshold.'],
          misconceptions: [],
          boardWork: 'Root Page -> Branch Pages -> Leaf Pages with tuple pointers (ctid).',
          sequenceOrder: 2,
        },
        {
          sectionNumber: 3,
          sectionType: 'RECAP',
          title: 'Review & Knowledge Check',
          estimatedMinutes: 40,
          spokenScript: 'Before we close today: always verify index usage with EXPLAIN ANALYZE. Look for Index Scan versus Seq Scan in the query execution plan.',
          instructorPrompts: ['What keyword shows actual execution time versus estimated cost?'],
          expectedResponses: ['EXPLAIN ANALYZE runs the query and displays actual runtime.'],
          misconceptions: [],
          boardWork: null,
          sequenceOrder: 3,
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(presenterScriptPrompt, {
      subjectName: 'Database Engineering',
      subjectCode: 'CS-301',
      sessionNumber: 3,
      sessionTitle: 'Relational Indexing Strategies',
      durationHours: 2.0,
      learningObjectives: ['Differentiate B-Tree vs Hash indexes', 'Optimize queries using EXPLAIN ANALYZE'],
      topics: [
        {
          topicNumber: 1,
          title: 'B-Tree Internals',
          subtopics: ['Node splitting', 'Leaf pages'],
        },
        {
          topicNumber: 2,
          title: 'Covering Indexes',
          subtopics: ['INCLUDE clause', 'Index only scans'],
        },
      ],
    });

    expect(result.data.sessionType).toBe('THEORY');
    expect(result.data.sessionNumber).toBe(3);
    expect(result.data.sections).toHaveLength(3);

    // Verify word-for-word read-aloud quality
    expect(result.data.sections[0].spokenScript).toContain('Welcome back');
    expect(result.data.sections[0].instructorPrompts).toHaveLength(1);
    expect(result.data.sections[0].misconceptions).toHaveLength(1);

    // Verify pacing math
    const totalMinutes = result.data.sections.reduce((acc, s) => acc + s.estimatedMinutes, 0);
    expect(totalMinutes).toBe(120);
  });
});
