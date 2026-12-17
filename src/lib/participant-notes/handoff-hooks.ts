import { logger } from '../logger';

export interface HandoffEventResult {
  handled: boolean;
  event: 'SESSION_COMPLETED' | 'PARTICIPANT_NOTES_FINALIZED';
  sessionId: string;
  metadata?: Record<string, unknown>;
}

/**
 * Decoupled handoff hook executed when a session is marked COMPLETED.
 * In Phase 4B/5, this will coordinate email dispatch and assignment synthesis.
 * In Phase 4A, this is purely an internal decoupled event hook.
 */
export async function triggerPostCompletionWorkflow(
  completionId: string,
  sessionId: string,
  metadata?: Record<string, unknown>
): Promise<HandoffEventResult> {
  logger.info('Handoff hook: Session completed event dispatched', {
    completionId,
    sessionId,
    metadata,
  });

  // Future Phase 4B/5 workers will subscribe here.
  // No email or assignment logic is executed in Phase 4A.
  return {
    handled: true,
    event: 'SESSION_COMPLETED',
    sessionId,
    metadata: {
      completionId,
      ...metadata,
    },
  };
}

/**
 * Decoupled handoff hook executed when participant notes are FINALIZED.
 * In Phase 4B/5, this will trigger participant notes distribution.
 * In Phase 4A, this is purely an internal decoupled event hook.
 */
export async function triggerPostNotesFinalizedWorkflow(
  noteVersionId: string,
  sessionId: string,
  metadata?: Record<string, unknown>
): Promise<HandoffEventResult> {
  logger.info('Handoff hook: Participant notes finalized event dispatched', {
    noteVersionId,
    sessionId,
    metadata,
  });

  // Future Phase 4B/5 workers will subscribe here.
  return {
    handled: true,
    event: 'PARTICIPANT_NOTES_FINALIZED',
    sessionId,
    metadata: {
      noteVersionId,
      ...metadata,
    },
  };
}
