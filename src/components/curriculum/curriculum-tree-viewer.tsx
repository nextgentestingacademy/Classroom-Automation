'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Layers,
  Clock,
  Edit2,
  ChevronDown,
  ChevronRight,
  BookMarked,
  CheckCircle,
  Play,
} from 'lucide-react';
import type {
  StructuredCurriculumTree,
  CurriculumSessionItem,
} from '@/lib/curriculum/types';

interface CurriculumTreeViewerProps {
  curriculum: StructuredCurriculumTree;
  isReadOnly: boolean;
  subjectId?: string;
  onEditSession: (session: CurriculumSessionItem) => void;
}

export function CurriculumTreeViewer({
  curriculum,
  isReadOnly,
  subjectId,
  onEditSession,
}: CurriculumTreeViewerProps) {
  // Collapsed modules state (default all open)
  const [collapsedModules, setCollapsedModules] = useState<Record<number, boolean>>({});

  const toggleModule = (modNum: number) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [modNum]: !prev[modNum],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Course Level Learning Outcomes */}
      {curriculum.courseLearningOutcomes &&
        curriculum.courseLearningOutcomes.length > 0 && (
          <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <BookMarked className="h-4 w-4 text-primary" />
              Course Learning Outcomes (CLOs)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
              {curriculum.courseLearningOutcomes.map((clo, idx) => (
                <div
                  key={idx}
                  className="flex items-start space-x-2 text-xs p-2.5 rounded-lg border border-border bg-muted/20"
                >
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold text-[10px] flex-shrink-0">
                    {clo.outcomeCode}
                  </span>
                  <p className="text-muted-foreground flex-1 leading-relaxed">
                    {clo.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Modules List */}
      <div className="space-y-4">
        {!curriculum?.modules || curriculum.modules.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-border rounded-xl bg-muted/10">
            <p className="text-xs text-muted-foreground">
              No modules or sessions defined in this curriculum version.
            </p>
          </div>
        ) : (
          curriculum.modules.map((mod) => {
            const isCollapsed = Boolean(collapsedModules[mod.moduleNumber]);
            const sessions = Array.isArray(mod.sessions) ? mod.sessions : [];
            return (
              <div
                key={mod.moduleNumber}
                className="rounded-xl border border-border bg-card shadow-sm overflow-hidden"
              >
                {/* Module Header */}
                <div
                  className="flex items-center justify-between p-4 bg-muted/40 cursor-pointer hover:bg-muted/60 transition-colors border-b border-border/60"
                  onClick={() => toggleModule(mod.moduleNumber)}
                >
                  <div className="flex items-center space-x-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold text-xs">
                      M{mod.moduleNumber}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Module {mod.moduleNumber}: {mod.title.replace(/^(Module\s+\d+:\s*)+/i, '')}
                      </h3>
                      {mod.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {mod.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium bg-muted px-2.5 py-1 rounded-full">
                      <Clock className="h-3 w-3" />
                      {mod.estimatedHours} hrs ({sessions.length} sessions)
                    </span>
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>
                </div>

                {/* Module Sessions */}
                {!isCollapsed && (
                  <div className="p-4 space-y-3 bg-card">
                    {sessions.map((session) => (
                    <div
                      key={session.sessionNumber}
                      className="p-3.5 rounded-lg border border-border bg-muted/10 hover:border-primary/30 transition-all space-y-2.5"
                    >
                      {/* Session Title Bar */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-2.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded bg-muted text-muted-foreground font-bold text-[11px] flex-shrink-0 mt-0.5">
                            {session.sessionNumber}
                          </span>
                          <div>
                            <h4 className="text-xs font-semibold text-foreground">
                              {session.title}
                            </h4>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <Clock className="h-2.5 w-2.5" />
                                {session.durationHours} hrs
                              </span>
                              {session.sourceReference && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                                  Source: {session.sourceReference}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {subjectId && (
                            <Link
                              href={`/faculty/subjects/${subjectId}/sessions/${(session as any).id || session.sessionNumber}`}
                              className="text-xs font-semibold text-primary hover:text-primary/80 flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-primary/10 transition-colors"
                            >
                              <Play className="h-3 w-3" />
                              Materials
                            </Link>
                          )}
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => onEditSession(session)}
                              className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-muted transition-colors"
                            >
                              <Edit2 className="h-3 w-3" /> Edit
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Learning Objectives */}
                      {session.learningObjectives &&
                        session.learningObjectives.length > 0 && (
                          <div className="pl-8 space-y-1 text-xs">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                              Learning Objectives:
                            </span>
                            <ul className="list-disc list-inside space-y-0.5 text-muted-foreground text-[11px]">
                              {session.learningObjectives.map((obj, oIdx) => (
                                <li key={oIdx}>{obj}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {/* Topics & Subtopics */}
                      {session.topics && session.topics.length > 0 && (
                        <div className="pl-8 pt-1 border-t border-border/50">
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {session.topics.map((t, tIdx) => (
                              <div
                                key={tIdx}
                                className="text-[11px] px-2 py-0.5 rounded bg-muted/60 text-foreground border border-border/40"
                              >
                                <span className="font-medium">{t.title}</span>
                                {t.subtopics && t.subtopics.length > 0 && (
                                  <span className="text-muted-foreground ml-1">
                                    ({t.subtopics.map((s) => s.title).join(', ')})
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
      </div>
    </div>
  );
}
