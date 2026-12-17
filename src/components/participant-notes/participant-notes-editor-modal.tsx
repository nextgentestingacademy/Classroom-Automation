'use client';

import React, { useState } from 'react';
import {
  X,
  Save,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import type { ParticipantNotesTree } from '@/lib/participant-notes/types';
import {
  updateParticipantNotesDraftAction,
  generateParticipantNotesAction,
} from '@/lib/actions/participant-notes';

interface ParticipantNotesEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  notesId: string;
  sessionId: string;
  currentVersion: any;
  onSaved: (newVersion: any) => void;
}

export function ParticipantNotesEditorModal({
  isOpen,
  onClose,
  notesId,
  sessionId,
  currentVersion,
  onSaved,
}: ParticipantNotesEditorModalProps) {
  const [editedJson, setEditedJson] = useState<string>(() =>
    JSON.stringify(currentVersion?.contentSnapshot || {}, null, 2)
  );
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);

    try {
      let parsed: ParticipantNotesTree;
      try {
        parsed = JSON.parse(editedJson);
      } catch (err: any) {
        throw new Error(`Invalid JSON syntax: ${err.message}`);
      }

      const res = await updateParticipantNotesDraftAction(
        notesId,
        currentVersion.versionNumber,
        parsed
      );

      if (res.success) {
        onSaved(res.version);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save participant notes draft.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (
      !window.confirm(
        'Regenerating will replace this draft with newly synthesized notes from the finalized session content. Continue?'
      )
    ) {
      return;
    }

    setIsRegenerating(true);
    setError(null);

    try {
      const res = await generateParticipantNotesAction(sessionId, {
        forceRegenerate: true,
      });
      if (res.success) {
        onSaved(res.version);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to regenerate participant notes.');
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in-50 zoom-in-95">
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Edit Participant Notes (Draft v{currentVersion.versionNumber})
              </h3>
              <p className="text-xs text-muted-foreground">
                Make direct edits to the structured notes tree. Saves as a new minor version.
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

        {/* Editor Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Structured Notes JSON Tree:</span>
            <button
              onClick={handleRegenerate}
              disabled={isRegenerating || isSaving}
              className="px-3 py-1 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 font-semibold hover:bg-amber-500/20 transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isRegenerating ? 'Regenerating...' : 'Regenerate from Finalized Content'}
            </button>
          </div>

          <textarea
            value={editedJson}
            onChange={(e) => setEditedJson(e.target.value)}
            className="w-full h-[450px] p-4 rounded-xl border border-border bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="JSON representation of notes tree..."
          />
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between gap-3">
          <div className="text-[11px] text-muted-foreground">
            Saves will validate topic coverage, placeholder eradication, and marker removal.
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || isRegenerating}
              className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all flex items-center gap-2 shadow-sm"
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Saving Draft...' : 'Save Draft Edits'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
