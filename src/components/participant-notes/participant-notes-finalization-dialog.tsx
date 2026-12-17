'use client';

import React, { useState } from 'react';
import {
  X,
  Lock,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { finalizeParticipantNotesAction } from '@/lib/actions/participant-notes';

interface ParticipantNotesFinalizationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  notesId: string;
  versionId: string;
  versionNumber: string;
  onFinalized: (finalizedVersion: any) => void;
}

export function ParticipantNotesFinalizationDialog({
  isOpen,
  onClose,
  notesId,
  versionId,
  versionNumber,
  onFinalized,
}: ParticipantNotesFinalizationDialogProps) {
  const [isFinalizing, setIsFinalizing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFinalize = async () => {
    setIsFinalizing(true);
    setError(null);

    try {
      const res = await finalizeParticipantNotesAction(notesId, versionId);
      if (res.success) {
        onFinalized(res.version);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to finalize participant notes.');
    } finally {
      setIsFinalizing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in-50 zoom-in-95">
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Finalize Participant Study Notes
              </h3>
              <p className="text-xs text-muted-foreground">
                Approve version {versionNumber} &rarr; Authoritative v1.0
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="p-3.5 bg-destructive/10 border-b border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Content */}
        <div className="p-6 space-y-4 text-xs">
          <p className="text-sm text-foreground leading-relaxed">
            Finalizing will freeze this version of the participant notes as the <strong>authoritative v1.0 release</strong>.
          </p>

          <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2 text-muted-foreground">
            <div className="font-semibold text-foreground">Compliance & Immutability Guarantees:</div>
            <ul className="space-y-1.5 list-none">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Zero faculty-facing markers remain in the study text</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Topic coverage verified against finalized session content</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Cryptographic SHA-256 document checksum generated and stored</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Finalized version will become permanently immutable</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleFinalize}
            disabled={isFinalizing}
            className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-sm"
          >
            <Lock className="h-4 w-4" />
            {isFinalizing ? 'Finalizing...' : 'Approve & Freeze (v1.0)'}
          </button>
        </div>
      </div>
    </div>
  );
}
