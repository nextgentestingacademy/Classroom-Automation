import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { resolveUserFromClaims, assertRole } from '@/lib/auth/session';
import { listFacultySubjectsAction } from '@/lib/actions/subjects';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Calendar, Clock, CheckCircle2, ArrowRight, Plus } from 'lucide-react';

export default async function FacultyDashboardPage() {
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

  // Enforce server-side role check
  try {
    assertRole(authenticatedUser, ['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN']);
  } catch {
    redirect('/dashboard?error=unauthorized');
  }

  const subjectsResult = await listFacultySubjectsAction();
  const subjects = subjectsResult.success && subjectsResult.data ? subjectsResult.data.subjects : [];
  const configuredCount = subjects.filter((s) => s.status === 'CONFIGURED').length;
  const draftCount = subjects.filter((s) => s.status === 'DRAFT').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Faculty Workspace</h1>
            <Badge variant="default">{authenticatedUser.role}</Badge>
          </div>
          <p className="text-sm text-gray-500">
            Course configuration studio, curriculum delivery, and assessment grading console.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/faculty/subjects">
            <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>View All Courses</span>
            </Button>
          </Link>
          <Link href="/faculty/subjects/new">
            <Button variant="default" size="sm" className="inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Launch Subject Wizard</span>
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Link href="/faculty/subjects" className="block">
          <Card className="hover:border-primary-900/50 transition-all cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Assigned Courses</CardTitle>
              <BookOpen className="w-4 h-4 text-primary-900" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-gray-900">{subjects.length} Total</div>
              <p className="text-[11px] text-gray-400 mt-1">
                {configuredCount} Configured &bull; {draftCount} Draft
              </p>
            </CardContent>
          </Card>
        </Link>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Upcoming Lectures</CardTitle>
            <Calendar className="w-4 h-4 text-primary-900" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-gray-900">0 Scheduled</div>
            <p className="text-[11px] text-gray-400 mt-1">Scheduled for Phase 3</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Evaluation Queue</CardTitle>
            <Clock className="w-4 h-4 text-primary-900" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-gray-900">0 Pending</div>
            <p className="text-[11px] text-gray-400 mt-1">Scheduled for Phase 5 &amp; 6</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Phase 1: Subject Configuration Wizard</CardTitle>
              <CardDescription>
                Tenant: `{authenticatedUser.instituteId.slice(0, 8)}...` &bull; Single-Source-of-Truth Dependency Engine active.
              </CardDescription>
            </div>
            <Link href="/faculty/subjects/new">
              <Button variant="outline" size="sm" className="inline-flex items-center gap-1">
                <span>Start Configuration</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span>
              <strong>5-Step Wizard:</strong> Fields A through K with conditional visibility and automatic stale value cleanup.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span>
              <strong>Document Ingestion:</strong> Magic-byte validated upload (.pdf, .docx, .xlsx) with structured extraction (headings, tables, sheets).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span>
              <strong>Practical Technology Context:</strong> Language, version, runtime, and framework specification captured for automated evaluation.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
