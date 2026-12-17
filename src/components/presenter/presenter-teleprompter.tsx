'use client';

import React from 'react';
import {
  HelpCircle,
  AlertTriangle,
  PenTool,
  CheckCircle2,
  Clock,
  BookOpen,
} from 'lucide-react';
import type { TheoryContentSectionItem } from '@/lib/session-content/types';

interface PresenterTeleprompterProps {
  section: TheoryContentSectionItem;
  fontSize: 'sm' | 'md' | 'lg' | 'xl';
}

export function PresenterTeleprompter({
  section,
  fontSize,
}: PresenterTeleprompterProps) {
  const getFontSizeClass = () => {
    switch (fontSize) {
      case 'sm':
        return 'text-base leading-relaxed';
      case 'lg':
        return 'text-2xl leading-relaxed';
      case 'xl':
        return 'text-3xl leading-loose';
      case 'md':
      default:
        return 'text-xl leading-relaxed';
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
              Section {section.sectionNumber} &bull; {section.sectionType.replace(/_/g, ' ')}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {section.estimatedMinutes} mins planned
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground mt-1.5">
            {section.title}
          </h2>
        </div>
      </div>

      {/* Spoken Script Teleprompter Card */}
      <div className="p-6 rounded-2xl border border-border bg-card/80 shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider mb-3">
          <BookOpen className="h-4 w-4" />
          Verbatim Presenter Narration (Read Aloud)
        </div>
        <div className={`font-serif text-foreground whitespace-pre-line select-text ${getFontSizeClass()}`}>
          {section.spokenScript}
        </div>
      </div>

      {/* Board Work / Visuals (if any) */}
      {section.boardWork && (
        <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-blue-600 dark:text-blue-400">
            <PenTool className="h-4 w-4" />
            Board Work / Architecture Diagram
          </div>
          <p className="text-muted-foreground whitespace-pre-line font-mono text-[11px] bg-background/60 p-3 rounded-lg border border-border/40">
            {section.boardWork}
          </p>
        </div>
      )}

      {/* Pedagogical Prompts & Misconceptions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Faculty Questions to Ask Students */}
        {section.instructorPrompts && section.instructorPrompts.length > 0 && (
          <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              <HelpCircle className="h-4 w-4" />
              Ask Participants (Interactive Prompts)
            </div>
            <ul className="space-y-2">
              {section.instructorPrompts.map((q, idx) => (
                <li key={idx} className="text-xs text-foreground bg-background/80 p-2.5 rounded-lg border border-border/50">
                  <span className="font-semibold text-amber-600 dark:text-amber-400 mr-1.5">
                    Q{idx + 1}:
                  </span>
                  {q}
                  {section.expectedResponses && section.expectedResponses[idx] && (
                    <div className="mt-2 pt-2 border-t border-border/40 text-[11px] text-muted-foreground flex items-start gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-foreground">Expected Answer:</strong> {section.expectedResponses[idx]}
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Common Misconceptions */}
        {section.misconceptions && section.misconceptions.length > 0 && (
          <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
              <AlertTriangle className="h-4 w-4" />
              Common Student Misconceptions
            </div>
            <ul className="space-y-2">
              {section.misconceptions.map((m, idx) => (
                <li key={idx} className="text-xs text-foreground bg-background/80 p-2.5 rounded-lg border border-border/50 space-y-1">
                  <p className="font-medium text-rose-600 dark:text-rose-400">
                    &ldquo;{m.misconception}&rdquo;
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    <strong className="text-foreground">How to clarify:</strong> {m.correction}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
