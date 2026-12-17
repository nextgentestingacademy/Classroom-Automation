'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { AlertCircle } from 'lucide-react';
import type { SubjectConfigState } from '@/lib/subject-config/dependencies';

interface StepBasicInfoProps {
  state: Partial<SubjectConfigState>;
  onChange: (updates: Partial<SubjectConfigState>) => void;
  errors?: Record<string, string[]>;
}

export function StepBasicInfo({ state, onChange, errors }: StepBasicInfoProps) {
  const isNoModuleSelected = !state.theoryRequired && !state.practicalRequired;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Basic Subject Information</h2>
        <p className="text-sm text-gray-500">
          Enter the official course name, unique subject code, and specify which instruction modules are required.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Subject Name <span className="text-red-500">*</span>
          </label>
          <Input
            placeholder="e.g. Advanced Operating Systems"
            value={state.name || ''}
            onChange={(e) => onChange({ name: e.target.value })}
            error={errors?.name?.[0]}
          />
          <p className="text-xs text-gray-400 mt-1">Descriptive title of the subject as listed in the academic catalog.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Subject Code <span className="text-red-500">*</span>
          </label>
          <Input
            placeholder="e.g. CS-401 or CSE302"
            value={state.code || ''}
            onChange={(e) => onChange({ code: e.target.value.toUpperCase() })}
            error={errors?.code?.[0]}
          />
          <p className="text-xs text-gray-400 mt-1">Unique institutional code (uppercase letters, numbers, hyphens, underscores).</p>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h3 className="text-sm font-medium text-gray-900 mb-2">Instructional Modules Selection</h3>
        <p className="text-xs text-gray-500 mb-4">
          At least one module must be selected. You can enable both for comprehensive theory and lab courses.
        </p>

        {isNoModuleSelected && (
          <div className="flex items-center gap-2 p-3 mb-4 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>At least one instructional module (Theory or Practical) must be required.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Field B: Theory Module */}
          <div
            className={`p-4 rounded-lg border transition-all cursor-pointer ${
              state.theoryRequired
                ? 'border-primary-900 bg-primary-50/20'
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => onChange({ theoryRequired: !state.theoryRequired })}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-gray-900">Theory Module (Field B)</span>
                <p className="text-xs text-gray-500 mt-1">
                  Lectures, slide presentations, participant reading notes, and conceptual topics.
                </p>
              </div>
              <input
                type="checkbox"
                checked={state.theoryRequired ?? true}
                onChange={() => {}} // Handled by parent div
                className="h-4 w-4 rounded border-gray-300 text-primary-900 focus:ring-primary-900"
              />
            </div>
          </div>

          {/* Field C: Practical Module */}
          <div
            className={`p-4 rounded-lg border transition-all cursor-pointer ${
              state.practicalRequired
                ? 'border-primary-900 bg-primary-50/20'
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => onChange({ practicalRequired: !state.practicalRequired })}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-gray-900">Practical Module (Field C)</span>
                <p className="text-xs text-gray-500 mt-1">
                  Hands-on laboratory sessions, programming environments, and code evaluations.
                </p>
              </div>
              <input
                type="checkbox"
                checked={state.practicalRequired ?? false}
                onChange={() => {}} // Handled by parent div
                className="h-4 w-4 rounded border-gray-300 text-primary-900 focus:ring-primary-900"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
