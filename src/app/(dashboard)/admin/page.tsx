import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { resolveUserFromClaims, assertRole } from '@/lib/auth/session';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Users, Building, AlertCircle } from 'lucide-react';

export default async function AdminDashboardPage() {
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
    assertRole(authenticatedUser, ['SUPER_ADMIN', 'INSTITUTE_ADMIN']);
  } catch {
    redirect('/dashboard?error=unauthorized');
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Institutional Administration</h1>
          <Badge variant="default">{authenticatedUser.role}</Badge>
        </div>
        <p className="text-sm text-gray-500">
          Tenant Console for academic departments, faculty allocations, and student roster.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Active Tenant ID</CardTitle>
            <Building className="w-4 h-4 text-primary-900" />
          </CardHeader>
          <CardContent>
            <div className="text-xs font-mono font-semibold text-gray-900 truncate">
              {authenticatedUser.instituteId}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Row-Level Security Isolated</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Administrator</CardTitle>
            <Shield className="w-4 h-4 text-primary-900" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-semibold text-gray-900 truncate">{authenticatedUser.email}</div>
            <p className="text-[11px] text-gray-400 mt-1">Tenant Scoped Permissions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">System Foundation</CardTitle>
            <Users className="w-4 h-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-semibold text-green-700">Phase 0 Initialized</div>
            <p className="text-[11px] text-gray-400 mt-1">Auth, RLS & Schema Ready</p>
          </CardContent>
        </Card>
      </div>

      {/* Phase 0 Information Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Institutional Infrastructure Status</CardTitle>
          <CardDescription>
            Core multi-tenant authentication, PostgreSQL database schemas, and Row Level Security are operational.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-600">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-xs text-blue-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <strong>Phase 0 Active:</strong> Subject configuration wizards, curriculum generation, and automated assignment workflows are scheduled for subsequent implementation phases according to the project roadmap.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
