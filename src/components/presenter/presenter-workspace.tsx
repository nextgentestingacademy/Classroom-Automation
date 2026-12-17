'use client';

import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Clock,
  Edit2,
  ShieldCheck,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Layers,
  FileText,
  Code2,
  CheckCircle2,
} from 'lucide-react';
import { PresenterTeleprompter } from './presenter-teleprompter';
import { PracticalDemoCard } from './practical-demo-card';
import { SessionContentEditorModal } from './session-content-editor-modal';
import { SessionFinalizationDialog } from './session-finalization-dialog';
import type {
  SessionContentTree,
  TheorySessionContentTree,
  PracticalSessionContentTree,
  SessionValidationSummary,
} from '@/lib/session-content/types';
import {
  updateSessionContentDraftAction,
  finalizeSessionContentAction,
  regenerateSectionAction,
} from '@/lib/actions/session-content';
import { completeSessionAction } from '@/lib/actions/participant-notes';

interface PresenterWorkspaceProps {
  subject: any;
  session: any;
  initialContent: SessionContentTree;
  currentVersion: any;
  versions: any[];
  isStale: boolean;
  staleReason?: string;
}

export function PresenterWorkspace({
  subject,
  session,
  initialContent,
  currentVersion,
  versions,
  isStale,
  staleReason,
}: PresenterWorkspaceProps) {
  const [content, setContent] = useState<SessionContentTree>(initialContent);
  const [activeVersionNumber, setActiveVersionNumber] = useState<string>(
    currentVersion?.versionNumber || '0.1'
  );
  const [isAuthoritative, setIsAuthoritative] = useState<boolean>(
    Boolean(currentVersion?.isAuthoritative)
  );

  const [activeSectionIdx, setActiveSectionIdx] = useState<number>(0);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [isFinalizeOpen, setIsFinalizeOpen] = useState<boolean>(false);

  // Completion state
  const [isCompleted, setIsCompleted] = useState<boolean>(Boolean(session?.isCompleted));
  const [isCompleting, setIsCompleting] = useState<boolean>(false);

  const handleCompleteSession = async () => {
    if (!window.confirm('Mark this session as COMPLETED? This records official instructional delivery.')) return;
    setIsCompleting(true);
    try {
      const res = await completeSessionAction(session.id);
      if (res.success) {
        setIsCompleted(true);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to complete session.');
    } finally {
      setIsCompleting(false);
    }
  };

  const isTheory = content.sessionType === 'THEORY';
  const theoryContent = isTheory ? (content as TheorySessionContentTree) : null;
  const practicalContent = !isTheory ? (content as PracticalSessionContentTree) : null;

  const totalSections = isTheory
    ? theoryContent?.sections.length || 0
    : practicalContent?.activities.length || 0;

  // Timer interval effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const handleSaveDraft = async (updated: SessionContentTree) => {
    const result = await updateSessionContentDraftAction(
      currentVersion.id,
      updated,
      activeVersionNumber
    );
    setContent(updated);
    setActiveVersionNumber(result.versionNumber);
  };

  const handleFinalizeConfirm = async () => {
    const result = await finalizeSessionContentAction(
      currentVersion.id,
      activeVersionNumber
    );
    setActiveVersionNumber(result.finalizedVersionNumber);
    setIsAuthoritative(true);
  };

  const handleRegenerateSection = async (sectionNumber: number, feedback?: string) => {
    const result = await regenerateSectionAction(
      currentVersion.id,
      sectionNumber,
      feedback
    );
    setContent(result.updatedContent);
    setActiveVersionNumber(result.versionNumber);
  };

  const validationSummary: SessionValidationSummary = currentVersion?.validationFindings || {
    deterministicValid: true,
    errors: [],
    warnings: [],
    qualityFindings: [],
    canFinalize: !isAuthoritative,
    qualityScore: currentVersion?.qualityScore || 90,
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      {/* Top Header Bar */}
      <header className="h-16 px-6 border-b border-border/80 bg-card flex items-center justify-between flex-shrink-0 z-20">
        <div className="flex items-center space-x-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-xs">
            {session.sessionNumber}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-foreground">
                Session {session.sessionNumber}: {session.title}
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary uppercase">
                {content.sessionType}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                isAuthoritative
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
              }`}>
                v{activeVersionNumber} {isAuthoritative ? '(Approved)' : '(Draft)'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {subject.code} &bull; {subject.name} &bull; {session.durationHours} hrs
            </p>
          </div>
        </div>

        {/* Controls & Presentation Tools */}
        <div className="flex items-center space-x-3">
          {/* Timer Display */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-muted/30 text-xs">
            <span className="font-mono font-bold text-foreground">
              {formatTimer(timerSeconds)}
            </span>
            <span className="text-[10px] text-muted-foreground">
              / {Math.round(session.durationHours * 60)}m
            </span>
            <button
              type="button"
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              className="p-1 rounded-md text-primary hover:bg-muted transition-colors"
              title={isTimerRunning ? 'Pause Timer' : 'Start Timer'}
            >
              {isTimerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsTimerRunning(false);
                setTimerSeconds(0);
              }}
              className="p-1 rounded-md text-muted-foreground hover:bg-muted transition-colors"
              title="Reset Timer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          {/* Font Size Selector (for teleprompter readability) */}
          <div className="flex items-center rounded-lg border border-border bg-muted/30 p-0.5 text-xs font-semibold text-muted-foreground">
            {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setFontSize(size)}
                className={`px-2 py-1 rounded capitalize transition-colors ${
                  fontSize === size ? 'bg-card text-foreground shadow-sm' : 'hover:text-foreground'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          {/* Edit Draft Button */}
          <button
            type="button"
            onClick={() => setIsEditorOpen(true)}
            className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors flex items-center gap-1.5"
          >
            <Edit2 className="h-3.5 w-3.5 text-primary" />
            {isAuthoritative ? 'View Content' : 'Edit Draft'}
          </button>

          {/* Finalize Button */}
          {!isAuthoritative && (
            <button
              type="button"
              onClick={() => setIsFinalizeOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Finalize v1.0
            </button>
          )}

          {/* Complete Session Button */}
          {isAuthoritative && (
            <button
              type="button"
              onClick={handleCompleteSession}
              disabled={isCompleting || isCompleted}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm ${
                isCompleted
                  ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 cursor-default'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCompleted ? 'Completed' : isCompleting ? 'Completing...' : 'Complete Session'}
            </button>
          )}

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Presenter Mode'}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Stale Warning Banner */}
      {isStale && (
        <div className="px-6 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <strong>Curriculum Update Notice:</strong> {staleReason}
          </span>
          <button
            type="button"
            onClick={() => setIsEditorOpen(true)}
            className="text-[11px] font-bold text-amber-700 dark:text-amber-300 underline"
          >
            Review & Align Content
          </button>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Navigation Outline Drawer */}
        <aside className="w-80 border-r border-border/80 bg-muted/20 flex flex-col overflow-hidden flex-shrink-0">
          <div className="p-4 border-b border-border/60">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-primary" />
              Lecture Delivery Outline
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {totalSections} planned {isTheory ? 'sections' : 'activities'} &bull; {Math.round(session.durationHours * 60)} mins
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {isTheory &&
              theoryContent?.sections.map((sec, idx) => (
                <button
                  key={sec.sectionNumber}
                  type="button"
                  onClick={() => setActiveSectionIdx(idx)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-start space-x-2.5 ${
                    activeSectionIdx === idx
                      ? 'bg-card border border-primary/30 shadow-sm text-foreground font-semibold'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  }`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold flex-shrink-0 mt-0.5 ${
                    activeSectionIdx === idx
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {sec.sectionNumber}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs">{sec.title}</p>
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="h-2.5 w-2.5" /> {sec.estimatedMinutes} mins
                    </span>
                  </div>
                </button>
              ))}

            {!isTheory &&
              practicalContent?.activities.map((act, idx) => (
                <button
                  key={act.activityNumber}
                  type="button"
                  onClick={() => setActiveSectionIdx(idx)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-start space-x-2.5 ${
                    activeSectionIdx === idx
                      ? 'bg-card border border-primary/30 shadow-sm text-foreground font-semibold'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  }`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold flex-shrink-0 mt-0.5 ${
                    activeSectionIdx === idx
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {act.activityNumber}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs">{act.title}</p>
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="h-2.5 w-2.5" /> {act.estimatedMinutes} mins
                    </span>
                  </div>
                </button>
              ))}
          </div>
        </aside>

        {/* Center Presentation Teleprompter / Code Pane */}
        <main className="flex-1 overflow-y-auto p-8 max-w-5xl mx-auto w-full">
          {isTheory && theoryContent?.sections[activeSectionIdx] && (
            <PresenterTeleprompter
              section={theoryContent.sections[activeSectionIdx]}
              fontSize={fontSize}
            />
          )}

          {!isTheory && practicalContent?.activities[activeSectionIdx] && (
            <PracticalDemoCard
              activity={practicalContent.activities[activeSectionIdx]}
              programmingLanguage={subject.programmingLanguage}
            />
          )}
        </main>
      </div>

      {/* Bottom Pacing & Navigation Bar */}
      <footer className="h-16 px-6 border-t border-border/80 bg-card flex items-center justify-between flex-shrink-0 z-20">
        <button
          type="button"
          disabled={activeSectionIdx === 0}
          onClick={() => setActiveSectionIdx((prev) => Math.max(0, prev - 1))}
          className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous {isTheory ? 'Section' : 'Activity'}
        </button>

        <div className="flex items-center space-x-2 text-xs text-muted-foreground">
          <span>
            {activeSectionIdx + 1} of {totalSections}
          </span>
          <div className="w-32 h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{
                width: `${((activeSectionIdx + 1) / totalSections) * 100}%`,
              }}
            />
          </div>
        </div>

        <button
          type="button"
          disabled={activeSectionIdx === totalSections - 1}
          onClick={() => setActiveSectionIdx((prev) => Math.min(totalSections - 1, prev + 1))}
          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 shadow-sm"
        >
          Next {isTheory ? 'Section' : 'Activity'}
          <ChevronRight className="h-4 w-4" />
        </button>
      </footer>

      {/* Modals */}
      <SessionContentEditorModal
        isOpen={isEditorOpen}
        content={content}
        versionNumber={activeVersionNumber}
        isReadOnly={isAuthoritative}
        onClose={() => setIsEditorOpen(false)}
        onSave={handleSaveDraft}
        onRegenerateSection={handleRegenerateSection}
      />

      <SessionFinalizationDialog
        isOpen={isFinalizeOpen}
        versionNumber={activeVersionNumber}
        summary={validationSummary}
        onClose={() => setIsFinalizeOpen(false)}
        onConfirmFinalize={handleFinalizeConfirm}
      />
    </div>
  );
}
