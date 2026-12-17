import { describe, it, expect } from 'vitest';
import {
  validateContentStateTransition,
  calculateNextContentDraftVersion,
  calculateFinalizedContentVersion,
  detectCurriculumChange,
  InvalidContentStateTransitionError,
} from '@/lib/session-content/versioning';

describe('Session Content Versioning & State Machine (Phase 3)', () => {
  it('allows valid state machine transitions', () => {
    expect(() => validateContentStateTransition('DRAFT', 'GENERATING')).not.toThrow();
    expect(() => validateContentStateTransition('GENERATING', 'VALIDATING')).not.toThrow();
    expect(() => validateContentStateTransition('VALIDATING', 'READY_FOR_REVIEW')).not.toThrow();
    expect(() => validateContentStateTransition('READY_FOR_REVIEW', 'FINALIZED')).not.toThrow();
    expect(() => validateContentStateTransition('READY_FOR_REVIEW', 'DRAFT')).not.toThrow();
  });

  it('rejects illegal state machine transitions', () => {
    expect(() => validateContentStateTransition('DRAFT', 'FINALIZED')).toThrow(
      InvalidContentStateTransitionError
    );
    expect(() => validateContentStateTransition('FINALIZED', 'READY_FOR_REVIEW')).toThrow(
      InvalidContentStateTransitionError
    );
  });

  it('correctly increments minor draft version and computes finalized version number', () => {
    expect(calculateNextContentDraftVersion(0, 1)).toBe('0.2');
    expect(calculateNextContentDraftVersion(0, 2)).toBe('0.3');
    expect(calculateFinalizedContentVersion(0)).toBe('1.0');
    expect(calculateNextContentDraftVersion(1, 0)).toBe('1.1');
    expect(calculateFinalizedContentVersion(1)).toBe('2.0');
  });

  it('detects when underlying curriculum version has changed and marks content as stale', () => {
    const freshCheck = detectCurriculumChange('curric-v1-uuid', 'curric-v1-uuid');
    expect(freshCheck.isStale).toBe(false);

    const staleCheck = detectCurriculumChange('curric-v1-uuid', 'curric-v2-uuid');
    expect(staleCheck.isStale).toBe(true);
    expect(staleCheck.reason).toContain('curriculum was updated');
  });
});
