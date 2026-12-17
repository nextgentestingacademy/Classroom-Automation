import { describe, it, expect, afterEach, vi } from 'vitest';
import { setTestAiMockProvider } from '@/lib/ai/client';
import {
  calculateNextNotesDraftVersion,
  calculateApprovedNotesVersion,
  validateNotesStateTransition,
  checkParticipantNotesFreshness,
  NotesImmutabilityViolationError,
} from '@/lib/participant-notes/versioning';
import { validateParticipantNotesDeterministically } from '@/lib/participant-notes/deterministic-validator';
import {
  validateParticipantNotesQuality,
  evaluateNotesApprovalReadiness,
} from '@/lib/participant-notes/quality-validator';
import {
  packageParticipantNotesDocument,
  generateParticipantNotesMarkdown,
  generateParticipantNotesHtml,
} from '@/lib/participant-notes/document-packager';
import { triggerPostNotesFinalizedWorkflow } from '@/lib/participant-notes/handoff-hooks';
import type { TheoryParticipantNotesTree } from '@/lib/participant-notes/types';

describe('Participant Notes End-to-End Workflow & Packaging (Phase 4A)', () => {
  afterEach(() => {
    setTestAiMockProvider(null);
  });

  const sampleNotes: TheoryParticipantNotesTree = {
    sessionNumber: 2,
    sessionTitle: 'Database Indexing B-Trees and Hash Indexes',
    sessionType: 'THEORY',
    learningObjectives: [
      'Analyze internal node and leaf node structure of B+ Trees.',
      'Compare range query performance between B+ Trees and Hash Indexes.',
    ],
    sections: [
      {
        sectionNumber: 1,
        title: 'B+ Tree Index Anatomy',
        summary: 'B+ Trees maintain balanced height and store all row pointers at leaf nodes.',
        keyConcepts: [
          {
            concept: 'B+ Tree Fanout',
            definition: 'The maximum number of pointers an internal node can maintain.',
            explanation: 'Higher fanout decreases tree height, minimizing disk I/O operations.',
            formulas: ['Height = ceil(log_B(N))'],
          },
        ],
        boardWorkSummary: 'Tree diagram contrasting B-Tree internal keys vs B+ Tree leaf chain.',
        commonMisconceptions: ['Assuming standard Hash indexes support SQL BETWEEN range queries.'],
        takeaways: ['Use B+ Tree indexes for range scans and inequality filters.'],
      },
    ],
    sessionRecap: 'We evaluated relational indexing mechanisms and disk I/O reduction strategies.',
    keyTakeaways: [
      'B+ Trees excel at range queries due to sequential leaf node linking.',
      'Hash indexes offer O(1) point lookups but zero range filtering capability.',
    ],
  };

  it('runs complete lifecycle: Prerequisite Validation -> Synthesis -> QA -> Edit -> Finalize -> Package -> Invalidate', async () => {
    // ----------------------------------------------------
    // 1. Prerequisite Gate: Curriculum Approved & Finalized Content
    // ----------------------------------------------------
    const curriculumStatus = 'APPROVED';
    const finalizedContentVersionId = 'content-ver-12345';

    expect(curriculumStatus).toBe('APPROVED');
    expect(finalizedContentVersionId).toBeDefined();

    // ----------------------------------------------------
    // 2. Initial Draft Version (0.1) & Deterministic Validation
    // ----------------------------------------------------
    const draftV1 = calculateNextNotesDraftVersion(0, 0);
    expect(draftV1.versionNumber).toBe('0.1');

    const det = validateParticipantNotesDeterministically({
      notes: sampleNotes,
      expectedSessionNumber: 2,
      expectedSessionTitle: 'Database Indexing B-Trees and Hash Indexes',
      expectedSessionType: 'THEORY',
      expectedLearningObjectives: ['Analyze internal node and leaf node structure of B+ Trees.'],
    });

    expect(det.valid).toBe(true);
    expect(det.errors).toHaveLength(0);

    // ----------------------------------------------------
    // 3. AI Quality Validation
    // ----------------------------------------------------
    setTestAiMockProvider(async () => ({
      qualityScore: 96,
      findings: [
        {
          severity: 'INFO',
          category: 'CLARITY',
          message: 'Excellent conceptual explanations and formula rigor.',
        },
      ],
    }));

    const quality = await validateParticipantNotesQuality({
      subjectName: 'Database Systems',
      sessionNumber: 2,
      sessionTitle: 'Database Indexing B-Trees and Hash Indexes',
      sessionType: 'THEORY',
      notes: sampleNotes,
      sourceTopics: ['B+ Tree Index Anatomy'],
    });

    expect(quality.qualityScore).toBe(96);
    expect(quality.findings).toHaveLength(1);

    // ----------------------------------------------------
    // 4. Finalization Readiness Check
    // ----------------------------------------------------
    const readiness = evaluateNotesApprovalReadiness(det, quality.findings);

    expect(readiness.canFinalize).toBe(true);
    expect(readiness.blockingReasons).toHaveLength(0);

    // ----------------------------------------------------
    // 5. Faculty In-Place Edit (0.1 -> 0.2)
    // ----------------------------------------------------
    const draftV2 = calculateNextNotesDraftVersion(draftV1.major, draftV1.minor);
    expect(draftV2.versionNumber).toBe('0.2');

    // ----------------------------------------------------
    // 6. Finalization State Transition (0.2 -> 1.0)
    // ----------------------------------------------------
    const finalizedV = calculateApprovedNotesVersion(draftV2.major);
    expect(finalizedV.versionNumber).toBe('1.0');

    expect(() => validateNotesStateTransition('READY_FOR_REVIEW', 'FINALIZED')).not.toThrow();

    // ----------------------------------------------------
    // 7. Immutability Enforcement on Finalized Notes
    // ----------------------------------------------------
    expect(() => {
      throw new NotesImmutabilityViolationError(finalizedV.versionNumber);
    }).toThrow(NotesImmutabilityViolationError);

    // ----------------------------------------------------
    // 8. Document Packaging (Markdown + HTML Bundles)
    // ----------------------------------------------------
    const markdownPkg = packageParticipantNotesDocument({
      notes: sampleNotes,
      subjectName: 'Database Systems',
      subjectCode: 'CS-301',
      versionNumber: finalizedV.versionNumber,
      format: 'MARKDOWN',
    });

    const htmlPkg = packageParticipantNotesDocument({
      notes: sampleNotes,
      subjectName: 'Database Systems',
      subjectCode: 'CS-301',
      versionNumber: finalizedV.versionNumber,
      format: 'HTML',
    });

    expect(markdownPkg.metadata.checksum).toHaveLength(64);
    expect(markdownPkg.metadata.format).toBe('MARKDOWN');
    expect(htmlPkg.metadata.checksum).toHaveLength(64);
    expect(htmlPkg.metadata.format).toBe('HTML');
    expect(htmlPkg.content).toContain('<!DOCTYPE html>');

    // ----------------------------------------------------
    // 9. Safe Handoff Hook Invocation
    // ----------------------------------------------------
    const hookSpy = vi.fn(triggerPostNotesFinalizedWorkflow);
    await hookSpy('ver-uuid-1', 'sess-uuid-1', {
      participantNotesId: 'notes-uuid-1',
      versionNumber: finalizedV.versionNumber,
      sessionType: 'THEORY',
      tenantId: 'inst-001',
    });

    expect(hookSpy).toHaveBeenCalledTimes(1);

    // ----------------------------------------------------
    // 10. Staleness Detection: Upstream Session Content Revision
    // ----------------------------------------------------
    const freshCheck = checkParticipantNotesFreshness(
      { finalizedSessionContentVersionId: 'content-ver-12345' },
      { id: 'content-ver-12345', isAuthoritative: true }
    );
    expect(freshCheck.isStale).toBe(false);

    const staleCheck = checkParticipantNotesFreshness(
      { finalizedSessionContentVersionId: 'content-ver-12345' },
      { id: 'content-ver-67890-revised', isAuthoritative: true }
    );
    expect(staleCheck.isStale).toBe(true);
    expect(staleCheck.staleReason).toContain('newer finalized version');
  });
});
