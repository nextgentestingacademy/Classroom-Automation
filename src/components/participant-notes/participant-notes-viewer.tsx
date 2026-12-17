'use client';

import React, { useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Code2,
  Copy,
  Check,
  Hash,
  Clock,
  Sparkles,
  Edit2,
  Lock,
} from 'lucide-react';
import type {
  ParticipantNotesTree,
  TheoryParticipantNotesTree,
  PracticalParticipantNotesTree,
} from '@/lib/participant-notes/types';

interface ParticipantNotesViewerProps {
  notes: any; // ParticipantNote
  currentVersion: any; // ParticipantNoteVersion
  subject: any;
  session: any;
  isStale?: boolean;
  staleReason?: string;
  onOpenEditor?: () => void;
  onOpenFinalize?: () => void;
}

export function ParticipantNotesViewer({
  notes,
  currentVersion,
  subject,
  session,
  isStale,
  staleReason,
  onOpenEditor,
  onOpenFinalize,
}: ParticipantNotesViewerProps) {
  const [activeTab, setActiveTab] = useState<'RENDERED' | 'MARKDOWN' | 'FINDINGS'>('RENDERED');
  const [copiedChecksum, setCopiedChecksum] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const content = currentVersion?.contentSnapshot as ParticipantNotesTree | undefined;
  if (!content) return null;

  const isAuthoritative = currentVersion?.isAuthoritative;
  const isTheory = content.sessionType === 'THEORY';
  const theory = isTheory ? (content as TheoryParticipantNotesTree) : null;
  const practical = !isTheory ? (content as PracticalParticipantNotesTree) : null;

  const findings = currentVersion?.validationFindings || [];

  const handleCopyChecksum = () => {
    if (currentVersion?.checksum) {
      navigator.clipboard.writeText(currentVersion.checksum);
      setCopiedChecksum(true);
      setTimeout(() => setCopiedChecksum(false), 2000);
    }
  };

  const handleCopyMarkdown = () => {
    if (currentVersion?.markdownContent) {
      navigator.clipboard.writeText(currentVersion.markdownContent);
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 2000);
    }
  };

  const handleDownloadMarkdown = () => {
    const element = document.createElement('a');
    const file = new Blob([currentVersion.markdownContent], { type: 'text/markdown' });
    element.href = URL.createObjectURL(file);
    element.download = `${subject.code || 'course'}_session_${session.sessionNumber}_notes_v${
      currentVersion.versionNumber
    }.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrintHtml = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(
      `<html><head><title>Print Notes</title></head><body><pre style="white-space: pre-wrap; font-family: -apple-system, sans-serif;">${currentVersion.markdownContent}</pre></body></html>`
    );
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Header Bar */}
      <div className="p-5 border-b border-border bg-muted/20 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
              Participant Notes v{currentVersion.versionNumber}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                isAuthoritative
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
              }`}
            >
              {isAuthoritative ? 'Finalized (Authoritative)' : 'Draft (Editable)'}
            </span>
            {currentVersion.qualityScore && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 border border-blue-500/20">
                Quality: {currentVersion.qualityScore}/100
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold text-foreground">{content.sessionTitle}</h2>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {!isAuthoritative && onOpenEditor && (
            <button
              onClick={onOpenEditor}
              className="px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors"
            >
              <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
              Edit Notes
            </button>
          )}

          {!isAuthoritative && onOpenFinalize && (
            <button
              onClick={onOpenFinalize}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              Finalize Notes
            </button>
          )}

          <button
            onClick={handleDownloadMarkdown}
            className="px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors"
            title="Download Markdown Document"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" />
            Markdown
          </button>

          <button
            onClick={handlePrintHtml}
            className="px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors"
            title="Print or Export to PDF"
          >
            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Staleness Banner */}
      {isStale && (
        <div className="p-3.5 bg-amber-500/10 border-b border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
          <span>
            <strong>Notes Stale Warning:</strong> {staleReason || 'Underlying session content has been updated.'}{' '}
            Please regenerate participant notes.
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="px-5 border-b border-border bg-muted/10 flex gap-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('RENDERED')}
          className={`py-3 border-b-2 transition-colors ${
            activeTab === 'RENDERED'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Rendered Notes
        </button>
        <button
          onClick={() => setActiveTab('MARKDOWN')}
          className={`py-3 border-b-2 transition-colors ${
            activeTab === 'MARKDOWN'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Markdown Source
        </button>
        <button
          onClick={() => setActiveTab('FINDINGS')}
          className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'FINDINGS'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Validation Findings ({findings.length})
        </button>
      </div>

      {/* Body Content */}
      <div className="p-6">
        {activeTab === 'RENDERED' && (
          <div className="space-y-6">
            {/* Learning Objectives */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border/50 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Learning Objectives
              </h3>
              <ul className="space-y-1.5 text-sm text-foreground">
                {content.learningObjectives.map((lo, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                      {idx + 1}
                    </span>
                    <span>{lo}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Theory Sections */}
            {isTheory && theory && (
              <div className="space-y-6">
                {theory.sections.map((sec) => (
                  <div
                    key={sec.sectionNumber}
                    className="p-5 rounded-xl border border-border bg-card space-y-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <h4 className="text-base font-bold text-foreground">
                        {sec.sectionNumber}. {sec.title}
                      </h4>
                    </div>

                    <p className="text-sm text-foreground leading-relaxed">{sec.summary}</p>

                    {/* Key Concepts */}
                    <div className="space-y-3">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Key Concepts & Explanations
                      </h5>
                      <div className="grid grid-cols-1 gap-3">
                        {sec.keyConcepts.map((kc, kIdx) => (
                          <div
                            key={kIdx}
                            className="p-3.5 rounded-lg bg-muted/20 border border-border/60 space-y-1.5 text-sm"
                          >
                            <div className="font-bold text-primary">{kc.concept}</div>
                            <div className="text-xs text-foreground font-medium">
                              <strong>Definition:</strong> {kc.definition}
                            </div>
                            <div className="text-xs text-muted-foreground leading-relaxed">
                              {kc.explanation}
                            </div>
                            {kc.examples && kc.examples.length > 0 && (
                              <div className="text-xs text-muted-foreground pt-1 border-t border-border/40">
                                <strong>Examples:</strong> {kc.examples.join('; ')}
                              </div>
                            )}
                            {kc.formulas && kc.formulas.length > 0 && (
                              <div className="text-xs font-mono text-foreground bg-muted/40 p-2 rounded border border-border/40">
                                {kc.formulas.join(' | ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Board Work Summary */}
                    {sec.boardWorkSummary && (
                      <div className="p-3.5 rounded-lg bg-primary/5 border border-primary/20 text-xs space-y-1">
                        <span className="font-bold text-primary">Conceptual Notes & Diagram</span>
                        <p className="text-foreground leading-relaxed">{sec.boardWorkSummary}</p>
                      </div>
                    )}

                    {/* Misconceptions */}
                    {sec.commonMisconceptions && sec.commonMisconceptions.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs space-y-1">
                        <span className="font-bold text-amber-700 dark:text-amber-300">
                          Common Pitfalls & Clarifications
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                          {sec.commonMisconceptions.map((m, mIdx) => (
                            <li key={mIdx}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Takeaways */}
                    {sec.takeaways && sec.takeaways.length > 0 && (
                      <div className="pt-2 border-t border-border/40 text-xs text-muted-foreground flex flex-wrap gap-2">
                        <span className="font-semibold text-foreground">Takeaways:</span>
                        {sec.takeaways.map((t, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-2 py-0.5 rounded bg-muted text-foreground"
                          >
                            &bull; {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {/* Recap */}
                <div className="p-5 rounded-xl border border-border bg-card space-y-3">
                  <h4 className="text-sm font-bold text-foreground">Session Recap</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {theory.sessionRecap}
                  </p>
                </div>

                {/* High-Yield Key Takeaways */}
                <div className="p-5 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
                  <h4 className="text-sm font-bold text-primary">High-Yield Key Takeaways</h4>
                  <ul className="space-y-1 text-sm text-foreground list-disc list-inside">
                    {theory.keyTakeaways.map((t, tIdx) => (
                      <li key={tIdx}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Practical Activities */}
            {!isTheory && practical && (
              <div className="space-y-6">
                {/* Tools & Setup */}
                <div className="p-5 rounded-xl border border-border bg-card space-y-3">
                  <h4 className="text-sm font-bold text-foreground">Required Tools & Setup</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {practical.requiredToolsAndPlatforms.map((tool, tIdx) => (
                      <div
                        key={tIdx}
                        className="p-3 rounded-lg bg-muted/20 border border-border/50 text-xs space-y-0.5"
                      >
                        <div className="font-bold text-primary">
                          {tool.name} (v{tool.version})
                        </div>
                        <div className="text-muted-foreground">{tool.purpose}</div>
                      </div>
                    ))}
                  </div>

                  {practical.setupInstructions.length > 0 && (
                    <div className="pt-3 border-t border-border/50 text-xs space-y-1">
                      <span className="font-bold text-foreground">Setup Procedure:</span>
                      <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                        {practical.setupInstructions.map((s, sIdx) => (
                          <li key={sIdx}>{s}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                {/* Activities */}
                {practical.activities.map((act) => (
                  <div
                    key={act.activityNumber}
                    className="p-5 rounded-xl border border-border bg-card space-y-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <h4 className="text-base font-bold text-foreground">
                        Activity {act.activityNumber}: {act.title}
                      </h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                        {act.activityType}
                      </span>
                    </div>

                    {/* Step-by-Step */}
                    <div className="space-y-1 text-xs">
                      <span className="font-bold text-foreground">Procedure:</span>
                      <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                        {act.stepByStepProcedure.map((step, stIdx) => (
                          <li key={stIdx}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    {/* Commands or Code */}
                    <div className="space-y-3">
                      {act.commandsOrCode.map((cmd, cIdx) => (
                        <div
                          key={cIdx}
                          className="rounded-lg border border-border bg-muted/20 overflow-hidden text-xs"
                        >
                          <div className="px-3 py-1.5 bg-muted/40 border-b border-border font-semibold text-foreground flex items-center justify-between">
                            <span>{cmd.description}</span>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {cmd.languageOrTool}
                            </span>
                          </div>
                          <pre className="p-3 bg-slate-950 text-slate-100 overflow-x-auto font-mono text-xs">
                            <code>{cmd.codeOrCommand}</code>
                          </pre>
                          {cmd.expectedOutput && (
                            <div className="p-2.5 bg-muted/30 border-t border-border/60 text-xs">
                              <span className="font-bold text-foreground">Expected Output:</span>
                              <pre className="mt-1 font-mono text-[11px] text-muted-foreground bg-background p-2 rounded border border-border/40">
                                {cmd.expectedOutput}
                              </pre>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Verification Checklist */}
                    {act.verificationChecklist.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-xs space-y-1.5">
                        <span className="font-bold text-emerald-700 dark:text-emerald-300">
                          Verification Checklist:
                        </span>
                        <ul className="space-y-1 text-foreground">
                          {act.verificationChecklist.map((item, iIdx) => (
                            <li key={iIdx} className="flex items-center gap-2">
                              <input type="checkbox" readOnly className="rounded border-border" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Troubleshooting */}
                    {act.troubleshootingTips && act.troubleshootingTips.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs space-y-1">
                        <span className="font-bold text-amber-700 dark:text-amber-300">
                          Troubleshooting Tips:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                          {act.troubleshootingTips.map((tip, tIdx) => (
                            <li key={tIdx}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Markdown Source Tab */}
        {activeTab === 'MARKDOWN' && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                onClick={handleCopyMarkdown}
                className="px-3 py-1 rounded bg-muted text-xs font-semibold text-foreground hover:bg-muted/80 flex items-center gap-1.5 transition-colors"
              >
                {copiedMarkdown ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Markdown
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 overflow-x-auto font-mono text-xs leading-relaxed max-h-[600px]">
              <code>{currentVersion.markdownContent}</code>
            </pre>
          </div>
        )}

        {/* Validation Findings Tab */}
        {activeTab === 'FINDINGS' && (
          <div className="space-y-3">
            {findings.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground bg-muted/10 rounded-xl border border-border">
                <ShieldCheck className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                No validation warnings or errors. Participant study notes meet all quality gates!
              </div>
            ) : (
              findings.map((f: any, idx: number) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                    f.severity === 'ERROR'
                      ? 'bg-destructive/10 border-destructive/20 text-destructive'
                      : f.severity === 'WARNING'
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300'
                      : 'bg-blue-500/10 border-blue-500/20 text-blue-800 dark:text-blue-300'
                  }`}
                >
                  <span className="font-bold uppercase tracking-wider text-[10px]">
                    [{f.severity}]
                  </span>
                  <div>
                    <strong>{f.category}:</strong> {f.message}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Document Integrity Footer */}
      {currentVersion.checksum && (
        <div className="px-5 py-3 border-t border-border bg-muted/30 text-[11px] text-muted-foreground flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono">
            <Hash className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="truncate max-w-sm">SHA-256: {currentVersion.checksum}</span>
            <button
              onClick={handleCopyChecksum}
              className="ml-1 text-muted-foreground hover:text-foreground"
              title="Copy Hash"
            >
              {copiedChecksum ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span>Size: {currentVersion.documentMetadata?.sizeBytes || 0} bytes</span>
            <span>Compiled: {new Date(currentVersion.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}
