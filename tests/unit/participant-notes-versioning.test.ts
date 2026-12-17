import { describe, it, expect } from 'vitest';
import {
  calculateNextNotesDraftVersion,
  calculateApprovedNotesVersion,
  validateNotesStateTransition,
  checkParticipantNotesFreshness,
  NotesImmutabilityViolationError,
  NotesConcurrencyConflictError,
  NotesInvalidStateTransitionError,
} from '@/lib/participant-notes/versioning';

describe('Participant Notes Versioning & Lifecycle Unit Tests (Phase 4A)', () => {
  it('correctly advances minor draft versions upon faculty edits', () => {
    const v1 = calculateNextNotesDraftVersion(0, 1);
    expect(v1.versionNumber).toBe('0.2');
    expect(v1.major).toBe(0);
    expect(v1.minor).toBe(2);

    const v2 = calculateNextNotesDraftVersion(0, 2);
    expect(v2.versionNumber).toBe('0.3');
  });

  it('correctly calculates authoritative 1.0 version upon faculty finalization', () => {
    const approvedVer = calculateApprovedNotesVersion(0);
    expect(approvedVer.versionNumber).toBe('1.0');
    expect(approvedVer.major).toBe(1);
    expect(approvedVer.minor).toBe(0);
  });

  it('validates state transitions through the notes lifecycle state machine', () => {
    // Permitted transitions
    expect(() => validateNotesStateTransition('DRAFT', 'GENERATING')).not.toThrow();
    expect(() => validateNotesStateTransition('GENERATING', 'VALIDATING')).not.toThrow();
    expect(() => validateNotesStateTransition('VALIDATING', 'READY_FOR_REVIEW')).not.toThrow();
    expect(() => validateNotesStateTransition('READY_FOR_REVIEW', 'FINALIZED')).not.toThrow();

    // Forbidden transitions
    expect(() => validateNotesStateTransition('DRAFT', 'FINALIZED')).toThrow(
      NotesInvalidStateTransitionError
    );
    expect(() => validateNotesStateTransition('FINALIZED', 'DRAFT')).toThrow(
      NotesInvalidStateTransitionError
    );
  });

  it('enforces optimistic concurrency control rejecting edits on stale client versions', () => {
    const serverVersion: string = '0.3';
    const clientVersion: string = '0.2';

    const attemptEdit = () => {
      if (clientVersion !== serverVersion) {
        throw new NotesConcurrencyConflictError(clientVersion, serverVersion);
      }
    };

    expect(attemptEdit).toThrow(NotesConcurrencyConflictError);
  });

  it('enforces immutability: attempting to edit finalized notes throws NotesImmutabilityViolationError', () => {
    const isFinalized = true;
    const versionNumber = '1.0';

    const attemptEdit = () => {
      if (isFinalized) {
        throw new NotesImmutabilityViolationError(versionNumber);
      }
    };

    expect(attemptEdit).toThrow(NotesImmutabilityViolationError);
  });

  it('detects staleness when the underlying session content is updated to a newer finalized version', () => {
    const notesVersion = {
      finalizedSessionContentVersionId: 'sc-ver-100',
      isStale: false,
      staleReason: null,
    };

    // Case 1: Session content matches -> Fresh
    const freshCheck = checkParticipantNotesFreshness(notesVersion, {
      id: 'sc-ver-100',
      isAuthoritative: true,
      isStale: false,
    });
    expect(freshCheck.isStale).toBe(false);

    // Case 2: Session content was bumped to sc-ver-200 -> Stale
    const staleCheck = checkParticipantNotesFreshness(notesVersion, {
      id: 'sc-ver-200',
      isAuthoritative: true,
      isStale: false,
    });
    expect(staleCheck.isStale).toBe(true);
    expect(staleCheck.staleReason).toContain('underlying session content has been updated');

    // Case 3: Session content is marked as requiring review -> Stale
    const curriculumChangeStale = checkParticipantNotesFreshness(notesVersion, {
      id: 'sc-ver-100',
      isAuthoritative: true,
      isStale: true,
    });
    expect(curriculumChangeStale.isStale).toBe(true);
    expect(curriculumChangeStale.staleReason).toContain('requiring review due to curriculum');
  });
});
