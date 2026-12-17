'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Plus, Clock, Code, FileText, ArrowRight } from 'lucide-react';
import type { Subject } from '@/lib/db/schema/subjects';

interface SubjectListProps {
  subjects: Subject[];
}

export function SubjectList({ subjects }: SubjectListProps) {
  if (subjects.length === 0) {
    return (
      <div className="text-center p-12 bg-white rounded-lg border border-dashed border-gray-300">
        <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-900">No Courses Configured Yet</h3>
        <p className="text-sm text-gray-500 max-w-md mx-auto mt-1 mb-6">
          Start by launching the 5-step Faculty Subject Configuration Wizard to specify course modules, syllabus documents, and technology context.
        </p>
        <Link href="/faculty/subjects/new">
          <Button variant="default" className="inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>Launch Subject Wizard</span>
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Configured Courses</h2>
          <p className="text-sm text-gray-500">
            {subjects.length} course{subjects.length > 1 ? 's' : ''} assigned or managed by you.
          </p>
        </div>
        <Link href="/faculty/subjects/new">
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            <span>New Course</span>
          </Button>
        </Link>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <tr>
              <th className="px-6 py-3">Course</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Modules &amp; Specs</th>
              <th className="px-6 py-3">Technology</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {subjects.map((s) => {
              const hasTheory = s.theoryRequired;
              const hasPractical = s.practicalRequired;

              return (
                <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">{s.name}</div>
                    <div className="text-xs text-gray-400 font-mono mt-0.5">{s.code}</div>
                  </td>

                  <td className="px-6 py-4">
                    {s.status === 'CONFIGURED' ? (
                      <Badge variant="default" className="bg-green-700 hover:bg-green-800">
                        Configured
                      </Badge>
                    ) : s.status === 'DRAFT' ? (
                      <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                        Draft
                      </Badge>
                    ) : (
                      <Badge variant="secondary">{s.status}</Badge>
                    )}
                  </td>

                  <td className="px-6 py-4 text-xs text-gray-600">
                    <div className="space-y-1">
                      {hasTheory && (
                        <div className="flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-primary-900" />
                          <span>
                            Theory: {s.theoryCurriculumReady ? 'Document Uploaded' : `${s.theorySessionsCount ?? 15} ses (${s.theoryHoursPerSession ?? 1.0}h)`}
                          </span>
                        </div>
                      )}
                      {hasPractical && (
                        <div className="flex items-center gap-1">
                          <Code className="w-3.5 h-3.5 text-primary-900" />
                          <span>
                            Lab: {s.practicalCurriculumReady ? 'Manual Uploaded' : `${s.practicalSessionsCount ?? 10} ses (${s.practicalHoursPerSession ?? 2.0}h)`}
                          </span>
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-xs">
                    {hasPractical ? (
                      <div>
                        {s.toolPlatform && (
                          <div className="font-medium text-gray-800">
                            {s.toolPlatform}
                            {s.toolVersion && <span className="text-gray-400 ml-1">v{s.toolVersion}</span>}
                          </div>
                        )}
                        {s.programmingLanguage && (
                          <div className="font-medium text-gray-800">
                            {s.programmingLanguage}
                            {s.languageVersion && <span className="text-gray-400 ml-1">v{s.languageVersion}</span>}
                          </div>
                        )}
                        {s.frameworkLibrary && (
                          <div className="text-[11px] text-gray-400">{s.frameworkLibrary}</div>
                        )}
                        {!s.toolPlatform && !s.programmingLanguage && (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400">N/A</span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {(s.status === 'CONFIGURED' || s.status === 'IN_PROGRESS') && (
                        <Link href={`/faculty/subjects/${s.id}/curriculum`}>
                          <Button size="sm" className="inline-flex items-center gap-1.5 bg-primary-900 text-white hover:bg-primary-800">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Curriculum</span>
                          </Button>
                        </Link>
                      )}
                      <Link href={`/faculty/subjects/${s.id}/edit`}>
                        <Button variant="outline" size="sm" className="inline-flex items-center gap-1">
                          <span>{s.status === 'DRAFT' ? 'Resume Wizard' : 'Edit Config'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
