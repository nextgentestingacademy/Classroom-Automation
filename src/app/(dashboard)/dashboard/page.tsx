import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { resolveUserFromClaims } from '@/lib/auth/session';

export default async function DashboardRouterPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const authenticatedUser = resolveUserFromClaims({
    id: user.id,
    email: user.email,
    app_metadata: user.app_metadata,
    user_metadata: user.user_metadata,
  });

  if (!authenticatedUser) {
    redirect('/login');
  }

  // Redirect based on primary role
  switch (authenticatedUser.role) {
    case 'SUPER_ADMIN':
    case 'INSTITUTE_ADMIN':
      redirect('/admin');
    case 'FACULTY':
      redirect('/faculty');
    case 'PARTICIPANT':
    default:
      redirect('/participant');
  }
}
