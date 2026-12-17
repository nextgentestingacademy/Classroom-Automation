import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import {
  generateParticipantNotesMarkdown,
  generateParticipantNotesHtml,
  packageParticipantNotesDocument,
} from '@/lib/participant-notes/document-packager';
import type { TheoryParticipantNotesTree } from '@/lib/participant-notes/types';

describe('Participant Notes Document Packaging Unit Tests (Phase 4A)', () => {
  const sampleNotes: TheoryParticipantNotesTree = {
    sessionNumber: 1,
    sessionTitle: 'Relational Database Normalization',
    sessionType: 'THEORY',
    learningObjectives: [
      'Define 1NF, 2NF, 3NF and Boyce-Codd Normal Form (BCNF).',
      'Identify functional dependencies and anomaly risks in database schemas.',
    ],
    sections: [
      {
        sectionNumber: 1,
        title: 'First and Second Normal Forms',
        summary:
          '1NF eliminates repeating groups and ensures atomicity. 2NF removes partial functional dependencies.',
        keyConcepts: [
          {
            concept: 'First Normal Form (1NF)',
            definition: 'A relation where each attribute contains only atomic, indivisible values.',
            explanation:
              'Tables cannot have comma-separated lists or nested arrays as column values.',
            examples: ['Splitting a multi-valued phone_numbers column into a separate relation'],
          },
          {
            concept: 'Second Normal Form (2NF)',
            definition: '1NF plus all non-key attributes are fully dependent on the entire primary key.',
            explanation:
              'Applies specifically to composite primary keys to prevent partial key dependencies.',
            examples: ['Moving course_name out of an (enrollment_id, course_id) join table'],
          },
        ],
        boardWorkSummary: 'Schema diagram depicting partial dependency vs full key dependency arrows.',
        commonMisconceptions: [
          'Believing that a single-column primary key table can violate 2NF (it is automatically in 2NF if in 1NF).',
        ],
        takeaways: [
          'Always decompose composite key partial dependencies into separate entity tables.',
        ],
      },
    ],
    sessionRecap:
      'We analyzed how relational schema normalization eliminates update, insertion, and deletion anomalies.',
    keyTakeaways: [
      '1NF mandates atomic column values.',
      '2NF requires full functional dependency on composite keys.',
      'Normalization safeguards relational integrity.',
    ],
  };

  it('generates academic markdown with clean headers, learning objectives, and concepts', () => {
    const markdown = generateParticipantNotesMarkdown({
      notes: sampleNotes,
      subjectName: 'Database Management Systems',
      subjectCode: 'CS-301',
      instituteName: 'MIT School of Engineering',
      versionNumber: '1.0',
    });

    expect(markdown).toContain('# [CS-301] Database Management Systems');
    expect(markdown).toContain('*MIT School of Engineering*');
    expect(markdown).toContain('## Session 1: Relational Database Normalization');
    expect(markdown).toContain('### Learning Objectives');
    expect(markdown).toContain('First Normal Form (1NF)');
    expect(markdown).toContain('### Session Recap');
    expect(markdown).toContain('### High-Yield Key Takeaways');
  });

  it('generates printable HTML document with academic styling and print stylesheets', () => {
    const html = generateParticipantNotesHtml({
      notes: sampleNotes,
      subjectName: 'Database Management Systems',
      subjectCode: 'CS-301',
      instituteName: 'MIT School of Engineering',
      versionNumber: '1.0',
    });

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<title>Session 1: Relational Database Normalization - Participant Notes</title>');
    expect(html).toContain('@media print');
    expect(html).toContain('MIT School of Engineering');
    expect(html).toContain('Document Edition: v1.0');
  });

  it('packages document bundles with accurate byte sizes and reproducible SHA-256 checksums', () => {
    const pkg1 = packageParticipantNotesDocument({
      notes: sampleNotes,
      subjectName: 'Database Management Systems',
      subjectCode: 'CS-301',
      versionNumber: '1.0',
      format: 'MARKDOWN',
    });

    const expectedHash = crypto
      .createHash('sha256')
      .update(pkg1.content, 'utf8')
      .digest('hex');

    expect(pkg1.metadata.checksum).toBe(expectedHash);
    expect(pkg1.metadata.sizeBytes).toBe(Buffer.byteLength(pkg1.content, 'utf8'));
    expect(pkg1.metadata.format).toBe('MARKDOWN');
    expect(pkg1.metadata.mimeType).toBe('text/markdown');

    // Reproducibility test: identical options produce identical hash
    const pkg2 = packageParticipantNotesDocument({
      notes: sampleNotes,
      subjectName: 'Database Management Systems',
      subjectCode: 'CS-301',
      versionNumber: '1.0',
      format: 'MARKDOWN',
    });

    expect(pkg2.metadata.checksum).toBe(pkg1.metadata.checksum);
  });

  it('strictly verifies zero internal AI metadata is exposed in learner-facing documents', () => {
    const markdown = generateParticipantNotesMarkdown({
      notes: sampleNotes,
      subjectName: 'Database Management Systems',
      subjectCode: 'CS-301',
      versionNumber: '1.0',
    });

    const html = generateParticipantNotesHtml({
      notes: sampleNotes,
      subjectName: 'Database Management Systems',
      subjectCode: 'CS-301',
      versionNumber: '1.0',
    });

    const forbiddenTokens = [
      'gemini',
      'PARTICIPANT_NOTES_V1',
      'temperature',
      'systemInstruction',
      'promptTokens',
      'totalTokens',
    ];

    for (const token of forbiddenTokens) {
      expect(markdown.toLowerCase()).not.toContain(token.toLowerCase());
      expect(html.toLowerCase()).not.toContain(token.toLowerCase());
    }

    // AI model acronyms must not appear as standalone words
    expect(markdown).not.toMatch(/\bLLM\b/i);
    expect(html).not.toMatch(/\bLLM\b/i);
  });
});
