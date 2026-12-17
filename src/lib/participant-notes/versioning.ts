import type { SessionContentStatus } from '../db/schema/session_contents';
import type { ParticipantNoteVersion } from '../db/schema/participant_notes';
import type { SessionContentVersion } from '../db/schema/session_contents';

export class NotesImmutabilityViolationError extends Error {
  constructor(versionNumber: string) {
    super(
      `Participant notes version ${versionNumber} is finalized and immutable. Modifications are prohibited.`
    );
    this.name = 'NotesImmutabilityViolationError';
  }
}

export class NotesConcurrencyConflictError extends Error {
  constructor(clientVersion: string, serverVersion: string) {
    super(
      `Concurrency conflict: You attempted to modify participant notes version ${clientVersion}, but version ${serverVersion} is now current. Please refresh.`
    );
    this.name = 'NotesConcurrencyConflictError';
  }
}

export class NotesInvalidStateTransitionError extends Error {
  constructor(from: SessionContentStatus, to: SessionContentStatus) {
    super(`Invalid participant notes lifecycle transition from '${from}' to '${to}'.`);
    this.name = 'NotesInvalidStateTransitionError';
  }
}

const VALID_NOTES_TRANSITIONS: Record<SessionContentStatus, SessionContentStatus[]> = {
  DRAFT: ['GENERATING', 'ARCHIVED'],
  GENERATING: ['VALIDATING', 'DRAFT'],
  VALIDATING: ['READY_FOR_REVIEW', 'DRAFT'],
  READY_FOR_REVIEW: ['FINALIZED', 'DRAFT', 'GENERATING'],
  FINALIZED: ['ARCHIVED'],
  ARCHIVED: [],
};

/**
 * Validates whether a requested lifecycle state transition is permissible.
 */
export function validateNotesStateTransition(
  from: SessionContentStatus,
  to: SessionContentStatus
): void {
  const allowed = VALID_NOTES_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new NotesInvalidStateTransitionError(from, to);
  }
}

/**
 * Calculates the next minor draft version string.
 */
export function calculateNextNotesDraftVersion(
  currentMajor: number,
  currentMinor: number
): {
  versionNumber: string;
  major: number;
  minor: number;
} {
  const minor = currentMinor + 1;
  return {
    versionNumber: `${currentMajor}.${minor}`,
    major: currentMajor,
    minor,
  };
}

/**
 * Calculates the finalized authoritative version string (e.g. 1.0, 2.0).
 */
export function calculateApprovedNotesVersion(currentMajor: number): {
  versionNumber: string;
  major: number;
  minor: number;
} {
  const major = Math.max(1, currentMajor + (currentMajor === 0 ? 1 : 0));
  return {
    versionNumber: `${major}.0`,
    major,
    minor: 0,
  };
}

/**
 * Checks whether participant notes are stale compared to the current authoritative finalized session content.
 */
export function checkParticipantNotesFreshness(
  notesVersion: {
    finalizedSessionContentVersionId: string;
    isStale?: boolean;
    staleReason?: string | null;
  },
  currentAuthoritativeSessionContentVersion?: {
    id: string;
    isAuthoritative: boolean;
    isStale?: boolean;
  } | null
): {
  isStale: boolean;
  staleReason?: string;
} {
  if (notesVersion.isStale) {
    return {
      isStale: true,
      staleReason: notesVersion.staleReason || 'Notes previously marked stale.',
    };
  }

  if (!currentAuthoritativeSessionContentVersion) {
    return {
      isStale: true,
      staleReason: 'No authoritative finalized session content found for this session.',
    };
  }

  if (
    notesVersion.finalizedSessionContentVersionId !==
    currentAuthoritativeSessionContentVersion.id
  ) {
    return {
      isStale: true,
      staleReason:
        'The underlying session content has been updated to a newer finalized version since these notes were generated.',
    };
  }

  if (currentAuthoritativeSessionContentVersion.isStale) {
    return {
      isStale: true,
      staleReason:
        'The underlying session content is marked as requiring review due to curriculum modifications.',
    };
  }

  return {
    isStale: false,
  };
}
