import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert, Sparkles, Layers } from 'lucide-react';
import { getSessionContentAction } from '@/lib/actions/session-content';
import { PresenterWorkspace } from '@/components/presenter/presenter-workspace';

interface PresenterPageProps {
  params: Promise<{
    id: string;
    sessionId: string;
  }>;
}

export default async function PresenterPage({ params }: PresenterPageProps) {
  const { id: subjectId, sessionId } = await params;

  let sessionData: any = null;
  try {
    sessionData = await getSessionContentAction(sessionId);
    if (sessionData && sessionData.subject && sessionData.subject.id !== subjectId) {
      sessionData = null;
    }
  } catch {
    sessionData = null;
  }

  if (!sessionData && process.env.NODE_ENV !== 'production') {
    try {
      const { findDevSession } = await import('@/lib/dev/demo-store');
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
    } catch {
      // ignore
    }
  }

  // If content is generated and available, render the Presenter Workspace
  if (sessionData?.hasContent && sessionData?.content) {
    return (
      <PresenterWorkspace
        subject={sessionData.subject}
        session={sessionData.session}
        initialContent={sessionData.content}
        currentVersion={sessionData.currentVersion}
        versions={sessionData.versions}
        isStale={sessionData.isStale}
        staleReason={sessionData.staleReason}
      />
    );
  }

  // Explicit Phase 4B Phase Gatekeeper UI
  const sessionTitle = sessionData?.session?.title || `Session ${sessionId}`;
  const subjectName = sessionData?.subject?.name || 'Curriculum Subject';

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6">
      <div className="mb-6">
        <Link
          href={`/faculty/subjects/${subjectId}/sessions/${sessionId}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Session Details
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 text-amber-600">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 mb-3">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Phase 4B Release Gate
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">
                Presenter Mode & Script Engine
              </h1>
              <p className="text-slate-600 text-base leading-relaxed mb-4">
                Presenter Script generation is available after the Phase 4B session-content engine is enabled.
                Under Phase 4A, curriculum structures and selective session regeneration are actively managed.
              </p>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 text-left mb-6">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Target Session Context
                </div>
                <div className="text-sm font-medium text-slate-800">
                  {subjectName} &bull; {sessionTitle}
                </div>
              </div>
              <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
                <Link
                  href={`/faculty/subjects/${subjectId}/sessions/${sessionId}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-medium text-sm hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Return to Session Details
                </Link>
                <Link
                  href={`/faculty/subjects/${subjectId}/curriculum`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-100 text-slate-700 font-medium text-sm hover:bg-slate-200 transition-colors"
                >
                  <Layers className="w-4 h-4" />
                  View Curriculum Matrix
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
