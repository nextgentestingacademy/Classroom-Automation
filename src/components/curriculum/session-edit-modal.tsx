'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  Plus,
  Trash2,
  Sparkles,
  Loader2,
  Check,
  BookOpen,
  AlertTriangle,
} from 'lucide-react';
import type { CurriculumSessionItem } from '@/lib/curriculum/types';
import { regenerateSectionAction } from '@/lib/actions/curriculum';

interface SessionEditModalProps {
  versionId: string;
  session: CurriculumSessionItem;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedSession: CurriculumSessionItem) => void;
}

interface DeleteTarget {
  type: 'OBJECTIVE' | 'TOPIC' | 'SUBTOPIC';
  title: string;
  message: string;
  topicIndex: number;
  subIndex?: number;
  objectiveIndex?: number;
}

export function SessionEditModal({
  versionId,
  session,
  isOpen,
  onClose,
  onSave,
}: SessionEditModalProps) {
  // Deep-cloned isolated local draft state (Defect #3: Zero shared mutable state)
  const [title, setTitle] = useState('');
  const [learningObjectives, setLearningObjectives] = useState<string[]>([]);
  const [prerequisites, setPrerequisites] = useState<string[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [pedagogicalNotes, setPedagogicalNotes] = useState('');

  // Validation State (Defect #5: Comprehensive client validation)
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Selective Regeneration Multi-Step State: IDLE -> REGENERATING -> VALIDATING -> SUCCESS / ERROR
  const [regenStage, setRegenStage] = useState<'IDLE' | 'REGENERATING' | 'VALIDATING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [regenInstructions, setRegenInstructions] = useState('');
  const [regenError, setRegenError] = useState<string | null>(null);

  // Delete Confirmation State
  const [pendingDelete, setPendingDelete] = useState<DeleteTarget | null>(null);

  // Re-initialize isolated deep clone whenever modal opens or active session changes
  useEffect(() => {
    if (isOpen && session) {
      const cloned = JSON.parse(JSON.stringify(session));
      setTitle(cloned.title || '');
      setLearningObjectives(cloned.learningObjectives ? [...cloned.learningObjectives] : []);
      setPrerequisites(cloned.prerequisites ? [...cloned.prerequisites] : []);
      setTopics(cloned.topics ? cloned.topics.map((t: any) => ({
        ...t,
        subtopics: (t.subtopics || []).map((st: any) => typeof st === 'string' ? { title: st } : { ...st })
      })) : []);
      setPedagogicalNotes(cloned.pedagogicalNotes || '');
      setValidationErrors([]);
      setRegenStage('IDLE');
      setRegenError(null);
      setPendingDelete(null);
      setRegenInstructions('');
    }
  }, [isOpen, session]);


  if (!isOpen) return null;

  const isRegenerating = regenStage === 'REGENERATING' || regenStage === 'VALIDATING';

  const handleAddObjective = () => {
    setLearningObjectives((prev) => [...prev, '']);
  };

  const handleObjectiveChange = (index: number, val: string) => {
    setLearningObjectives((prev) => {
      const updated = [...prev];
      updated[index] = val;
      return updated;
    });
  };

  const requestDeleteObjective = (index: number) => {
    setPendingDelete({
      type: 'OBJECTIVE',
      title: 'Confirm Removal: Learning Objective',
      message: 'Are you sure you want to remove this learning objective from the session? You can cancel or discard changes before applying.',
      topicIndex: -1,
      objectiveIndex: index,
    });
  };

  const handleAddTopic = () => {
    setTopics((prev) => [
      ...prev,
      {
        topicNumber: prev.length + 1,
        title: '',
        description: '',
        sequenceOrder: prev.length + 1,
        subtopics: [{ title: '', sequence: 1 }],
      },
    ]);
  };

  const handleTopicTitleChange = (index: number, val: string) => {
    setTopics((prev) =>
      prev.map((t, i) => (i === index ? { ...t, title: val } : t))
    );
  };

  const handleTopicDescChange = (index: number, val: string) => {
    setTopics((prev) =>
      prev.map((t, i) => (i === index ? { ...t, description: val } : t))
    );
  };

  const requestDeleteTopic = (index: number) => {
    const topic = topics[index];
    setPendingDelete({
      type: 'TOPIC',
      title: 'Confirm Removal: Topic',
      message: `Are you sure you want to remove "${topic.title || 'this topic'}"? This will also remove all of its subtopics.`,
      topicIndex: index,
    });
  };

  const handleAddSubtopic = (topicIndex: number) => {
    setTopics((prev) =>
      prev.map((t, i) => {
        if (i !== topicIndex) return t;
        const currentSubs = t.subtopics || [];
        return {
          ...t,
          subtopics: [...currentSubs, { title: '', sequence: currentSubs.length + 1 }],
        };
      })
    );
  };

  const handleSubtopicChange = (
    topicIndex: number,
    subIndex: number,
    val: string
  ) => {
    setTopics((prev) =>
      prev.map((t, i) => {
        if (i !== topicIndex) return t;
        const updatedSubs = (t.subtopics || []).map((st: any, sIdx: number) => {
          if (sIdx !== subIndex) return st;
          return { ...st, title: val };
        });
        return { ...t, subtopics: updatedSubs };
      })
    );
  };

  const requestDeleteSubtopic = (topicIndex: number, subIndex: number) => {
    setPendingDelete({
      type: 'SUBTOPIC',
      title: 'Confirm Removal: Subtopic',
      message: 'Are you sure you want to remove this subtopic?',
      topicIndex,
      subIndex,
    });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    if (pendingDelete.type === 'OBJECTIVE' && pendingDelete.objectiveIndex !== undefined) {
      setLearningObjectives((prev) => prev.filter((_, i) => i !== pendingDelete.objectiveIndex));
    } else if (pendingDelete.type === 'TOPIC') {
      setTopics((prev) => prev.filter((_, i) => i !== pendingDelete.topicIndex));
    } else if (pendingDelete.type === 'SUBTOPIC' && pendingDelete.subIndex !== undefined) {
      setTopics((prev) =>
        prev.map((t, i) => {
          if (i !== pendingDelete.topicIndex) return t;
          return {
            ...t,
            subtopics: (t.subtopics || []).filter((_: any, sIdx: number) => sIdx !== pendingDelete.subIndex),
          };
        })
      );
    }
    setPendingDelete(null);
  };

  const cancelDelete = () => {
    setPendingDelete(null);
  };

  // Discard all changes and close (Defect #3: Discard resets cleanly without mutating parent)
  const handleCancel = () => {
    setValidationErrors([]);
    onClose();
  };

  // Defect #5: Client-side validation ensuring no blank sessions can be saved
  const handleSave = () => {
    const errs: string[] = [];
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      errs.push('Session title cannot be empty.');
    }

    const cleanObjectives = learningObjectives.filter((o) => o.trim().length > 0);
    if (cleanObjectives.length === 0) {
      errs.push('Session must define at least one learning objective.');
    }

    const cleanTopics = topics.filter((t) => t.title && t.title.trim().length > 0);
    if (cleanTopics.length === 0) {
      errs.push('Session must contain at least one topic with a title.');
    } else {
      for (let i = 0; i < cleanTopics.length; i++) {
        const top = cleanTopics[i];
        const subs = (top.subtopics || []).filter((st: any) =>
          typeof st === 'string' ? st.trim().length > 0 : st && st.title && st.title.trim().length > 0
        );
        if (subs.length === 0) {
          errs.push(`Topic ${i + 1} ("${top.title}") must contain at least one subtopic.`);
        }
      }
    }

    if (errs.length > 0) {
      setValidationErrors(errs);
      return;
    }

    setValidationErrors([]);
    onSave({
      ...session,
      title: trimmedTitle,
      learningObjectives: cleanObjectives,
      prerequisites: prerequisites.filter((p) => p.trim().length > 0),
      topics: cleanTopics.map((t, idx) => ({
        ...t,
        topicNumber: idx + 1,
        sequenceOrder: idx + 1,
        subtopics: (t.subtopics || [])
          .filter((st: any) => typeof st === 'string' ? st.trim().length > 0 : st && st.title && st.title.trim().length > 0)
          .map((st: any, sIdx: number) => ({
            title: typeof st === 'string' ? st.trim() : st.title.trim(),
            sequence: sIdx + 1,
          })),
      })),
      pedagogicalNotes,
    });
    onClose();
  };

  const handleSelectiveRegenerate = async () => {
    if (!regenInstructions.trim()) {
      setRegenError('Please provide revision instructions for the AI.');
      return;
    }

    setRegenStage('REGENERATING');
    setRegenError(null);

    try {
      const res = await regenerateSectionAction(
        versionId,
        session.sessionNumber,
        regenInstructions
      );

      setRegenStage('VALIDATING');

      if (res.success && res.regeneratedSession) {
        const revised = res.regeneratedSession;
        setTitle(revised.title);
        if (revised.learningObjectives) {
          setLearningObjectives(revised.learningObjectives);
        }
        if (revised.topics) {
          setTopics(revised.topics.map((t: any) => ({
            ...t,
            subtopics: (t.subtopics || []).map((st: any) => typeof st === 'string' ? { title: st } : { ...st })
          })));
        }
        if (revised.pedagogicalNotes) {
          setPedagogicalNotes(revised.pedagogicalNotes);
        }
        setRegenInstructions('');
        setRegenStage('SUCCESS');
        setValidationErrors([]);
        setTimeout(() => setRegenStage('IDLE'), 6000);
      } else {
        setRegenError(res.error || 'Your regeneration instruction does not contain sufficient relevant content for this session. Existing content has been preserved.');
        setRegenStage('ERROR');
      }
    } catch {
      setRegenError('Failed to selectively regenerate this session. Network or server error.');
      setRegenStage('ERROR');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-edit-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in-0"
    >
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/80">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 id="session-edit-title" className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Edit Session {session.sessionNumber}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {session.sessionType === 'PRACTICAL' ? 'Practical Lab Session' : 'Theory Lecture Session'} • {session.durationHours} Hours (Duration Locked)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close edit modal"
            className="p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 text-xs">
          {/* Validation Error Banner (Defect #5) */}
          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border-2 border-red-500 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-100 space-y-1.5"
            >
              <div className="flex items-center gap-2 font-bold text-xs text-red-700 dark:text-red-300">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>Session Validation Failed</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px] font-medium text-red-900 dark:text-red-200">
                {validationErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Session Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Session Title <span className="text-red-500">*</span>
            </label>
            <input
              id="session-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Imperative Systems Architecture & Compilation"
              className="w-full rounded-md border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-primary shadow-xs"
            />
          </div>

          {/* Learning Objectives */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Learning Objectives <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleAddObjective}
                className="text-xs text-primary hover:underline flex items-center gap-1 font-bold"
              >
                <Plus className="h-3 w-3" /> Add Objective
              </button>
            </div>
            {learningObjectives.map((obj, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 shrink-0">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={obj}
                  onChange={(e) => handleObjectiveChange(idx, e.target.value)}
                  placeholder="State a clear, measurable learning objective..."
                  className="flex-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
                <button
                  type="button"
                  onClick={() => requestDeleteObjective(idx)}
                  aria-label={`Delete objective ${idx + 1}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Topics & Subtopics (Defect #2: High Contrast T1/T2 overhaul) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Topics & Subtopics <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleAddTopic}
                className="text-xs text-primary hover:underline flex items-center gap-1 font-bold"
              >
                <Plus className="h-3 w-3" /> Add Topic
              </button>
            </div>

            {topics.map((t, tIdx) => (
              <div
                key={tIdx}
                className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-100/90 dark:bg-slate-800/80 space-y-3 shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-black tracking-wide bg-slate-200 dark:bg-slate-700 text-slate-950 dark:text-slate-50 border border-slate-300 dark:border-slate-600 shadow-xs shrink-0">
                    Topic {tIdx + 1}
                  </span>
                  <input
                    type="text"
                    value={t.title}
                    onChange={(e) => handleTopicTitleChange(tIdx, e.target.value)}
                    placeholder="Topic Title..."
                    className="flex-1 rounded-md border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary font-bold shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => requestDeleteTopic(tIdx)}
                    aria-label={`Delete topic ${tIdx + 1}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Subtopics List */}
                <div className="pl-4 sm:pl-6 space-y-2 border-l-2 border-slate-200 dark:border-slate-700 ml-2">
                  {t.subtopics && t.subtopics.map((st: any, sIdx: number) => (
                    <div key={sIdx} className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 shrink-0">
                        ST{sIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={typeof st === 'string' ? st : st.title}
                        onChange={(e) =>
                          handleSubtopicChange(tIdx, sIdx, e.target.value)
                        }
                        placeholder="Subtopic..."
                        className="flex-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => requestDeleteSubtopic(tIdx, sIdx)}
                        aria-label={`Delete subtopic ${sIdx + 1}`}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAddSubtopic(tIdx)}
                    className="text-[11px] text-primary hover:text-primary/80 flex items-center gap-1 pt-1 font-bold"
                  >
                    <Plus className="h-3 w-3" /> Add subtopic
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Selective AI Regeneration Section */}
          <div className="p-4 rounded-xl border-2 border-primary/40 bg-primary/5 dark:bg-primary/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-primary" />
                Selective AI Regeneration
              </span>
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Regenerates only Session {session.sessionNumber}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Provide instructions to re-synthesize this session without changing session duration or altering other sessions.
            </p>
            <div className="flex gap-2">
              <input
                id="session-regen-input"
                type="text"
                value={regenInstructions}
                onChange={(e) => setRegenInstructions(e.target.value)}
                placeholder="e.g. Focus specifically on variables, constants and data types"
                className="flex-1 rounded-md border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:ring-2 focus:ring-primary shadow-xs"
                disabled={isRegenerating}
              />
              <button
                type="button"
                onClick={handleSelectiveRegenerate}
                disabled={isRegenerating || !regenInstructions.trim()}
                className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-1.5 transition-colors shadow-sm"
              >
                {regenStage === 'REGENERATING' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Regenerating...
                  </>
                ) : regenStage === 'VALIDATING' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Validating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Regenerate
                  </>
                )}
              </button>
            </div>

            {/* Status & Error Messages */}
            {regenStage === 'SUCCESS' && (
              <p className="text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1.5 animate-in fade-in-0">
                <Check className="h-4 w-4 text-emerald-600" />
                Session regenerated successfully. Review the changes below and click Apply Changes to save.
              </p>
            )}

            {regenError && (
              <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/60 border-2 border-red-400 dark:border-red-800 text-red-950 dark:text-red-100 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>{regenError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer (Defect #3: Discard / Apply Changes) */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 flex items-center justify-end space-x-2.5">
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Check className="h-4 w-4" />
            Apply Changes
          </button>
        </div>
      </div>

      {/* Delete Confirmation Accessible Dialog */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border-2 border-slate-300 dark:border-slate-700 p-5 max-w-sm w-full shadow-2xl space-y-4 animate-in fade-in-0 zoom-in-95">
            <div className="flex items-start space-x-3">
              <div className="p-2 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 id="delete-dialog-title" className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {pendingDelete.title}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                  {pendingDelete.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={cancelDelete}
                className="px-3.5 py-1.5 rounded-lg border-2 border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors shadow-sm"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
