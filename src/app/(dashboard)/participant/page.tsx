import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { resolveUserFromClaims } from '@/lib/auth/session';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { GraduationCap, BookOpen, Award, CheckCircle2 } from 'lucide-react';

export default async function ParticipantDashboardPage() {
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

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Student Learning Portal</h1>
          <Badge variant="secondary">{authenticatedUser.role}</Badge>
        </div>
        <p className="text-sm text-gray-500">
          Enrolled courses, lecture notes repository, assignments, and grades.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Enrolled Courses</CardTitle>
            <BookOpen className="w-4 h-4 text-primary-900" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-gray-900">0 Active</div>
            <p className="text-[11px] text-gray-400 mt-1">Enrollment foundation established</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Active Assignments</CardTitle>
            <GraduationCap className="w-4 h-4 text-primary-900" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-gray-900">0 Due</div>
            <p className="text-[11px] text-gray-400 mt-1">Scheduled for Phase 5 & 6</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Academic Standing</CardTitle>
            <Award className="w-4 h-4 text-primary-900" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-semibold text-gray-900">Good Standing</div>
            <p className="text-[11px] text-gray-400 mt-1">Grade tracking ready</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Participant Foundation Status</CardTitle>
          <CardDescription>
            Participant identity linked to student ID `{authenticatedUser.id.slice(0, 8)}...` in institute `{authenticatedUser.instituteId.slice(0, 8)}...`.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span>Database table `enrollments` links participant identity to assigned subject offerings.</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span>PostgreSQL RLS policies prevent students from accessing unpublished faculty presenter notes or peer submissions.</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span>Full interactive participant submission portal and gradebook are scheduled for Phase 8.</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
