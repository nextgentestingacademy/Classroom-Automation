import { describe, it, expect } from 'vitest';
import {
  validateStateTransition,
  calculateNextDraftVersion,
  calculateApprovedVersion,
  InvalidStateTransitionError,
  ImmutabilityViolationError,
  ConcurrencyConflictError,
} from '@/lib/curriculum/versioning';

describe('Curriculum Versioning & State Machine (src/lib/curriculum/versioning.ts)', () => {
  describe('State Machine Transitions', () => {
    it('permits valid linear lifecycle transitions', () => {
      expect(() => validateStateTransition('DRAFT', 'GENERATING')).not.toThrow();
      expect(() => validateStateTransition('GENERATING', 'VALIDATING')).not.toThrow();
      expect(() => validateStateTransition('VALIDATING', 'READY_FOR_REVIEW')).not.toThrow();
      expect(() => validateStateTransition('READY_FOR_REVIEW', 'APPROVED')).not.toThrow();
      expect(() => validateStateTransition('APPROVED', 'ARCHIVED')).not.toThrow();
    });

    it('permits review to draft transition on faculty edit or revision request', () => {
      expect(() => validateStateTransition('READY_FOR_REVIEW', 'DRAFT')).not.toThrow();
    });

    it('blocks direct illegal transition from DRAFT to APPROVED', () => {
      expect(() => validateStateTransition('DRAFT', 'APPROVED')).toThrow(
        InvalidStateTransitionError
      );
    });

    it('blocks modification transition from APPROVED back to DRAFT', () => {
      expect(() => validateStateTransition('APPROVED', 'DRAFT')).toThrow(
        InvalidStateTransitionError
      );
    });

    it('blocks transitions out of ARCHIVED status', () => {
      expect(() => validateStateTransition('ARCHIVED', 'APPROVED')).toThrow(
        InvalidStateTransitionError
      );
      expect(() => validateStateTransition('ARCHIVED', 'READY_FOR_REVIEW')).toThrow(
        InvalidStateTransitionError
      );
    });
  });

  describe('Version Number Progression', () => {
    it('increments draft minor versions correctly (0.1 -> 0.2, 1.1 -> 1.2)', () => {
      expect(calculateNextDraftVersion(0, 1)).toBe('0.2');
      expect(calculateNextDraftVersion(0, 4)).toBe('0.5');
      expect(calculateNextDraftVersion(1, 1)).toBe('1.2');
    });

    it('transitions to major milestone on approval (0.x -> 1.0, 1.x -> 2.0)', () => {
      expect(calculateApprovedVersion(0)).toBe('1.0');
      expect(calculateApprovedVersion(1)).toBe('2.0');
    });
  });

  describe('Error Types & Invariant Guards', () => {
    it('constructs descriptive ImmutabilityViolationError', () => {
      const err = new ImmutabilityViolationError('1.0');
      expect(err.message).toContain('Curriculum version 1.0 is approved and immutable');
      expect(err.name).toBe('ImmutabilityViolationError');
    });

    it('constructs descriptive ConcurrencyConflictError', () => {
      const err = new ConcurrencyConflictError('0.1', '0.2');
      expect(err.message).toContain('Attempted to operate on version [0.1], but current version is [0.2]');
      expect(err.name).toBe('ConcurrencyConflictError');
    });
  });
});
