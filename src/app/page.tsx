import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ShieldCheck, BookOpen, Terminal, CheckCircle2, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation Header */}
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-primary-900 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm">
              N
            </div>
            <div>
              <span className="font-bold text-gray-900 text-lg tracking-tight">NGTA</span>
              <span className="text-xs text-gray-500 block -mt-1 font-medium">Classroom Automation</span>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/login">
              <Button variant="outline" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/login">
              <Button size="sm">
                Access Portal <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-primary-900 text-xs font-semibold mb-6">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Enterprise Academic Automation Platform</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight max-w-3xl mb-6">
          Autonomous Instructional Lifecycle & Assessment Platform
        </h1>

        <p className="text-lg text-gray-600 max-w-2xl mb-10 leading-relaxed">
          From curriculum synthesis, verbatim presenter scripts, and idempotent session completion to automated theory grading and sandboxed GitHub code execution.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <Link href="/login">
            <Button size="lg" className="w-full sm:w-auto px-8">
              Faculty & Student Sign In
            </Button>
          </Link>
          <Link href="/login?role=admin">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Institute Administration
            </Button>
          </Link>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full text-left">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-primary-900 flex items-center justify-center mb-3">
                <BookOpen className="w-5 h-5" />
              </div>
              <CardTitle className="text-base">Curriculum & Delivery</CardTitle>
              <CardDescription>
                AI-assisted syllabus decomposition, session-wise hourly pacing, and word-by-word read-aloud presenter scripts.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-gray-500 space-y-1.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Deterministic hour allocation</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Faculty-in-the-loop review & approval</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <CardTitle className="text-base">Semantic Theory Grading</CardTitle>
              <CardDescription>
                Evaluates subjective paragraphs against explicit conceptual rubrics, detecting missing knowledge and fallacies.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-gray-500 space-y-1.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Concept-level semantic grading</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Deterministic objective parts (0-10 score)</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center mb-3">
                <Terminal className="w-5 h-5" />
              </div>
              <CardTitle className="text-base">Sandboxed GitHub Runner</CardTitle>
              <CardDescription>
                Air-gapped gVisor micro-containers execute student GitHub repositories under strict resource constraints.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-gray-500 space-y-1.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>cgroups CPU & 512MB RAM limits</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Zero execution on primary web server</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white py-6 text-center text-xs text-gray-500">
        <p>© 2026 NextGen Workflow Automation. NGTA Classroom Automation System. All rights reserved.</p>
      </footer>
    </div>
  );
}
