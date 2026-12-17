'use client';

import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Loader2,
  X,
  ShieldCheck,
} from 'lucide-react';
import type { ValidationSummary } from '@/lib/curriculum/types';

interface CurriculumApprovalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isApproving: boolean;
  versionNumber: string;
  expectedSessions: number;
  expectedHoursPerSession: number;
  totalHours: number;
  trackType: string;
  validationSummary: ValidationSummary;
}

export function CurriculumApprovalDialog({
  isOpen,
  onClose,
  onConfirm,
  isApproving,
  versionNumber,
  expectedSessions,
  expectedHoursPerSession,
  totalHours,
  trackType,
  validationSummary,
}: CurriculumApprovalDialogProps) {
  if (!isOpen) return null;

  const { deterministicValid, errors, qualityFindings, canApprove } =
    validationSummary;
  const errorFindings = qualityFindings.filter((f) => f.severity === 'ERROR');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="approval-dialog-title"
        className="bg-card w-full max-w-lg rounded-xl border border-border shadow-2xl overflow-hidden animate-in fade-in-0 zoom-in-95"
      >
        {/* Header */}
        <div className="p-5 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="approval-dialog-title" className="text-base font-semibold">Approve Curriculum</h2>
              <p className="text-xs text-muted-foreground">
                {trackType} Track • Target Version: {versionNumber}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isApproving}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          <div className="rounded-lg border border-border p-3.5 bg-muted/20 space-y-2.5">
            <h4 className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
              Pre-Approval Compliance Checklist
            </h4>

            {/* Checklist items */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2">
                {deterministicValid ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                )}
                <span>
                  Deterministic Structural Integrity ({errors.length === 0 ? 'Passed' : `${errors.length} errors`})
                </span>
              </div>

              <div className="flex items-center space-x-2">
                {errorFindings.length === 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                )}
                <span>
                  Pedagogical Quality QA ({errorFindings.length} blocking errors)
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                <span>
                  Exact Session Capacity: {expectedSessions} sessions × {expectedHoursPerSession}h = {totalHours}h
                </span>
              </div>
            </div>
          </div>

          {/* Immutability Notice (Defect #35: High Contrast WCAG AAA Compliant) */}
          <div className="p-3.5 rounded-lg border-2 border-amber-500/80 bg-amber-100/90 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100 flex items-start space-x-2.5 shadow-xs">
            <Lock className="h-4 w-4 text-amber-800 dark:text-amber-300 mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <p className="font-bold text-xs text-amber-950 dark:text-amber-100">Immutability Lock Warning</p>
              <p className="text-[11px] leading-relaxed font-semibold text-amber-900 dark:text-amber-200">
                Once approved, this curriculum version will become the immutable, authoritative standard for the course. Any future revisions will branch as a new draft without altering this historical record.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/30 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isApproving}
            className="px-4 py-2 rounded-md border border-border text-xs font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canApprove || isApproving}
            className="px-4 py-2 rounded-md bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
          >
            {isApproving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Locking &amp; Approving...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm &amp; Approve
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
