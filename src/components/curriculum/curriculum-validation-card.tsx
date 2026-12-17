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
} from 'lucide-react';
import type { ValidationSummary, QualityFinding } from '@/lib/curriculum/types';

interface CurriculumValidationCardProps {
  validationSummary: ValidationSummary;
}

export function CurriculumValidationCard({
  validationSummary,
}: CurriculumValidationCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ERROR' | 'WARNING' | 'INFO'>('ALL');

  const { deterministicValid, errors, warnings, qualityFindings, canApprove, aiAuditStatus } =
    validationSummary;

  // Check if AI audit was skipped / unavailable in this environment
  const isAiAuditUnavailable =
    aiAuditStatus === 'NOT_AVAILABLE' ||
    aiAuditStatus === 'SKIPPED_MOCK' ||
    qualityFindings.some((f) => f.category === 'ENVIRONMENT');

  // Filter out environment-level notes from pedagogical findings list to avoid false pedagogical warnings
  const pedagogicalFindings = qualityFindings.filter((f) => f.category !== 'ENVIRONMENT');

  const errorCount =
    errors.length + pedagogicalFindings.filter((f) => f.severity === 'ERROR').length;
  const warningCount =
    warnings.length + pedagogicalFindings.filter((f) => f.severity === 'WARNING').length;
  const infoCount = pedagogicalFindings.filter((f) => f.severity === 'INFO').length;

  const filteredFindings = pedagogicalFindings.filter((f) => {
    if (activeFilter === 'ALL') return true;
    return f.severity === activeFilter;
  });

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden mb-6">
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
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-3">
          {canApprove ? (
            <div className="h-8 w-8 rounded-full bg-emerald-600/10 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          ) : (
            <div className="h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
              <XCircle className="h-5 w-5" />
            </div>
          )}
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              Validation &amp; Quality Assurance
              {canApprove ? (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 font-semibold border border-emerald-300 dark:border-emerald-800">
                  Approval Ready
                </span>
              ) : (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-200 font-semibold border border-red-300 dark:border-red-800">
                  Resolution Required
                </span>
              )}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Deterministic checks: {deterministicValid ? 'Passed' : 'Failed'} • Pedagogical findings: {errorCount} errors, {warningCount} warnings, {infoCount} notes
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 text-xs">
            {errorCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200 font-bold border border-red-300 dark:border-red-800">
                {errorCount} Errors
              </span>
            )}
            {warningCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 font-bold border border-amber-300 dark:border-amber-800">
                {warningCount} Warnings
              </span>
            )}
            {infoCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200 font-bold border border-blue-300 dark:border-blue-800">
                {infoCount} Notes
              </span>
            )}
            {isAiAuditUnavailable && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 font-medium border border-slate-300 dark:border-slate-700 hidden sm:inline-block">
                AI Audit N/A
              </span>
            )}
          </div>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-foreground" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-border p-4 bg-muted/20 space-y-4">
          {/* Deterministic Validation Section */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground mb-2 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              1. Deterministic Capacity &amp; Integrity Checks
            </h4>
            {deterministicValid && errors.length === 0 ? (
              <div className="flex items-center space-x-2 text-xs text-emerald-950 dark:text-emerald-100 bg-emerald-50 dark:bg-emerald-950/60 p-3 rounded-md border border-emerald-300 dark:border-emerald-800 shadow-xs">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                <span className="font-medium">All deterministic checks passed: exact session count, duration hours, sequence numbering, and non-repetition verified.</span>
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

          {/* AI Quality Audit Status / Informational Card */}
          {isAiAuditUnavailable ? (
            <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3.5 text-xs text-slate-900 dark:text-slate-100 shadow-xs">
              <div className="flex items-start space-x-2.5">
                <Cpu className="h-4 w-4 text-slate-700 dark:text-slate-300 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-950 dark:text-slate-50">
                      AI Quality Review — Not Available
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                      INFORMATIONAL
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    AI-based pedagogical quality validation was not executed in this environment. Structural validation passed.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {/* Pedagogical Quality Findings Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                2. Pedagogical Quality Findings
              </h4>
              <div className="flex items-center space-x-1 text-xs">
                {(['ALL', 'ERROR', 'WARNING', 'INFO'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-primary ${
                      activeFilter === filter
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-muted text-foreground hover:bg-muted/80 border border-border'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {filteredFindings.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-2">
                {isAiAuditUnavailable
                  ? 'No automated pedagogical defects detected by deterministic rules.'
                  : `No findings matching filter "${activeFilter}".`}
              </p>
            ) : (
              <div className="space-y-2">
                {filteredFindings.map((finding, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-lg border text-xs shadow-xs ${
                      finding.severity === 'ERROR'
                        ? 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-950 dark:text-red-100'
                        : finding.severity === 'WARNING'
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                        : 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-950 dark:text-blue-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold flex items-center gap-1.5 text-xs">
                        {finding.severity === 'ERROR' ? (
                          <XCircle className="h-4 w-4 text-red-700 dark:text-red-400 flex-shrink-0" />
                        ) : finding.severity === 'WARNING' ? (
                          <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400 flex-shrink-0" />
                        ) : (
                          <Info className="h-4 w-4 text-blue-700 dark:text-blue-400 flex-shrink-0" />
                        )}
                        <span>[{finding.category}]</span>
                        {finding.sessionNumber ? <span>Session {finding.sessionNumber}:</span> : null}
                        <span className="uppercase text-[10px] px-1.5 py-0.2 rounded font-black tracking-wider border ml-1">
                          {finding.severity}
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
        </div>
      )}
    </div>
  );
}

