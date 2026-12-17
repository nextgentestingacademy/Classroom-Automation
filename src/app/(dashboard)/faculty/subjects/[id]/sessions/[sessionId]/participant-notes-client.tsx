'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
  AlertTriangle,
  FileText,
  Lock,
} from 'lucide-react';
import {
  completeSessionAction,
  generateParticipantNotesAction,
} from '@/lib/actions/participant-notes';
import { ParticipantNotesViewer } from '@/components/participant-notes/participant-notes-viewer';
import { ParticipantNotesEditorModal } from '@/components/participant-notes/participant-notes-editor-modal';
import { ParticipantNotesFinalizationDialog } from '@/components/participant-notes/participant-notes-finalization-dialog';

interface ParticipantNotesClientProps {
  sessionId: string;
  subjectId: string;
  subject: any;
  session: any;
  hasContent: boolean;
  contentFinalized: boolean;
  initialCompleted: boolean;
  initialCompletion: any;
  initialNotesData: any;
}

export function ParticipantNotesClient({
  sessionId,
  subjectId,
  subject,
  session,
  hasContent,
  contentFinalized,
  initialCompleted,
  initialCompletion,
  initialNotesData,
}: ParticipantNotesClientProps) {
  const [completed, setCompleted] = useState<boolean>(initialCompleted);
  const [completion, setCompletion] = useState<any>(initialCompletion);
  const [isCompleting, setIsCompleting] = useState<boolean>(false);

  const [notesData, setNotesData] = useState<any>(initialNotesData);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [isFinalizeOpen, setIsFinalizeOpen] = useState<boolean>(false);

  // 1. Session Completion Handler
  const handleCompleteSession = async () => {
    if (
      !window.confirm(
        'Are you sure you want to mark this session as COMPLETED? This records official instructional delivery.'
      )
    ) {
      return;
    }

    setIsCompleting(true);
    setError(null);

    try {
      const res = await completeSessionAction(sessionId);
      if (res.success) {
        setCompleted(true);
        setCompletion(res.completion);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to complete session.');
    } finally {
      setIsCompleting(false);
    }
  };

  // 2. Generate Participant Notes Handler
  const handleGenerateNotes = async () => {
    setIsGeneratingNotes(true);
    setError(null);

    try {
      const res = await generateParticipantNotesAction(sessionId);
      if (res.success) {
        setNotesData((prev: any) => ({
          ...prev,
          hasNotes: true,
          notes: res.note,
          currentVersion: res.version,
          versions: [res.version, ...(prev?.versions || [])],
        }));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate participant notes.');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const handleNotesSaved = (newVersion: any) => {
    setNotesData((prev: any) => ({
      ...prev,
      currentVersion: newVersion,
      versions: [newVersion, ...(prev?.versions || [])],
    }));
  };

  const handleNotesFinalized = (finalizedVersion: any) => {
    setNotesData((prev: any) => ({
      ...prev,
      currentVersion: finalizedVersion,
      finalizedVersion: finalizedVersion,
      versions: prev?.versions?.map((v: any) =>
        v.id === finalizedVersion.id ? finalizedVersion : v
      ),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Global Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Session Completion Status Card */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                completed
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Session Delivery Milestone</h3>
              <p className="text-xs text-muted-foreground">
                {completed
                  ? `Completed on ${new Date(
                      completion?.completedAt || Date.now()
                    ).toLocaleDateString()} at ${new Date(
                      completion?.completedAt || Date.now()
                    ).toLocaleTimeString()}`
                  : 'Mark session completed once instructional delivery is finished'}
              </p>
            </div>
          </div>

          <div>
            {completed ? (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Session Completed
              </span>
            ) : (
              <button
                onClick={handleCompleteSession}
                disabled={isCompleting || !contentFinalized}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm ${
                  contentFinalized
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-muted text-muted-foreground cursor-not-allowed'
                }`}
                title={
                  contentFinalized
                    ? 'Mark session as completed'
                    : 'Finalize session instructional content first'
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                {isCompleting ? 'Completing...' : 'Mark Session Completed'}
              </button>
            )}
          </div>
        </div>

        {!contentFinalized && !completed && (
          <div className="text-[11px] text-muted-foreground bg-muted/20 p-2.5 rounded-lg border border-border/40">
            &bull; Session completion requires an authoritative finalized session content version (v1.0+).
          </div>
        )}
      </div>

      {/* 2. Participant Study Notes Card */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Participant Study Notes</h3>
              <p className="text-xs text-muted-foreground">
                Learner-facing study materials compiled from the finalized session content
              </p>
            </div>
          </div>

          {!notesData?.hasNotes && (
            <button
              onClick={handleGenerateNotes}
              disabled={isGeneratingNotes || !contentFinalized}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm ${
                contentFinalized
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'bg-muted text-muted-foreground cursor-not-allowed'
              }`}
              title={
                contentFinalized
                  ? 'Generate participant notes from finalized content'
                  : 'Finalize session content first to enable note compilation'
              }
            >
              <Sparkles className="h-4 w-4" />
              {isGeneratingNotes ? 'Synthesizing Notes...' : 'Generate Participant Notes'}
            </button>
          )}
        </div>

        {/* If no notes yet */}
        {!notesData?.hasNotes && (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-muted/10 text-center space-y-3">
            <FileText className="h-10 w-10 text-muted-foreground mx-auto" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">
                No Participant Notes Compiled
              </h4>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                {contentFinalized
                  ? 'Session instructional materials are finalized! Click "Generate Participant Notes" to compile clean, learner-facing study notes.'
                  : 'Participant notes can only be compiled from an authoritative, finalized session content version. Please finalize session content above.'}
              </p>
            </div>
          </div>
        )}

        {/* If notes exist: render Viewer */}
        {notesData?.hasNotes && notesData?.currentVersion && (
          <ParticipantNotesViewer
            notes={notesData.notes}
            currentVersion={notesData.currentVersion}
            subject={subject}
            session={session}
            isStale={notesData.isStale}
            staleReason={notesData.staleReason}
            onOpenEditor={() => setIsEditorOpen(true)}
            onOpenFinalize={() => setIsFinalizeOpen(true)}
          />
        )}
      </div>

      {/* Modals */}
      {isEditorOpen && notesData?.notes && notesData?.currentVersion && (
        <ParticipantNotesEditorModal
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          notesId={notesData.notes.id}
          sessionId={sessionId}
          currentVersion={notesData.currentVersion}
          onSaved={handleNotesSaved}
        />
      )}

      {isFinalizeOpen && notesData?.notes && notesData?.currentVersion && (
        <ParticipantNotesFinalizationDialog
          isOpen={isFinalizeOpen}
          onClose={() => setIsFinalizeOpen(false)}
          notesId={notesData.notes.id}
          versionId={notesData.currentVersion.id}
          versionNumber={notesData.currentVersion.versionNumber}
          onFinalized={handleNotesFinalized}
        />
      )}
    </div>
  );
}
