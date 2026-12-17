'use client';

import React, { useState } from 'react';
import {
  X,
  Save,
  Clock,
  Sparkles,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import type {
  SessionContentTree,
  TheorySessionContentTree,
  TheoryContentSectionItem,
  PracticalSessionContentTree,
  PracticalActivityItem,
} from '@/lib/session-content/types';

interface SessionContentEditorModalProps {
  isOpen: boolean;
  content: SessionContentTree;
  versionNumber: string;
  isReadOnly: boolean;
  onClose: () => void;
  onSave: (updatedContent: SessionContentTree) => Promise<void>;
  onRegenerateSection?: (sectionNumber: number, feedback?: string) => Promise<void>;
}

export function SessionContentEditorModal({
  isOpen,
  content,
  versionNumber,
  isReadOnly,
  onClose,
  onSave,
  onRegenerateSection,
}: SessionContentEditorModalProps) {
  const [draftContent, setDraftContent] = useState<SessionContentTree>(
    JSON.parse(JSON.stringify(content))
  );
  const [activeTab, setActiveTab] = useState<number>(0);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [regenFeedback, setRegenFeedback] = useState<string>('');

  if (!isOpen) return null;

  const isTheory = draftContent.sessionType === 'THEORY';
  const theoryContent = isTheory ? (draftContent as TheorySessionContentTree) : null;
  const practicalContent = !isTheory ? (draftContent as PracticalSessionContentTree) : null;

  const handleTheorySectionChange = (
    idx: number,
    field: keyof TheoryContentSectionItem,
    value: any
  ) => {
    if (!theoryContent) return;
    const updatedSections = [...theoryContent.sections];
    updatedSections[idx] = {
      ...updatedSections[idx],
      [field]: value,
    };
    setDraftContent({
      ...theoryContent,
      sections: updatedSections,
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(draftContent);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegenerate = async (sectionNumber: number) => {
    if (!onRegenerateSection) return;
    setIsRegenerating(true);
    try {
      await onRegenerateSection(sectionNumber, regenFeedback);
      setRegenFeedback('');
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-card rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-border/80 bg-muted/40">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-foreground">
                Edit Session Content &bull; v{versionNumber}
              </h2>
              {isReadOnly && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center gap-1">
                  <Lock className="h-2.5 w-2.5" /> Read-Only (Finalized)
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Session {draftContent.sessionNumber}: {draftContent.sessionTitle} ({draftContent.durationHours} hrs)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Capacity Invariant Info Banner */}
        <div className="px-5 py-2.5 bg-primary/5 border-b border-primary/20 flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            Configured Session Duration: <strong>{draftContent.durationHours} hours ({Math.round(draftContent.durationHours * 60)} mins)</strong>
          </span>
          <span className="text-[11px] text-muted-foreground italic">
            Session number and overall duration are immutable curriculum invariants.
          </span>
        </div>

        {/* Navigation Tabs (Sections or Activities) */}
        <div className="flex items-center gap-1.5 px-5 pt-3 border-b border-border/60 overflow-x-auto bg-muted/20">
          {isTheory &&
            theoryContent?.sections.map((sec, idx) => (
              <button
                key={sec.sectionNumber}
                type="button"
                onClick={() => setActiveTab(idx)}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
                  activeTab === idx
                    ? 'border-primary text-primary bg-card'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Sec {sec.sectionNumber}: {sec.title.slice(0, 18)}...
              </button>
            ))}

          {!isTheory &&
            practicalContent?.activities.map((act, idx) => (
              <button
                key={act.activityNumber}
                type="button"
                onClick={() => setActiveTab(idx)}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
                  activeTab === idx
                    ? 'border-primary text-primary bg-card'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Act {act.activityNumber}: {act.title.slice(0, 18)}...
              </button>
            ))}
        </div>

        {/* Editor Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isTheory && theoryContent?.sections[activeTab] && (
            <div className="space-y-4 text-xs">
              {/* Title & Estimated Minutes */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2 space-y-1">
                  <label className="font-semibold text-foreground">Section Title</label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={theoryContent.sections[activeTab].title}
                    onChange={(e) =>
                      handleTheorySectionChange(activeTab, 'title', e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-1 focus:ring-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Estimated Minutes</label>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={theoryContent.sections[activeTab].estimatedMinutes}
                    onChange={(e) =>
                      handleTheorySectionChange(
                        activeTab,
                        'estimatedMinutes',
                        Number(e.target.value) || 0
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-1 focus:ring-primary outline-none"
                  />
                </div>
              </div>

              {/* Spoken Script */}
              <div className="space-y-1">
                <label className="font-semibold text-foreground flex items-center justify-between">
                  <span>Verbatim Spoken Narration (Read-Aloud Script)</span>
                  <span className="text-[10px] text-muted-foreground">
                    {theoryContent.sections[activeTab].spokenScript.split(/\s+/).length} words
                  </span>
                </label>
                <textarea
                  rows={8}
                  disabled={isReadOnly}
                  value={theoryContent.sections[activeTab].spokenScript}
                  onChange={(e) =>
                    handleTheorySectionChange(activeTab, 'spokenScript', e.target.value)
                  }
                  className="w-full p-3 rounded-xl border border-border bg-background font-serif text-sm leading-relaxed focus:ring-1 focus:ring-primary outline-none resize-y"
                />
              </div>

              {/* Board Work */}
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Board Work / Architecture Diagram Notes</label>
                <textarea
                  rows={3}
                  disabled={isReadOnly}
                  value={theoryContent.sections[activeTab].boardWork || ''}
                  onChange={(e) =>
                    handleTheorySectionChange(activeTab, 'boardWork', e.target.value)
                  }
                  placeholder="Diagrams, math formulas, or pseudo-code to sketch..."
                  className="w-full p-2.5 rounded-lg border border-border bg-background font-mono text-xs focus:ring-1 focus:ring-primary outline-none"
                />
              </div>

              {/* Selective Section Regeneration Control */}
              {!isReadOnly && onRegenerateSection && (
                <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Selective Section Regeneration
                  </div>
                  <p className="text-muted-foreground text-[11px]">
                    Re-synthesizes this section while keeping the rest of the draft untouched.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Optional feedback: e.g., include an analogy comparing memory to a library..."
                      value={regenFeedback}
                      onChange={(e) => setRegenFeedback(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-border bg-background text-xs outline-none"
                    />
                    <button
                      type="button"
                      disabled={isRegenerating}
                      onClick={() =>
                        handleRegenerate(theoryContent.sections[activeTab].sectionNumber)
                      }
                      className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors flex items-center gap-1"
                    >
                      <Sparkles className="h-3 w-3" />
                      {isRegenerating ? 'Regenerating...' : 'Regenerate Section'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {!isTheory && practicalContent?.activities[activeTab] && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2 space-y-1">
                  <label className="font-semibold text-foreground">Activity Title</label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={practicalContent.activities[activeTab].title}
                    onChange={(e) => {
                      const updated = [...practicalContent.activities];
                      updated[activeTab].title = e.target.value;
                      setDraftContent({ ...practicalContent, activities: updated });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Estimated Minutes</label>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={practicalContent.activities[activeTab].estimatedMinutes}
                    onChange={(e) => {
                      const updated = [...practicalContent.activities];
                      updated[activeTab].estimatedMinutes = Number(e.target.value) || 0;
                      setDraftContent({ ...practicalContent, activities: updated });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Objective</label>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  value={practicalContent.activities[activeTab].objective}
                  onChange={(e) => {
                    const updated = [...practicalContent.activities];
                    updated[activeTab].objective = e.target.value;
                    setDraftContent({ ...practicalContent, activities: updated });
                  }}
                  className="w-full p-2.5 rounded-lg border border-border bg-background text-xs outline-none"
                />
              </div>

              {practicalContent.activities[activeTab].problems &&
                practicalContent.activities[activeTab].problems!.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <label className="font-semibold text-foreground">Demonstration Code</label>
                    <textarea
                      rows={10}
                      disabled={isReadOnly}
                      value={practicalContent.activities[activeTab].problems![0].code}
                      onChange={(e) => {
                        const updated = [...practicalContent.activities];
                        updated[activeTab].problems![0].code = e.target.value;
                        setDraftContent({ ...practicalContent, activities: updated });
                      }}
                      className="w-full p-3 rounded-lg border border-border bg-zinc-950 text-emerald-300 font-mono text-xs leading-relaxed outline-none"
                    />
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between p-4 border-t border-border/80 bg-muted/30">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          {!isReadOnly && (
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Save className="h-3.5 w-3.5" />
              {isSaving ? 'Saving Changes...' : 'Save Draft Edits'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
