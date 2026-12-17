import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { subjects } from '@/lib/db/schema/subjects';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { determineCurriculumScenario } from '@/lib/curriculum/decision';
import { getCurriculumAction } from '@/lib/actions/curriculum';
import { CurriculumWorkspace } from '@/components/curriculum/curriculum-workspace';

interface CurriculumPageProps {
  params: Promise<{ id: string }>;
}

export default async function FacultySubjectCurriculumPage({
  params,
}: CurriculumPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/login');
  }

  if (!['FACULTY', 'INSTITUTE_ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    redirect('/dashboard');
  }

  const { id } = await params;

  // Fetch subject
  let subject: any = null;
  try {
    const [sub] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, id));
    subject = sub;
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      const { getDevSubject } = await import('@/lib/dev/demo-store');
      subject = getDevSubject(id);
    }
  }

  if (!subject) {
    notFound();
  }

  if (user.role !== 'SUPER_ADMIN' && subject.instituteId !== user.instituteId) {
    redirect('/faculty/subjects');
  }

  // Evaluate decisions for both modules
  const theoryDecision = determineCurriculumScenario(subject, 'THEORY');
  const practicalDecision = determineCurriculumScenario(subject, 'PRACTICAL');

  // Load existing curricula if any
  let initialTheoryData = null;
  let initialPracticalData = null;

  try {
    if (subject.theoryRequired) {
      initialTheoryData = await getCurriculumAction(subject.id, 'THEORY');
    }
  } catch {
    // Fresh subject without curriculum
  }

  try {
    if (subject.practicalRequired) {
      initialPracticalData = await getCurriculumAction(subject.id, 'PRACTICAL');
    }
  } catch {
    // Fresh subject without curriculum
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 sm:px-6">
      <CurriculumWorkspace
        subject={subject}
        initialTheoryData={initialTheoryData}
        initialPracticalData={initialPracticalData}
        theoryDecision={theoryDecision}
        practicalDecision={practicalDecision}
      />
    </div>
  );
}
