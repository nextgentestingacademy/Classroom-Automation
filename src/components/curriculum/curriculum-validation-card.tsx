'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Cpu,
  RefreshCw,
  Loader2,
  Clock,
  History,
  CheckCheck,
} from 'lucide-react';
import type {
  ValidationSummary,
  QualityFinding,
  CurriculumQualityReviewRecord,
} from '@/lib/curriculum/types';

function formatReviewTimestampLocal(iso?: string | null): string {
  if (!iso) return 'Never reviewed';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Never reviewed';
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-GB', { month: 'short' });
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

interface CurriculumValidationCardProps {
  validationSummary: ValidationSummary;
  reviewHistory?: CurriculumQualityReviewRecord[];
  isReviewing?: boolean;
  reviewFeedback?: { type: 'success' | 'error'; message: string } | null;
  onRerunReview?: () => void;
  onDismissFeedback?: () => void;
}

export function CurriculumValidationCard({
  validationSummary,
  reviewHistory = [],
  isReviewing = false,
  reviewFeedback = null,
  onRerunReview,
  onDismissFeedback,
}: CurriculumValidationCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ERROR' | 'WARNING' | 'INFO'>('ALL');

  const {
    deterministicValid,
    errors,
    warnings,
    qualityFindings,
    canApprove,
    aiAuditStatus,
    lastReviewedAt,
    lastReviewStatus,
    lastReviewTrigger,
    lastFailedReviewAt,
    lastFailedReviewError,
    isStale,
  } = validationSummary;

  const isAiAuditUnavailable =
    aiAuditStatus === 'NOT_AVAILABLE' ||
    aiAuditStatus === 'SKIPPED_MOCK' ||
    qualityFindings.some((f) => f.category === 'ENVIRONMENT');

  // Exclude ENVIRONMENT notes and RESOLVED/SUPERSEDED findings from current active findings list
  const activeFindings = qualityFindings.filter(
    (f) => f.category !== 'ENVIRONMENT' && f.status !== 'RESOLVED' && f.status !== 'SUPERSEDED'
  );

  // Counts strictly derived from actual active findings + deterministic errors/warnings
  const errorCount =
    errors.length + activeFindings.filter((f) => f.severity === 'ERROR').length;
  const warningCount =
    warnings.length + activeFindings.filter((f) => f.severity === 'WARNING').length;
  const infoCount = activeFindings.filter((f) => f.severity === 'INFO').length;

  const filteredFindings = activeFindings.filter((f) => {
    if (activeFilter === 'ALL') return true;
    return f.severity === activeFilter;
  });

  const latestSuccessfulReview = reviewHistory.find((r) => r.status === 'COMPLETED') || null;
  const displayLastReviewedAt = lastReviewedAt || latestSuccessfulReview?.reviewedAt || null;
  const effectiveStatus = isReviewing
    ? 'RUNNING'
    : lastReviewStatus === 'FAILED'
    ? 'FAILED'
    : isStale || lastReviewStatus === 'STALE' || lastReviewStatus === 'PENDING_REVALIDATION'
    ? 'STALE'
    : displayLastReviewedAt
    ? 'COMPLETED'
    : 'NEVER_REVIEWED';

  // Determine latest completed review ID so older completed reviews display as SUPERSEDED in history
  const latestCompletedReviewId = latestSuccessfulReview?.id || null;

  return (
    <div
      className="rounded-xl border border-border bg-card shadow-sm overflow-hidden mb-6"
      data-testid="validation-qa-card"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 hover:bg-muted/30 transition-colors">
        <div
          role="button"
          tabIndex={0}
          aria-expanded={isExpanded}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsExpanded(!isExpanded);
            }
          }}
          className="flex items-center space-x-3 cursor-pointer flex-1 min-w-0 focus:outline-none focus:ring-2 focus:ring-primary rounded-md"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isReviewing ? (
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : effectiveStatus === 'FAILED' ? (
            <div className="h-8 w-8 rounded-full bg-red-600/10 flex items-center justify-center text-red-700 dark:text-red-400 flex-shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
          ) : effectiveStatus === 'NEVER_REVIEWED' ? (
            <div className="h-8 w-8 rounded-full bg-slate-500/10 flex items-center justify-center text-slate-700 dark:text-slate-300 flex-shrink-0">
              <Clock className="h-5 w-5" />
            </div>
          ) : effectiveStatus === 'STALE' ? (
            <div className="h-8 w-8 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-400 flex-shrink-0">
              <Clock className="h-5 w-5" />
            </div>
          ) : canApprove ? (
            <div className="h-8 w-8 rounded-full bg-emerald-600/10 flex items-center justify-center text-emerald-700 dark:text-emerald-400 flex-shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          ) : (
            <div className="h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center text-destructive flex-shrink-0">
              <XCircle className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0">
            <h3 className="text-sm font-semibold flex flex-wrap items-center gap-2 text-foreground">
              Validation &amp; Quality Assurance
              {canApprove && effectiveStatus !== 'STALE' && effectiveStatus !== 'FAILED' && effectiveStatus !== 'NEVER_REVIEWED' ? (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 font-semibold border border-emerald-300 dark:border-emerald-800">
                  Approval Ready
                </span>
              ) : !canApprove && effectiveStatus !== 'NEVER_REVIEWED' ? (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-200 font-semibold border border-red-300 dark:border-red-800">
                  Resolution Required
                </span>
              ) : null}

              {effectiveStatus === 'RUNNING' && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold border border-primary/30">
                  Reviewing...
                </span>
              )}
              {effectiveStatus === 'STALE' && (
                <span
                  data-testid="review-stale-badge"
                  className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 font-semibold border border-amber-300 dark:border-amber-800"
                >
                  {lastReviewStatus === 'PENDING_REVALIDATION'
                    ? 'Pending Revalidation'
                    : 'Findings Stale'}
                </span>
              )}
              {effectiveStatus === 'NEVER_REVIEWED' && (
                <span
                  data-testid="review-never-badge"
                  className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 font-semibold border border-slate-300 dark:border-slate-700"
                >
                  Never Reviewed
                </span>
              )}
              {effectiveStatus === 'FAILED' && (
                <span
                  data-testid="review-failed-badge"
                  className="text-[11px] px-2 py-0.5 rounded-full bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200 font-semibold border border-red-300 dark:border-red-800"
                >
                  Review Failed
                </span>
              )}
            </h3>

            <p
              className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5"
              data-testid="finding-counts-summary"
            >
              <span>
                Deterministic: <strong className="text-foreground">{deterministicValid ? 'Passed' : 'Failed'}</strong>
              </span>
              <span>•</span>
              <span>
                {errorCount} Errors | {warningCount} Warnings | {infoCount} Notes
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1" data-testid="last-quality-review-timestamp">
                <Clock className="h-3 w-3" />
                Last Quality Review: {formatReviewTimestampLocal(displayLastReviewedAt)}
                {lastReviewTrigger && displayLastReviewedAt ? (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0 rounded bg-muted text-muted-foreground border border-border ml-0.5">
                    {lastReviewTrigger === 'INITIAL_GENERATION' ? 'INITIAL' : lastReviewTrigger}
                  </span>
                ) : null}
              </span>
            </p>
          </div>
        </div>

        {/* Right Controls: Live Severity Pills + Manual Re-run Button + Expand Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center space-x-1.5 text-xs">
            <span
              className={`px-2 py-0.5 rounded-full font-bold border ${
                errorCount > 0
                  ? 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200 border-red-300 dark:border-red-800'
                  : 'bg-muted text-muted-foreground border-border'
              }`}
              data-testid="count-errors-badge"
            >
              {errorCount} Errors
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-bold border ${
                warningCount > 0
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 border-amber-300 dark:border-amber-800'
                  : 'bg-muted text-muted-foreground border-border'
              }`}
              data-testid="count-warnings-badge"
            >
              {warningCount} Warnings
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-bold border ${
                infoCount > 0
                  ? 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200 border-blue-300 dark:border-blue-800'
                  : 'bg-muted text-muted-foreground border-border'
              }`}
              data-testid="count-info-badge"
            >
              {infoCount} Notes
            </span>
          </div>

          {onRerunReview && (
            <button
              type="button"
              data-testid="rerun-quality-review-btn"
              onClick={onRerunReview}
              disabled={isReviewing}
              aria-busy={isReviewing}
              className="px-3 py-1.5 rounded-lg border border-primary/40 bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {isReviewing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Reviewing curriculum quality...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Re-run Quality Review</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-label={isExpanded ? 'Collapse validation panel' : 'Expand validation panel'}
            className="p-1.5 rounded-md hover:bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Inline Review Feedback Banner */}
      {reviewFeedback && (
        <div
          role="status"
          data-testid="quality-review-feedback"
          className={`px-4 py-2.5 text-xs font-medium border-t flex items-center justify-between ${
            reviewFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-100'
              : 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/60 dark:border-red-800 dark:text-red-100'
          }`}
        >
          <span className="flex items-center gap-2">
            {reviewFeedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0" />
            )}
            {reviewFeedback.message}
          </span>
          {onDismissFeedback && (
            <button
              type="button"
              onClick={onDismissFeedback}
              className="text-xs underline opacity-80 hover:opacity-100 ml-3"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Stale / Failed Status Callout */}
      {!isReviewing && (effectiveStatus === 'STALE' || effectiveStatus === 'FAILED') && (
        <div
          className={`px-4 py-2.5 text-xs border-t flex items-start gap-2 ${
            effectiveStatus === 'FAILED'
              ? 'bg-red-50/70 border-red-200 text-red-950 dark:bg-red-950/40 dark:border-red-900 dark:text-red-100'
              : 'bg-amber-50/80 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-100'
          }`}
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <div className="space-y-0.5">
            {effectiveStatus === 'FAILED' ? (
              <>
                <p className="font-semibold">
                  Last review attempt failed ({formatReviewTimestampLocal(lastFailedReviewAt)}). Displayed findings are from the last successful review and may be stale.
                </p>
                {lastFailedReviewError && (
                  <p className="text-[11px] opacity-90">{lastFailedReviewError}</p>
                )}
              </>
            ) : (
              <p className="font-medium">
                The curriculum was modified after the last completed quality review. Displayed findings are marked STALE until revalidation completes.
              </p>
            )}
          </div>
        </div>
      )}

      {isExpanded && (
        <div className="border-t border-border p-4 bg-muted/20 space-y-5">
          {/* 1. Deterministic Validation Section */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground mb-2 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              1. Deterministic Capacity &amp; Integrity Checks
            </h4>
            {deterministicValid && errors.length === 0 ? (
              <div className="flex items-center space-x-2 text-xs text-emerald-950 dark:text-emerald-100 bg-emerald-50 dark:bg-emerald-950/60 p-3 rounded-md border border-emerald-300 dark:border-emerald-800 shadow-xs">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                <span className="font-medium">
                  All deterministic checks passed: exact session count, duration hours, sequence numbering, and non-repetition verified.
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                {errors.map((err, idx) => (
                  <div
                    key={idx}
                    className="flex items-start space-x-2 text-xs text-red-950 dark:text-red-100 bg-red-50 dark:bg-red-950/60 p-3 rounded-md border border-red-300 dark:border-red-800 shadow-xs"
                  >
                    <XCircle className="h-4 w-4 text-red-700 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    <span className="font-medium">{err}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Audit Informational Notice */}
          {isAiAuditUnavailable && (
            <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3.5 text-xs text-slate-900 dark:text-slate-100 shadow-xs">
              <div className="flex items-start space-x-2.5">
                <Cpu className="h-4 w-4 text-slate-700 dark:text-slate-300 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-950 dark:text-slate-50">
                      AI Quality Review — {aiAuditStatus === 'SKIPPED_MOCK' ? 'Mock Mode' : 'Not Available'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                      INFORMATIONAL
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    AI-based pedagogical quality validation was not executed for this review. Structural and domain checks completed.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. Pedagogical Quality Findings Section */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                2. Pedagogical Quality Findings
              </h4>
              <div className="flex items-center space-x-1 text-xs">
                {(['ALL', 'ERROR', 'WARNING', 'INFO'] as const).map((filter) => {
                  const filterCount =
                    filter === 'ALL'
                      ? activeFindings.length
                      : activeFindings.filter((f) => f.severity === filter).length;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-primary ${
                        activeFilter === filter
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'bg-muted text-foreground hover:bg-muted/80 border border-border'
                      }`}
                    >
                      {filter} ({filterCount})
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredFindings.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-2">
                {activeFindings.length === 0
                  ? 'No active pedagogical quality findings.'
                  : `No findings matching filter "${activeFilter}".`}
              </p>
            ) : (
              <div className="space-y-2" data-testid="active-findings-list">
                {filteredFindings.map((finding: QualityFinding, idx) => (
                  <div
                    key={finding.id || idx}
                    className={`p-3.5 rounded-lg border text-xs shadow-xs ${
                      finding.severity === 'ERROR'
                        ? 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-950 dark:text-red-100'
                        : finding.severity === 'WARNING'
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                        : 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-950 dark:text-blue-100'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="font-bold flex flex-wrap items-center gap-1.5 text-xs">
                        {finding.severity === 'ERROR' ? (
                          <XCircle className="h-4 w-4 text-red-700 dark:text-red-400 flex-shrink-0" />
                        ) : finding.severity === 'WARNING' ? (
                          <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400 flex-shrink-0" />
                        ) : (
                          <Info className="h-4 w-4 text-blue-700 dark:text-blue-400 flex-shrink-0" />
                        )}
                        <span>[{finding.category}]</span>
                        {finding.sessionNumber ? <span>Session {finding.sessionNumber}:</span> : null}
                        <span className="uppercase text-[10px] px-1.5 py-0.5 rounded font-black tracking-wider border ml-0.5">
                          {finding.severity}
                        </span>
                        <span
                          className={`uppercase text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                            finding.status === 'STALE'
                              ? 'bg-amber-200/80 text-amber-950 border-amber-400 dark:bg-amber-900 dark:text-amber-100 dark:border-amber-700'
                              : 'bg-background/70 text-foreground border-current/20'
                          }`}
                        >
                          {finding.status || 'ACTIVE'}
                        </span>
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed font-medium">{finding.message}</p>
                    {finding.recommendation && (
                      <div className="mt-2 text-[11px] font-medium p-2 rounded bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10">
                        <span className="font-bold underline">Recommendation:</span> {finding.recommendation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Immutable Audit History Section */}
          <div className="border-t border-border pt-4">
            <button
              type="button"
              data-testid="toggle-audit-history-btn"
              onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
              aria-expanded={isHistoryExpanded}
              className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-foreground hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary rounded-md py-1"
            >
              <span className="flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-primary" />
                3. Quality Review Audit History ({reviewHistory.length})
              </span>
              {isHistoryExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {isHistoryExpanded && (
              <div className="mt-3 space-y-2" data-testid="audit-history-list">
                {reviewHistory.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-1">
                    No quality reviews recorded yet. Click &quot;Re-run Quality Review&quot; to create the first audit record.
                  </p>
                ) : (
                  reviewHistory.map((rev) => {
                    const isDetailOpen = selectedReviewId === rev.id;
                    const isSuperseded =
                      rev.status === 'COMPLETED' &&
                      latestCompletedReviewId !== null &&
                      rev.id !== latestCompletedReviewId;
                    const displayStatus = isSuperseded ? 'SUPERSEDED' : rev.status;

                    return (
                      <div
                        key={rev.id}
                        data-testid={`audit-history-item-${rev.trigger.toLowerCase()}`}
                        className="rounded-lg border border-border bg-card overflow-hidden text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedReviewId(isDetailOpen ? null : rev.id)}
                          className="w-full p-3 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-muted/40 transition-colors"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                rev.status === 'FAILED'
                                  ? 'bg-red-100 text-red-900 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800'
                                  : isSuperseded
                                  ? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                  : 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
                              }`}
                            >
                              {displayStatus}
                            </span>
                            <span className="font-semibold text-foreground">
                              {formatReviewTimestampLocal(rev.reviewedAt)}
                            </span>
                            <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border font-semibold">
                              {rev.trigger === 'INITIAL_GENERATION' ? 'INITIAL' : rev.trigger}
                            </span>
                            <span className="text-muted-foreground">
                              v{rev.curriculumVersionNumber}
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground hidden md:inline">
                              #{rev.contentHash.slice(0, 8)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-medium">
                            <span>
                              {rev.errorCount}E | {rev.warningCount}W | {rev.infoCount}I
                            </span>
                            {rev.resolvedFindings && rev.resolvedFindings.length > 0 && (
                              <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
                                <CheckCheck className="h-3.5 w-3.5" />
                                {rev.resolvedFindings.length} resolved
                              </span>
                            )}
                            {isDetailOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </div>
                        </button>

                        {isDetailOpen && (
                          <div className="border-t border-border p-3 bg-muted/20 space-y-2.5 text-[11px]">
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                              <span>Review ID: <code className="text-foreground">{rev.id.slice(0, 8)}</code></span>
                              <span>Deterministic: <strong className="text-foreground">{rev.deterministicValid ? 'Passed' : 'Failed'}</strong></span>
                              <span>AI Audit: <strong className="text-foreground">{rev.aiAuditStatus}</strong></span>
                              {typeof rev.durationMs === 'number' && <span>Duration: {rev.durationMs}ms</span>}
                            </div>

                            {rev.status === 'FAILED' && rev.errorMessage && (
                              <div className="p-2 rounded border border-red-300 bg-red-50 text-red-900 dark:bg-red-950/50 dark:border-red-800 dark:text-red-100">
                                <strong>Failure Reason:</strong> {rev.errorMessage}
                              </div>
                            )}

                            {rev.findings.length > 0 && (
                              <div className="space-y-1">
                                <p className="font-bold text-foreground uppercase tracking-wider text-[10px]">
                                  Recorded Findings ({rev.findings.length})
                                </p>
                                {rev.findings.map((f, fIdx) => (
                                  <div
                                    key={f.id || fIdx}
                                    className="p-2 rounded border border-border bg-card"
                                  >
                                    <span className="font-bold">
                                      [{f.severity}] [{f.category}]
                                      {f.sessionNumber ? ` Session ${f.sessionNumber}:` : ''}{' '}
                                    </span>
                                    <span>{f.message}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {rev.resolvedFindings && rev.resolvedFindings.length > 0 && (
                              <div className="space-y-1">
                                <p className="font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider text-[10px]">
                                  Resolved Since Previous Review ({rev.resolvedFindings.length})
                                </p>
                                {rev.resolvedFindings.map((rf, rIdx) => (
                                  <div
                                    key={rf.id || rIdx}
                                    className="p-2 rounded border border-emerald-300 bg-emerald-50/70 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-100"
                                  >
                                    <span className="font-bold">
                                      [RESOLVED] [{rf.category}]
                                      {rf.sessionNumber ? ` Session ${rf.sessionNumber}:` : ''}{' '}
                                    </span>
                                    <span>{rf.message}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
