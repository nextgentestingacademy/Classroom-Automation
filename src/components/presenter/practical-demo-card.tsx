'use client';

import React, { useState } from 'react';
import {
  Code2,
  Terminal,
  AlertCircle,
  Wrench,
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import type { PracticalActivityItem } from '@/lib/session-content/types';

interface PracticalDemoCardProps {
  activity: PracticalActivityItem;
  programmingLanguage?: string | null;
}

export function PracticalDemoCard({
  activity,
  programmingLanguage,
}: PracticalDemoCardProps) {
  const [activeProblemIdx, setActiveProblemIdx] = useState<number>(0);
  const [expandedWalkthrough, setExpandedWalkthrough] = useState<boolean>(true);

  const isProgramming = activity.activityType === 'PROGRAMMING';
  const problems = activity.problems || [];
  const currentProblem = problems[activeProblemIdx] || null;

  return (
    <div className="space-y-6">
      {/* Activity Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
              Activity {activity.activityNumber} &bull; {activity.activityType === 'PROGRAMMING' ? 'Programming Demonstration' : 'Tool Procedure'}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {activity.estimatedMinutes} mins planned
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground mt-1.5">
            {activity.title}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            <strong>Objective:</strong> {activity.objective}
          </p>
        </div>
      </div>

      {/* Programming Demonstration Mode */}
      {isProgramming && currentProblem && (
        <div className="space-y-5">
          {/* Multiple Problems Selector Tab */}
          {problems.length > 1 && (
            <div className="flex items-center gap-2 border-b border-border/60 pb-2">
              {problems.map((prob, idx) => (
                <button
                  key={prob.problemNumber}
                  type="button"
                  onClick={() => setActiveProblemIdx(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeProblemIdx === idx
                      ? 'bg-primary text-primary-foreground font-semibold shadow-sm'
                      : 'bg-muted/60 text-muted-foreground hover:bg-muted'
                  }`}
                >
                  Problem {prob.problemNumber}: {prob.title}
                </button>
              ))}
            </div>
          )}

          {/* Problem Statement Card */}
          <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Code2 className="h-4 w-4 text-primary" />
                Problem {currentProblem.problemNumber}: {currentProblem.title}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-foreground border border-border/40">
                Difficulty: {currentProblem.difficulty}
              </span>
            </div>
            <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">
              {currentProblem.problemStatement}
            </p>
            {currentProblem.instructorApproach && (
              <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20 text-xs text-muted-foreground">
                <strong className="text-foreground">Pedagogical Approach:</strong> {currentProblem.instructorApproach}
              </div>
            )}
          </div>

          {/* Demonstration Source Code */}
          <div className="rounded-xl border border-border/80 bg-zinc-950 text-zinc-100 overflow-hidden shadow-md">
            <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800 text-xs text-zinc-400">
              <span className="font-mono flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-emerald-400" />
                {programmingLanguage || 'Solution Code'}
              </span>
              <span className="text-[11px] text-zinc-500">Live Demonstration Code</span>
            </div>
            <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto text-emerald-300">
              <code>{currentProblem.code}</code>
            </pre>
          </div>

          {/* Expected Output Card (Terminal Style) */}
          <div className="rounded-xl border border-border/80 bg-zinc-950 text-zinc-100 overflow-hidden shadow-sm">
            <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border-b border-zinc-800 text-xs text-zinc-400">
              <Terminal className="h-3.5 w-3.5 text-blue-400" />
              <span>Expected Terminal Output (stdout)</span>
            </div>
            <pre className="p-3.5 text-xs font-mono text-zinc-200 whitespace-pre-wrap">
              {currentProblem.expectedOutput}
            </pre>
          </div>

          {/* Line-by-Line Walkthrough */}
          {currentProblem.lineByLineWalkthrough && currentProblem.lineByLineWalkthrough.length > 0 && (
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedWalkthrough(!expandedWalkthrough)}
                className="w-full flex items-center justify-between p-3.5 bg-muted/40 hover:bg-muted/60 text-xs font-semibold text-foreground transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Line-by-Line Code Walkthrough
                </span>
                {expandedWalkthrough ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
              {expandedWalkthrough && (
                <div className="p-4 space-y-2 text-xs divide-y divide-border/40">
                  {currentProblem.lineByLineWalkthrough.map((step, idx) => (
                    <div key={idx} className="pt-2 first:pt-0 grid grid-cols-1 md:grid-cols-4 gap-2">
                      <div className="font-mono text-[11px] text-primary font-semibold">
                        {step.lines}
                      </div>
                      <div className="md:col-span-3 text-muted-foreground leading-relaxed">
                        {step.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Common Errors & Debugging */}
          {currentProblem.commonErrors && currentProblem.commonErrors.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                <AlertCircle className="h-4 w-4" />
                Common Mistakes & Debugging Guidance
              </div>
              <div className="space-y-2 text-xs">
                {currentProblem.commonErrors.map((err, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-background/80 border border-border/50 space-y-1">
                    <p className="font-semibold text-rose-600 dark:text-rose-400">
                      Pitfall: {err.mistake}
                    </p>
                    <p className="text-muted-foreground text-[11px]">
                      {err.explanation}
                    </p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium pt-0.5">
                      Fix: {err.fix}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Non-Programming Tool Mode */}
      {!isProgramming && (
        <div className="space-y-5">
          {/* Tool Setup Card */}
          <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Wrench className="h-4 w-4 text-primary" />
              Environment & Tool Requirements
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
              {activity.toolName && (
                <div className="p-2.5 rounded-lg bg-muted/40 border border-border/40">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Tool / Platform
                  </span>
                  <span className="font-semibold text-foreground">
                    {activity.toolName} {activity.toolVersion ? `(v${activity.toolVersion})` : ''}
                  </span>
                </div>
              )}
              {activity.completionCriteria && (
                <div className="p-2.5 rounded-lg bg-muted/40 border border-border/40">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Completion Criteria
                  </span>
                  <span className="text-foreground text-[11px]">
                    {activity.completionCriteria}
                  </span>
                </div>
              )}
            </div>
            {activity.setupInstructions && (
              <p className="text-xs text-muted-foreground whitespace-pre-line pt-1">
                <strong className="text-foreground">Setup Instructions:</strong> {activity.setupInstructions}
              </p>
            )}
          </div>

          {/* Step-by-Step Procedure Checklist */}
          {activity.stepByStepProcedure && activity.stepByStepProcedure.length > 0 && (
            <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4 text-emerald-500" />
                Step-by-Step Laboratory Procedure
              </h3>
              <ol className="space-y-2 text-xs">
                {activity.stepByStepProcedure.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-muted/20 border border-border/40">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-[10px] flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-foreground leading-relaxed flex-1">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Troubleshooting Guide */}
          {activity.troubleshootingGuide && activity.troubleshootingGuide.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-2">
              <h3 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4" />
                Troubleshooting & Simulator Quirks
              </h3>
              <div className="space-y-2 text-xs">
                {activity.troubleshootingGuide.map((item, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-background/80 border border-border/50">
                    <p className="font-semibold text-foreground">Issue: {item.problem}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Solution: {item.solution}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
