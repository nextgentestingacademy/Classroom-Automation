import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { resolveUserFromClaims, assertRole } from '@/lib/auth/session';
import { listFacultySubjectsAction } from '@/lib/actions/subjects';
import { SubjectList } from '@/components/subjects/subject-list';

export default async function FacultySubjectsPage() {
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

  return (
    <div className="space-y-6">
      <SubjectList subjects={subjects} />
    </div>
  );
}
