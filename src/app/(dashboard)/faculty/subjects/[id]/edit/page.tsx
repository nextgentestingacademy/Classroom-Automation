import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { resolveUserFromClaims, assertRole } from '@/lib/auth/session';
import { getSubjectAction } from '@/lib/actions/subjects';
import { getSubjectDocumentsAction } from '@/lib/actions/documents';
import { SubjectWizard } from '@/components/subjects/subject-wizard';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

interface EditSubjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditSubjectPage({ params }: EditSubjectPageProps) {
  const { id } = await params;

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

  const [subjectRes, docsRes] = await Promise.all([
    getSubjectAction(id),
    getSubjectDocumentsAction(id),
  ]);

  if (!subjectRes.success || !subjectRes.data) {
    redirect('/faculty/subjects?error=not_found');
  }

  const subject = subjectRes.data.subject;
  const documents = docsRes.success && docsRes.data ? docsRes.data.documents : [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Link
          href="/faculty/subjects"
          className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Courses</span>
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Configure Course: {subject.name}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Code: <span className="font-mono text-gray-700">{subject.code}</span> | Status:{' '}
          <span className="font-semibold">{subject.status}</span>
        </p>
      </div>

      <SubjectWizard initialSubject={subject} initialDocuments={documents} />
    </div>
  );
}
