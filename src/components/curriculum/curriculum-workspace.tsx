'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
  ArrowLeft,
  FileText,
  GitBranch,
  Loader2,
  Lock,
  RefreshCw,
  AlertCircle,
  X,
  BookOpen,
} from 'lucide-react';
import type { Subject } from '@/lib/db/schema/subjects';
import type {
  CurriculumTrackType,
  StructuredCurriculumTree,
  CurriculumSessionItem,
  ValidationSummary,
  CurriculumQualityReviewRecord,
} from '@/lib/curriculum/types';
import type { CurriculumScenarioDecision } from '@/lib/curriculum/decision';
import { CurriculumValidationCard } from './curriculum-validation-card';
import { CurriculumTreeViewer } from './curriculum-tree-viewer';
import { SessionEditModal } from './session-edit-modal';
import { CurriculumApprovalDialog } from './curriculum-approval-dialog';
import {
  generateCurriculumAction,
  updateCurriculumDraftAction,
  approveCurriculumAction,
  createDraftFromApprovedAction,
  getCurriculumAction,
  rerunQualityReviewAction,
} from '@/lib/actions/curriculum';

interface CurriculumWorkspaceProps {
  subject: Subject;
  initialTheoryData: any;
  initialPracticalData: any;
  theoryDecision: CurriculumScenarioDecision;
  practicalDecision: CurriculumScenarioDecision;
}

interface TrackState {
  curriculum: any;
  currentVersion: any;
  versions: any[];
  tree: StructuredCurriculumTree | null;
  validationSummary: ValidationSummary | null;
  reviewHistory: CurriculumQualityReviewRecord[];
}

export function CurriculumWorkspace({
  subject,
  initialTheoryData,
  initialPracticalData,
  theoryDecision,
  practicalDecision,
}: CurriculumWorkspaceProps) {
  // Active Track Tab (Default to Theory if required, else Practical)
  const defaultTrack: CurriculumTrackType = subject.theoryRequired
    ? 'THEORY'
    : 'PRACTICAL';
  const [activeTrack, setActiveTrack] = useState<CurriculumTrackType>(defaultTrack);

  // Multi-track state preserving Theory and Practical curricula independently
  const [tracksData, setTracksData] = useState<Record<CurriculumTrackType, TrackState>>({
    THEORY: {
      curriculum: initialTheoryData?.curriculum || null,
      currentVersion: initialTheoryData?.currentVersion || null,
      versions: initialTheoryData?.versions || [],
      tree: (initialTheoryData?.currentVersion?.structureSnapshot as StructuredCurriculumTree) || null,
      validationSummary: (initialTheoryData?.currentVersion?.validationFindings as ValidationSummary) || null,
      reviewHistory: (initialTheoryData?.reviewHistory as CurriculumQualityReviewRecord[]) || [],
    },
    PRACTICAL: {
      curriculum: initialPracticalData?.curriculum || null,
      currentVersion: initialPracticalData?.currentVersion || null,
      versions: initialPracticalData?.versions || [],
      tree: (initialPracticalData?.currentVersion?.structureSnapshot as StructuredCurriculumTree) || null,
      validationSummary: (initialPracticalData?.currentVersion?.validationFindings as ValidationSummary) || null,
      reviewHistory: (initialPracticalData?.reviewHistory as CurriculumQualityReviewRecord[]) || [],
    },
  });

  // Active track's state
  const activeDecision = activeTrack === 'THEORY' ? theoryDecision : practicalDecision;
  const currentTrackState = tracksData[activeTrack];
  const curriculum = currentTrackState.curriculum;
  const currentVersion = currentTrackState.currentVersion;
  const versions = currentTrackState.versions;
  const tree = currentTrackState.tree;
  const validationSummary = currentTrackState.validationSummary;
  const reviewHistory = currentTrackState.reviewHistory;

  // UI state
  const [isGenerating, setIsGenerating] = useState(false);
  const isGeneratingRef = useRef(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const isReviewingRef = useRef(false);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [generationStep, setGenerationStep] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  // Authoritative Reference Textbook state
  const [useReferenceBook, setUseReferenceBook] = useState(false);
  const [referenceBookName, setReferenceBookName] = useState('');
  const [referenceBookAuthor, setReferenceBookAuthor] = useState('');

  // Auto-dismiss transient success message after 5 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Keep error messages (e.g., timeout, auth, quota, validation) visible until dismissed or retried.

  // Auto-dismiss transient warning message after 8 seconds
  useEffect(() => {
    if (warningMessage) {
      const timer = setTimeout(() => {
        setWarningMessage(null);
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [warningMessage]);

  // Edit Modal & Approval Dialog state
  const [editingSession, setEditingSession] = useState<CurriculumSessionItem | null>(null);
  const [isApprovalOpen, setIsApprovalOpen] = useState(false);
  const [isApproving, setIsApproving] = useState(false);

  // Switch Track Handler — seamlessly toggles without resetting client state
  const handleTrackSwitch = async (newTrack: CurriculumTrackType) => {
    setActiveTrack(newTrack);
    setErrorMessage(null);
    setSuccessMessage(null);
    setWarningMessage(null);
    setReviewFeedback(null);

    // If target track has no local curriculum, query server action in case it was generated earlier
    if (!tracksData[newTrack].curriculum && !tracksData[newTrack].tree) {
      try {
        const latest = await getCurriculumAction(subject.id, newTrack);
        if (latest?.curriculum && latest?.currentVersion) {
          const cv = latest.currentVersion;
          setTracksData((prev) => ({
            ...prev,
            [newTrack]: {
              curriculum: latest.curriculum,
              currentVersion: cv,
              versions: latest.versions || [],
              tree: (cv.structureSnapshot as StructuredCurriculumTree) || null,
              validationSummary: (cv.validationFindings as ValidationSummary) || null,
              reviewHistory: (latest.reviewHistory as CurriculumQualityReviewRecord[]) || [],
            },
          }));
        }
      } catch {
        // Track not yet synthesized
      }
    }
  };

  // Switch Version Handler
  const handleVersionSelect = (versionId: string) => {
    const selected = tracksData[activeTrack].versions.find((v) => v.id === versionId);
    if (selected) {
      setTracksData((prev) => ({
        ...prev,
        [activeTrack]: {
          ...prev[activeTrack],
          currentVersion: selected,
          tree: selected.structureSnapshot as StructuredCurriculumTree,
          validationSummary: selected.validationFindings as ValidationSummary,
        },
      }));
    }
  };

  // 1. Generation Handler (synchronous ref guard prevents duplicate requests before re-render)
  const handleGenerate = async () => {
    if (isGeneratingRef.current) {
      return;
    }
    if (useReferenceBook) {
      if (!referenceBookName.trim() || !referenceBookAuthor.trim()) {
        setErrorMessage('Both book name and author name are required when reference textbook verification is enabled.');
        return;
      }
    }

    isGeneratingRef.current = true;
    setIsGenerating(true);
    setGenerationStep('Analyzing course parameters & syllabus context...');
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      setGenerationStep(
        `Generating accredited curriculum with Gemini (${activeDecision.scenario}). This may take up to a minute or two — please do not close or refresh this page...`
      );
      const result = await generateCurriculumAction(subject.id, activeTrack, {
        useReferenceBook,
        referenceBookName: referenceBookName.trim() || undefined,
        referenceBookAuthor: referenceBookAuthor.trim() || undefined,
      });

      if (
        !result.success ||
        !result.curriculumId ||
        !result.versionId ||
        !result.versionNumber ||
        !result.tree ||
        !result.summary
      ) {
        setErrorMessage(result.error || 'Curriculum generation failed.');
        return;
      }

      const newVersion = {
        id: result.versionId,
        versionNumber: result.versionNumber,
        status: 'READY_FOR_REVIEW',
        isAuthoritative: false,
        structureSnapshot: result.tree,
        validationFindings: result.summary,
        createdAt: new Date().toISOString(),
      };

      setTracksData((prev) => ({
        ...prev,
        [activeTrack]: {
          curriculum: { id: result.curriculumId },
          currentVersion: newVersion,
          tree: result.tree!,
          validationSummary: result.summary!,
          reviewHistory: result.reviewHistory || [],
          versions: [
            newVersion,
            ...(prev[activeTrack].versions || []).filter((v) => v.id !== result.versionId),
          ],
        },
      }));
      setReviewFeedback(null);

      if (result.warning || result.isMockFallback) {
        setWarningMessage(
          result.warning ||
            'Live Gemini API key is not configured. Curriculum generation is currently using mock/demo data.'
        );
        setSuccessMessage(null);
      } else {
        setSuccessMessage(`Curriculum generated successfully (Version ${result.versionNumber})!`);
        setWarningMessage(null);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      isGeneratingRef.current = false;
      setIsGenerating(false);
      setGenerationStep(null);
    }
  };

  // 2. Session Edit Save Handler (with automatic post-edit quality revalidation)
  const handleSaveSession = async (updatedSession: CurriculumSessionItem) => {
    if (!tree || !currentVersion) return;

    const updatedModules = tree.modules.map((mod) => ({
      ...mod,
      sessions: mod.sessions.map((s) =>
        s.sessionNumber === updatedSession.sessionNumber ? updatedSession : s
      ),
    }));

    const updatedTree: StructuredCurriculumTree = {
      ...tree,
      modules: updatedModules,
    };

    setErrorMessage(null);
    setReviewFeedback(null);
    isReviewingRef.current = true;
    setIsReviewing(true);

    try {
      const res = await updateCurriculumDraftAction(currentVersion.id, updatedTree);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to save changes.');
        return;
      }

      setTracksData((prev) => {
        const updatedVersion = {
          ...prev[activeTrack].currentVersion,
          versionNumber: res.versionNumber,
          structureSnapshot: updatedTree,
          validationFindings: res.summary,
        };
        return {
          ...prev,
          [activeTrack]: {
            ...prev[activeTrack],
            tree: updatedTree,
            currentVersion: updatedVersion,
            validationSummary: res.summary,
            reviewHistory: res.reviewHistory || prev[activeTrack].reviewHistory,
            versions: prev[activeTrack].versions.map((v) =>
              v.id === updatedVersion.id ? updatedVersion : v
            ),
          },
        };
      });

      if (res.autoRevalidated) {
        setSuccessMessage(`Changes saved (Draft v${res.versionNumber}) and quality review completed.`);
        setReviewFeedback({
          type: 'success',
          message: 'Quality review completed successfully.',
        });
      } else if (res.reviewError) {
        setWarningMessage(
          `Changes saved (Draft v${res.versionNumber}), but automatic quality revalidation could not complete.`
        );
        setReviewFeedback({
          type: 'error',
          message:
            res.reviewError ||
            'Quality review could not be completed. Your curriculum changes have been preserved. Please retry.',
        });
      } else {
        setSuccessMessage(`Changes saved (New Draft v${res.versionNumber}).`);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      isReviewingRef.current = false;
      setIsReviewing(false);
    }
  };

  // 2b. Manual Re-run Quality Review Handler (duplicate-request guarded)
  const handleRerunQualityReview = async () => {
    if (!currentVersion || isReviewingRef.current) return;

    isReviewingRef.current = true;
    setIsReviewing(true);
    setReviewFeedback(null);
    setErrorMessage(null);

    try {
      const res = await rerunQualityReviewAction(currentVersion.id, 'MANUAL');

      if (res.reviewHistory) {
        setTracksData((prev) => ({
          ...prev,
          [activeTrack]: {
            ...prev[activeTrack],
            reviewHistory: res.reviewHistory!,
          },
        }));
      }

      if (!res.success || !res.summary) {
        if (res.summary) {
          setTracksData((prev) => ({
            ...prev,
            [activeTrack]: {
              ...prev[activeTrack],
              validationSummary: res.summary!,
              currentVersion: prev[activeTrack].currentVersion
                ? { ...prev[activeTrack].currentVersion, validationFindings: res.summary }
                : prev[activeTrack].currentVersion,
            },
          }));
        }
        setReviewFeedback({
          type: 'error',
          message:
            res.error ||
            'Quality review could not be completed. Your curriculum changes have been preserved. Please retry.',
        });
        return;
      }

      setTracksData((prev) => {
        const updatedVersion = prev[activeTrack].currentVersion
          ? {
              ...prev[activeTrack].currentVersion,
              validationFindings: res.summary,
            }
          : prev[activeTrack].currentVersion;
        return {
          ...prev,
          [activeTrack]: {
            ...prev[activeTrack],
            currentVersion: updatedVersion,
            validationSummary: res.summary!,
            reviewHistory: res.reviewHistory || prev[activeTrack].reviewHistory,
            versions: prev[activeTrack].versions.map((v) =>
              updatedVersion && v.id === updatedVersion.id ? updatedVersion : v
            ),
          },
        };
      });

      setReviewFeedback({
        type: 'success',
        message: 'Quality review completed successfully.',
      });
    } catch {
      setReviewFeedback({
        type: 'error',
        message:
          'Quality review could not be completed. Your curriculum changes have been preserved. Please retry.',
      });
    } finally {
      isReviewingRef.current = false;
      setIsReviewing(false);
    }
  };

  // 3. Confirm Approval Handler
  const handleConfirmApproval = async () => {
    if (!currentVersion) return;

    setIsApproving(true);
    setErrorMessage(null);
    try {
      const res = await approveCurriculumAction(
        currentVersion.id,
        currentVersion.versionNumber
      );
      if (!res.success) {
        setErrorMessage(res.error || 'Approval failed.');
        return;
      }

      setTracksData((prev) => {
        const approvedVersion = {
          ...prev[activeTrack].currentVersion,
          versionNumber: res.approvedVersionNumber,
          status: 'APPROVED',
          isAuthoritative: true,
        };
        return {
          ...prev,
          [activeTrack]: {
            ...prev[activeTrack],
            curriculum: { ...prev[activeTrack].curriculum, status: 'APPROVED' },
            currentVersion: approvedVersion,
            versions: prev[activeTrack].versions.map((v) =>
              v.id === approvedVersion.id ? approvedVersion : v
            ),
          },
        };
      });

      setIsApprovalOpen(false);
      setSuccessMessage(
        `Curriculum officially approved as authoritative standard (Version ${res.approvedVersionNumber})!`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setIsApproving(false);
    }
  };

  // 4. Branch New Draft Handler
  const handleBranchNewDraft = async () => {
    if (!curriculum) return;

    try {
      const res = await createDraftFromApprovedAction(curriculum.id);
      if (!res.success) {
        setErrorMessage((res as any)?.error || 'Failed to branch new draft.');
        return;
      }

      setTracksData((prev) => {
        const draftVersion = {
          ...prev[activeTrack].currentVersion,
          id: res.newVersionId,
          versionNumber: res.versionNumber,
          status: 'DRAFT',
          isAuthoritative: false,
        };
        return {
          ...prev,
          [activeTrack]: {
            ...prev[activeTrack],
            curriculum: { ...prev[activeTrack].curriculum, status: 'DRAFT' },
            currentVersion: draftVersion,
            versions: [draftVersion, ...prev[activeTrack].versions],
          },
        };
      });

      setSuccessMessage(`Created new editable draft version ${res.versionNumber}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to branch new draft.');
    }
  };

  const isCurrentVersionApproved =
    currentVersion?.status === 'APPROVED' || currentVersion?.isAuthoritative;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-muted-foreground mb-1">
            <Link
              href="/faculty/subjects"
              className="hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Subjects
            </Link>
            <span>/</span>
            <span>{subject.code}</span>
            <span>/</span>
            <span className="text-foreground font-medium">Curriculum Center</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            {subject.name}
            <span className="text-sm font-normal px-2.5 py-0.5 rounded-full border border-border bg-muted text-muted-foreground">
              {subject.code}
            </span>
          </h1>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2.5">
          {tree && !isCurrentVersionApproved && (
            <button
              onClick={() => setIsApprovalOpen(true)}
              disabled={
                !validationSummary?.canApprove ||
                isReviewing ||
                Boolean(validationSummary?.isStale) ||
                validationSummary?.lastReviewStatus === 'FAILED'
              }
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-sm transition-all"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve Curriculum
            </button>
          )}

          {isCurrentVersionApproved && (
            <button
              onClick={handleBranchNewDraft}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 flex items-center gap-1.5 shadow-sm transition-all"
            >
              <GitBranch className="h-4 w-4" />
              Create New Draft
            </button>
          )}

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-4 py-2 rounded-lg border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted disabled:opacity-50 flex items-center gap-1.5 shadow-sm transition-all"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-primary" />
                {tree ? 'Regenerate Curriculum' : 'Generate Curriculum'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Track Tabs (Theory / Practical) */}
      <div className="border-b border-border">
        <nav className="flex space-x-6">
          {subject.theoryRequired && (
            <button
              onClick={() => handleTrackSwitch('THEORY')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTrack === 'THEORY'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Theory Curriculum ({subject.theorySessionsCount} Sessions • {subject.theoryHoursPerSession}h/sess)
            </button>
          )}
          {subject.practicalRequired && (
            <button
              onClick={() => handleTrackSwitch('PRACTICAL')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTrack === 'PRACTICAL'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Practical Curriculum ({subject.practicalSessionsCount} Labs • {subject.practicalHoursPerSession}h/sess)
            </button>
          )}
        </nav>
      </div>

      {/* Reference Textbook Configuration */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              Authoritative Reference Textbook
            </label>
            <p className="text-[11px] text-muted-foreground">
              Verify curriculum progression against an authoritative textbook via Google Books &amp; Open Library.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-muted-foreground">{useReferenceBook ? 'Yes' : 'No'}</span>
            <button
              type="button"
              role="switch"
              aria-checked={useReferenceBook}
              data-testid="reference-book-toggle"
              onClick={() => setUseReferenceBook(!useReferenceBook)}
              className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                useReferenceBook ? 'bg-primary' : 'bg-muted'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${
                  useReferenceBook ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {useReferenceBook && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border animate-in fade-in-0">
            <div>
              <label className="block text-[11px] font-medium text-foreground mb-1">
                Book Name / Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                data-testid="reference-book-name-input"
                placeholder="e.g. Introduction to Java Programming"
                value={referenceBookName}
                onChange={(e) => setReferenceBookName(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-foreground mb-1">
                Author Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                data-testid="reference-book-author-input"
                placeholder="e.g. Y. Daniel Liang"
                value={referenceBookAuthor}
                onChange={(e) => setReferenceBookAuthor(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        )}
      </div>

      {/* Notifications */}
      {errorMessage && (
        <div className="p-4 rounded-xl border-2 border-red-600 bg-red-50 text-red-950 dark:bg-red-950 dark:border-red-500 dark:text-red-50 text-xs font-medium flex items-start justify-between shadow-md animate-in fade-in-0">
          <div className="flex items-start space-x-2.5">
            <AlertCircle className="h-5 w-5 text-red-700 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-red-950 dark:text-red-100">{errorMessage}</p>
              <p className="text-xs text-red-800 dark:text-red-300 mt-1">
                Please check your configuration or try again. If the issue persists, verify that the subject configuration is complete.
              </p>
            </div>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="p-1.5 rounded-lg text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-900 transition-colors flex-shrink-0 ml-3"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950 dark:border-emerald-500 dark:text-emerald-50 text-xs font-semibold flex items-center justify-between shadow-md animate-in fade-in-0">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
            <span className="text-sm font-bold text-emerald-950 dark:text-emerald-100">{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="p-1.5 rounded-lg text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-900 transition-colors flex-shrink-0 ml-3"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {warningMessage && (
        <div className="p-4 rounded-xl border-2 border-amber-600 bg-amber-50 text-amber-950 dark:bg-amber-950 dark:border-amber-500 dark:text-amber-50 text-xs font-semibold flex items-center justify-between shadow-md animate-in fade-in-0">
          <div className="flex items-center space-x-2.5">
            <AlertCircle className="h-5 w-5 text-amber-700 dark:text-amber-400 flex-shrink-0" />
            <span className="text-sm font-bold text-amber-950 dark:text-amber-100">{warningMessage}</span>
          </div>
          <button
            onClick={() => setWarningMessage(null)}
            className="p-1.5 rounded-lg text-amber-800 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900 transition-colors flex-shrink-0 ml-3"
            aria-label="Dismiss warning"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Scenario & Capacity Info Banner */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-3">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
            {activeDecision.scenario.split('_')[1]}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">
                Routing: {activeDecision.scenario}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-muted text-[11px] font-medium text-muted-foreground">
                {activeTrack} Track
              </span>
            </div>
            <p className="text-muted-foreground mt-0.5">{activeDecision.rationale}</p>
          </div>
        </div>

        {/* Capacity Metrics */}
        <div className="flex items-center space-x-4 border-t md:border-t-0 md:border-l border-border pt-2 md:pt-0 md:pl-4">
          <div>
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Budget</span>
            <p className="font-semibold">{activeDecision.totalAllocatedHours} hrs</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Sessions</span>
            <p className="font-semibold">{activeDecision.sessionCount} sessions</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Pacing</span>
            <p className="font-semibold">{activeDecision.hoursPerSession} hrs/session</p>
          </div>
        </div>
      </div>

      {/* Version Header & Switcher */}
      {versions.length > 0 && currentVersion && (
        <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/20 text-xs">
          <div className="flex items-center space-x-2.5">
            <span className="font-medium text-muted-foreground">Active Version:</span>
            <select
              value={currentVersion.id}
              onChange={(e) => handleVersionSelect(e.target.value)}
              className="rounded-md border border-input bg-background px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} ({v.status}) {v.isAuthoritative ? '• Authoritative' : ''}
                </option>
              ))}
            </select>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                currentVersion.status === 'APPROVED'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : currentVersion.status === 'READY_FOR_REVIEW'
                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {currentVersion.status}
            </span>
          </div>

          <div className="text-muted-foreground flex items-center gap-1.5">
            {isCurrentVersionApproved ? (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <Lock className="h-3 w-3" /> Locked &amp; Authoritative
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-600 font-medium">
                <FileText className="h-3 w-3" /> Draft Editable
              </span>
            )}
          </div>
        </div>
      )}

      {/* Generation Progress Indicator */}
      {isGenerating && generationStep && (
        <div className="p-8 rounded-xl border border-primary/20 bg-primary/5 text-center space-y-3 animate-in fade-in-0">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Synthesizing Accredited Curriculum
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {generationStep}
          </p>
        </div>
      )}

      {/* Main Content Area */}
      {!isGenerating && tree && (
        <>
          {/* Validation & Findings Panel (renders Never Reviewed state when unreviewed) */}
          <CurriculumValidationCard
            validationSummary={
              validationSummary || {
                deterministicValid: true,
                errors: [],
                warnings: [],
                qualityFindings: [],
                canApprove: false,
                lastReviewedAt: null,
                lastReviewStatus: 'NEVER_REVIEWED',
                isStale: false,
              }
            }
            reviewHistory={reviewHistory}
            isReviewing={isReviewing}
            reviewFeedback={reviewFeedback}
            onRerunReview={handleRerunQualityReview}
            onDismissFeedback={() => setReviewFeedback(null)}
          />

          {/* Hierarchical Curriculum Tree */}
          <CurriculumTreeViewer
            curriculum={tree}
            isReadOnly={isCurrentVersionApproved}
            subjectId={subject.id}
            onEditSession={(session) => setEditingSession(session)}
          />
        </>
      )}

      {/* Blank State when no curriculum exists */}
      {!isGenerating && !tree && (
        <div className="p-12 rounded-xl border border-dashed border-border bg-card text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <Sparkles className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold">No {activeTrack.toLowerCase()} curriculum synthesized yet</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Click &quot;Generate Curriculum&quot; to synthesize an accredited course breakdown adhering to your {activeDecision.sessionCount} sessions budget.
            </p>
          </div>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all"
          >
            {isGenerating ? 'Generating...' : `Generate ${activeTrack.toLowerCase()} curriculum`}
          </button>
        </div>
      )}

      {/* Session Edit Modal */}
      {editingSession && currentVersion && (
        <SessionEditModal
          versionId={currentVersion.id}
          session={editingSession}
          isOpen={Boolean(editingSession)}
          onClose={() => setEditingSession(null)}
          onSave={handleSaveSession}
        />
      )}

      {/* Curriculum Approval Dialog */}
      {currentVersion && validationSummary && (
        <CurriculumApprovalDialog
          isOpen={isApprovalOpen}
          onClose={() => setIsApprovalOpen(false)}
          onConfirm={handleConfirmApproval}
          isApproving={isApproving}
          versionNumber={currentVersion.versionNumber}
          expectedSessions={activeDecision.sessionCount}
          expectedHoursPerSession={activeDecision.hoursPerSession}
          totalHours={activeDecision.totalAllocatedHours}
          trackType={activeTrack}
          validationSummary={validationSummary}
        />
      )}

      {/* Floating Bottom-Left Error Toast Container */}
      {errorMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed bottom-6 left-6 z-50 max-w-md p-4 rounded-xl border-2 border-red-600 bg-white dark:bg-slate-900 text-red-950 dark:text-red-100 shadow-2xl flex items-start space-x-3 animate-in slide-in-from-bottom-5"
        >
          <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1 pr-2">
            <p className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              Action Required
            </p>
            <p className="text-sm font-semibold mt-0.5">{errorMessage}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Dismiss or adjust your session configuration to resolve.
            </p>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
            aria-label="Dismiss error toast"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
