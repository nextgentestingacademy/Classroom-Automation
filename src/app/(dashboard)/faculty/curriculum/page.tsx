import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { resolveUserFromClaims, assertRole } from '@/lib/auth/session';
import { listFacultySubjectsAction } from '@/lib/actions/subjects';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  BookOpen,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Layers,
  Settings,
} from 'lucide-react';

export default async function FacultyCurriculumHubPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const authenticatedUser = resolveUserFromClaims({
    id: user.id,
    email: user.email,
    app_metadata: user.app_metadata,
    user_metadata: user.user_metadata,
  });

  if (!authenticatedUser) redirect('/login');

  try {
    assertRole(authenticatedUser, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);
  } catch {
    redirect('/dashboard?error=unauthorized');
  }

  const result = await listFacultySubjectsAction();
  const subjects = result.success && result.data ? result.data.subjects : [];

  // Metrics
  const totalSubjects = subjects.length;
  const configuredSubjects = subjects.filter((s) => s.status === 'CONFIGURED');
  const draftSubjects = subjects.filter((s) => s.status === 'DRAFT');

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
              <FileText className="w-6 h-6 text-primary" />
              Curriculum &amp; Sessions
            </h1>
            <Badge variant="outline" className="text-xs">Curriculum Studio Hub</Badge>
          </div>
          <p className="text-sm text-gray-500">
            Generate, customize, selectively refine, and approve structured course curricula and session delivery roadmaps.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/faculty/subjects">
            <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>Subject Manager</span>
            </Button>
          </Link>
          <Link href="/faculty/subjects/new">
            <Button size="sm" className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Configure New Course</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Courses</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{totalSubjects}</p>
              <p className="text-xs text-gray-400 mt-0.5">Assigned teaching subjects</p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <BookOpen className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Studio Ready</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{configuredSubjects.length}</p>
              <p className="text-xs text-gray-400 mt-0.5">Policy finalized &amp; generation ready</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Configuration Pending</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{draftSubjects.length}</p>
              <p className="text-xs text-gray-400 mt-0.5">Incomplete subject wizard setup</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Curriculum Roster by Subject */}
      <Card className="border-gray-200 shadow-sm bg-white">
        <CardHeader className="pb-3 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                Course Curriculum Workspaces
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Direct access to curriculum review, session editing, and authoritative approval for each course.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 divide-y divide-gray-100">
          {subjects.length === 0 ? (
            <div className="p-12 text-center">
              <AlertCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-gray-900 mb-1">No Courses Configured Yet</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                Begin by configuring your academic subjects to enable automated curriculum generation and session design.
              </p>
              <Link href="/faculty/subjects/new">
                <Button size="sm">Create First Subject</Button>
              </Link>
            </div>
          ) : (
            subjects.map((subject: any) => {
              const isConfigured = subject.status === 'CONFIGURED';
              const hasTheory = Boolean(subject.theorySessionsCount && subject.theorySessionsCount > 0);
              const hasPractical = Boolean(subject.practicalSessionsCount && subject.practicalSessionsCount > 0);

              return (
                <div
                  key={subject.id}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                        {subject.code || 'NO-CODE'}
                      </span>
                      <h4 className="font-semibold text-gray-900 text-sm tracking-tight truncate">
                        {subject.name}
                      </h4>
                      <Badge
                        variant={isConfigured ? 'default' : 'secondary'}
                        className="text-[10px] uppercase tracking-wider"
                      >
                        {subject.status}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
                      {subject.department && <span>Dept: {subject.department}</span>}
                      {subject.degree && <span>• Degree: {subject.degree}</span>}
                      <span>• Sem: {subject.semester || 1}</span>
                      {subject.programmingLanguage && (
                        <span className="text-primary font-medium">
                          • Tech: {subject.programmingLanguage} {subject.languageVersion || ''}
                        </span>
                      )}
                      {subject.toolPlatform && !subject.programmingLanguage && (
                        <span className="text-primary font-medium">
                          • Tool: {subject.toolPlatform}
                        </span>
                      )}
                    </div>

                    {/* Track Badges */}
                    <div className="flex items-center gap-2 pt-1">
                      {hasTheory && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                          Theory: {subject.theorySessionsCount} sessions ({subject.theoryHoursPerSession}h/session)
                        </span>
                      )}
                      {hasPractical && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                          Practical: {subject.practicalSessionsCount} labs ({subject.practicalHoursPerSession}h/session)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 self-start md:self-center shrink-0">
                    {isConfigured ? (
                      <Link href={`/faculty/subjects/${subject.id}/curriculum`}>
                        <Button size="sm" className="inline-flex items-center gap-1.5 shadow-sm font-medium">
                          <span>Open Curriculum Studio</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    ) : (
                      <Link href={`/faculty/subjects/${subject.id}/edit`}>
                        <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5 text-amber-700 border-amber-300 bg-amber-50/50 hover:bg-amber-100">
                          <Settings className="w-3.5 h-3.5" />
                          <span>Complete Setup</span>
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
