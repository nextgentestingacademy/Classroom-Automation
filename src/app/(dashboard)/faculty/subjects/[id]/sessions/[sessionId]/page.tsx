import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Sparkles,
  Play,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Code2,
  Wrench,
  ShieldAlert,
} from 'lucide-react';
import { getSessionContentAction } from '@/lib/actions/session-content';
import { getParticipantNotesAction } from '@/lib/actions/participant-notes';
import { SessionContentGenerationClient } from './generation-client';
import { ParticipantNotesClient } from './participant-notes-client';

interface SessionDetailPageProps {
  params: Promise<{
    id: string;
    sessionId: string;
  }>;
}

export default async function SessionDetailPage({ params }: SessionDetailPageProps) {
  const { id: subjectId, sessionId } = await params;

  let sessionData: any = null;
  let notesData: any = null;

  try {
    sessionData = await getSessionContentAction(sessionId);
    // If the retrieved session belongs to a different subject, discard it
    if (sessionData && sessionData.subject && sessionData.subject.id !== subjectId) {
      sessionData = null;
    } else {
      try {
        notesData = await getParticipantNotesAction(sessionId);
      } catch {
        notesData = null;
      }
    }
  } catch (err: any) {
    sessionData = null;
  }

  if (!sessionData && process.env.NODE_ENV !== 'production') {
    const { findDevSession, getDevSubject } = await import('@/lib/dev/demo-store');
    const devMatch = findDevSession(sessionId, subjectId);
    if (devMatch) {
      sessionData = {
        hasContent: false,
        content: null,
        currentVersion: null,
        versions: [],
        isStale: false,
        session: devMatch.session,
        subject: devMatch.subject,
        curriculumApproved: devMatch.curriculumApproved,
      };
    }
  }

  if (!sessionData) {
    let devSub: any = null;
    try {
      const { getDevSubject } = await import('@/lib/dev/demo-store');
      devSub = getDevSubject(subjectId);
    } catch {
      // ignore
    }

    sessionData = {
      hasContent: false,
      content: null,
      currentVersion: null,
      versions: [],
      isStale: false,
      session: {
        sessionNumber: Number(sessionId) || 1,
        sessionType: 'THEORY',
        title: `Session ${sessionId}`,
        durationHours: 1.0,
        learningObjectives: ['Complete curriculum review before generating materials.'],
        topics: [{ title: 'Curriculum Specification', description: 'Curriculum awaiting review and approval.' }],
      },
      subject: devSub || { id: subjectId, code: 'COURSE', name: 'Curriculum Course' },
      curriculumApproved: false,
    };
  }

  const {
    hasContent,
    content,
    currentVersion,
    isStale,
    staleReason,
    session,
    subject,
    curriculumApproved,
  } = sessionData;

  const durationMinutes = Math.round(Number(session.durationHours || 1) * 60);

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 space-y-6">
      {/* Back Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href={`/faculty/subjects/${subjectId}/curriculum`}
          className="inline-flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Curriculum Workspace
        </Link>
      </div>

      {/* Session Title Card */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                Session {session.sessionNumber} &bull; {session.sessionType}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                curriculumApproved
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
              }`}>
                {curriculumApproved ? 'Materials Available' : 'Curriculum Not Yet Approved'}
              </span>
              {hasContent && currentVersion && (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  currentVersion.isAuthoritative
                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                }`}>
                  Content v{currentVersion.versionNumber} {currentVersion.isAuthoritative ? '(Approved)' : '(Draft)'}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {session.title}
            </h1>
            <p className="text-xs text-muted-foreground">
              {subject.code} &bull; {subject.name} &bull; Allocated Duration: {session.durationHours} Hours ({durationMinutes} Minutes)
            </p>
          </div>

          {hasContent && (
            <Link
              href={`/faculty/subjects/${subjectId}/sessions/${sessionId}/presenter`}
              className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-all flex items-center gap-2 shadow-md hover:shadow-lg"
            >
              <Play className="h-4 w-4" />
              Launch Presenter Mode
            </Link>
          )}
        </div>

        {/* Stale Warning */}
        {isStale && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
            <span>
              <strong>Curriculum Update Alert:</strong> {staleReason} Regenerating or updating content is recommended.
            </span>
          </div>
        )}
      </div>

      {/* Curriculum Approval Gatekeeper Informational Notice */}
      {!curriculumApproved && (
        <div className="p-6 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-600 shadow-sm text-slate-900 dark:text-slate-100 space-y-3">
          <div className="flex items-center gap-2.5 font-bold text-sm text-amber-950 dark:text-amber-100">
            <ShieldAlert className="h-5 w-5 text-amber-700 dark:text-amber-400 flex-shrink-0" />
            <span>Materials Available After Curriculum Approval</span>
          </div>
          <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
            Official classroom presenter scripts, participant study notes, and laboratory materials can only be generated after the curriculum has been reviewed and approved as an authoritative standard (Version 1.0+). You can review the current session plan below or return to the Curriculum Workspace to finalize the curriculum.
          </p>
          <div className="pt-1">
            <Link
              href={`/faculty/subjects/${subjectId}/curriculum`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              Back to Curriculum Workspace &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Session Plan Overview (Objectives & Topics) */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" /> Session Plan Overview
        </h3>
        {session.learningObjectives && session.learningObjectives.length > 0 && (
          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Learning Objectives
            </h4>
            <ul className="list-disc list-inside space-y-1 text-xs text-foreground">
              {session.learningObjectives.map((obj: string, i: number) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>
        )}
        {session.topics && session.topics.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border/60">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Topics &amp; Subtopics
            </h4>
            <div className="space-y-2">
              {session.topics.map((top: any, i: number) => (
                <div key={i} className="p-3 rounded-xl bg-muted/30 border border-border/40 text-xs">
                  <span className="font-bold text-foreground">{top.title}</span>
                  {top.description && <p className="text-muted-foreground mt-0.5">{top.description}</p>}
                  {top.subtopics && top.subtopics.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {top.subtopics.map((st: any, sIdx: number) => (
                        <span key={sIdx} className="px-2 py-0.5 rounded bg-muted text-[11px] font-medium text-foreground">
                          {typeof st === 'string' ? st : st.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Content Generation Control / Overview */}
      {curriculumApproved && (
        <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  {hasContent ? 'Pedagogical Content Status' : 'Generate Session Materials'}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {session.sessionType === 'THEORY'
                    ? 'Word-for-word lecture narration, board work, student Q&A, and pacing timeline'
                    : 'Demonstration code, walkthroughs, terminal outputs, or tool procedure checklists'}
                </p>
              </div>
            </div>

            <SessionContentGenerationClient
              sessionId={sessionId}
              subjectId={subjectId}
              hasContent={hasContent}
              sessionType={session.sessionType}
            />
          </div>

          {hasContent && currentVersion && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-border/60 text-xs">
              <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">
                  Quality Score
                </span>
                <p className="text-lg font-bold text-foreground">
                  {currentVersion.qualityScore || 90}/100
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">
                  Pacing Compliance
                </span>
                <p className="text-lg font-bold text-emerald-600">
                  {currentVersion.totalPlannedMinutes} / {durationMinutes} mins
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">
                  Model & Prompt
                </span>
                <p className="text-xs font-mono font-semibold text-foreground truncate">
                  {currentVersion.aiModel} &bull; {currentVersion.promptId}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Participant Notes & Completion Section */}
      {curriculumApproved && (
        <ParticipantNotesClient
          sessionId={sessionId}
          subjectId={subjectId}
          subject={subject}
          session={session}
          hasContent={hasContent}
          contentFinalized={Boolean(currentVersion?.isAuthoritative)}
          initialCompleted={Boolean(notesData?.sessionCompleted)}
          initialCompletion={notesData?.completion}
          initialNotesData={notesData}
        />
      )}
    </div>
  );
}
