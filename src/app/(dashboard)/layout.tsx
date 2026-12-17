import * as React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  BookOpen,
  GraduationCap,
  Settings,
  LogOut,
  Users,
  LayoutDashboard,
  Shield,
  FileText,
} from 'lucide-react';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authenticatedUser = await getAuthenticatedUser();

  if (!authenticatedUser) {
    redirect('/login');
  }

  const role = authenticatedUser.role;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Brand */}
        <div className="h-16 px-6 border-b border-gray-200 flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary-900 rounded-lg flex items-center justify-center text-white font-bold text-base shadow-sm">
            N
          </div>
          <div>
            <span className="font-bold text-gray-900 text-base tracking-tight">NGTA</span>
            <span className="text-[10px] text-gray-400 block -mt-1 font-semibold uppercase tracking-wider">
              {role.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Role-Aware Navigation Links */}
        <nav className="flex-1 p-4 space-y-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 text-gray-500" />
            <span>Overview</span>
          </Link>

          {(role === 'SUPER_ADMIN' || role === 'INSTITUTE_ADMIN') && (
            <>
              <div className="pt-4 pb-1 px-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Administration
              </div>
              <Link
                href="/admin"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              >
                <Shield className="w-4 h-4 text-gray-500" />
                <span>Institute Console</span>
              </Link>
              <Link
                href="/admin#users"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              >
                <Users className="w-4 h-4 text-gray-500" />
                <span>Roster & Members</span>
              </Link>
            </>
          )}

          {(role === 'FACULTY' || role === 'INSTITUTE_ADMIN' || role === 'SUPER_ADMIN') && (
            <>
              <div className="pt-4 pb-1 px-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Instruction
              </div>
              <Link
                href="/faculty/subjects"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              >
                <BookOpen className="w-4 h-4 text-gray-500" />
                <span>Subject Manager</span>
              </Link>
              <Link
                href="/faculty/curriculum"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              >
                <FileText className="w-4 h-4 text-gray-500" />
                <span>Curriculum & Sessions</span>
              </Link>
            </>
          )}

          {role === 'PARTICIPANT' && (
            <>
              <div className="pt-4 pb-1 px-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Student Learning
              </div>
              <Link
                href="/participant"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              >
                <GraduationCap className="w-4 h-4 text-gray-500" />
                <span>My Courses</span>
              </Link>
            </>
          )}
        </nav>

        {/* User Info & Sign Out */}
        <div className="p-4 border-t border-gray-200">
          <div className="mb-3 px-1">
            <p className="text-xs font-semibold text-gray-900 truncate">
              {authenticatedUser.firstName || authenticatedUser.email.split('@')[0]}
            </p>
            <p className="text-[11px] text-gray-500 truncate">{authenticatedUser.email}</p>
            <Badge variant="outline" className="mt-1 text-[10px] py-0 px-2">
              {role}
            </Badge>
          </div>

          <form action="/api/auth/signout" method="POST">
            <Button variant="ghost" size="sm" className="w-full justify-start text-xs text-red-600 hover:text-red-700 hover:bg-red-50">
              <LogOut className="w-3.5 h-3.5 mr-2" />
              <span>Sign Out</span>
            </Button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">Classroom Automation Workspace</h2>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500">Tenant:</span>
            <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded text-gray-700">
              {authenticatedUser.instituteId.slice(0, 8)}...
            </span>
          </div>
        </header>

        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
