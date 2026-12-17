'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  X,
  AlertTriangle,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { SessionValidationSummary } from '@/lib/session-content/types';

interface SessionFinalizationDialogProps {
  isOpen: boolean;
  versionNumber: string;
  summary: SessionValidationSummary;
  onClose: () => void;
  onConfirmFinalize: () => Promise<void>;
}

export function SessionFinalizationDialog({
  isOpen,
  versionNumber,
  summary,
  onClose,
  onConfirmFinalize,
}: SessionFinalizationDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFinalize = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onConfirmFinalize();
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to finalize session content.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasBlockingErrors = !summary.canFinalize || summary.errors.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border/80 bg-muted/40">
          <div className="flex items-center space-x-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Finalize Session Content
              </h3>
              <p className="text-xs text-muted-foreground">
                Lock version {versionNumber} into authoritative v1.0
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content & Validation Checklist */}
        <div className="p-5 space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              {errorMessage}
            </div>
          )}

          <div className="space-y-2.5">
            <h4 className="font-semibold text-foreground uppercase tracking-wider text-[10px] text-muted-foreground">
              Pre-Finalization Compliance Checklist:
            </h4>

            {/* Checklist Item: Deterministic Checks */}
            <div className="flex items-start space-x-2.5 p-3 rounded-lg border border-border bg-muted/20">
              {summary.deterministicValid && summary.errors.length === 0 ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-500 flex-shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5 flex-1">
                <p className="font-medium text-foreground">
                  Capacity & Structural Invariants
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {summary.deterministicValid && summary.errors.length === 0
                    ? 'Total section pacing matches allocated session duration with zero syntax discrepancies.'
                    : `Errors: ${summary.errors.join('; ')}`}
                </p>
              </div>
            </div>

            {/* Checklist Item: AI Quality Score */}
            <div className="flex items-start space-x-2.5 p-3 rounded-lg border border-border bg-muted/20">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5 flex-1">
                <p className="font-medium text-foreground">
                  Pedagogical Quality Evaluation
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Quality Score: <strong>{summary.qualityScore}/100</strong> (Topic coverage, pedagogical sequence, explanation depth).
                </p>
              </div>
            </div>

            {/* Immutability Notice */}
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <Lock className="h-3.5 w-3.5" />
                Immutability Notice
              </div>
              <p className="text-[11px] leading-relaxed">
                Finalizing locks this content as authoritative version <strong>1.0</strong>. Subsequent edits will require branching into a new minor revision.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-border/80 bg-muted/30">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting || hasBlockingErrors}
            onClick={handleFinalize}
            className={`px-5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all ${
              hasBlockingErrors
                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {isSubmitting ? 'Finalizing...' : 'Confirm & Freeze Version 1.0'}
          </button>
        </div>
      </div>
    </div>
  );
}
