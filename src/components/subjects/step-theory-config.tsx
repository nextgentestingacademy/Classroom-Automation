'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FileText, Clock, ListChecks } from 'lucide-react';
import type { SubjectConfigState } from '@/lib/subject-config/dependencies';

interface StepTheoryConfigProps {
  state: Partial<SubjectConfigState>;
  onChange: (updates: Partial<SubjectConfigState>) => void;
  errors?: Record<string, string[]>;
}

export function StepTheoryConfig({ state, onChange, errors }: StepTheoryConfigProps) {
  if (!state.theoryRequired) {
    return (
      <div className="p-8 text-center border border-dashed border-gray-300 rounded-lg bg-gray-50">
        <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
        <h3 className="text-base font-semibold text-gray-700">Theory Module Disabled</h3>
        <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
          The Theory module was set to &quot;No&quot; in Step 1. To configure theory sessions, return to Step 1 and enable it.
        </p>
      </div>
    );
  }

  const plannedTotalHours =
    ((state.theorySessionsCount ?? 15) * (state.theoryHoursPerSession ?? 1.0)).toFixed(1);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-gray-900">Theory Module Configuration</h2>
          <Badge variant="outline">Module B: Enabled</Badge>
        </div>
        <p className="text-sm text-gray-500 mt-1">
          Specify whether an official theory curriculum document is already prepared and configure the planned session capacity budget.
        </p>
      </div>

      {/* Field D: Theory Curriculum Ready? */}
      <div className="bg-white p-5 rounded-lg border border-gray-200 space-y-3">
        <label className="block text-sm font-semibold text-gray-900">
          Field D: Is the Theory Curriculum Document Ready? <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-gray-500">
          If you have an existing syllabus document (.pdf, .docx, .xlsx), select &quot;Yes&quot; to upload it. If you need the system to synthesize the curriculum from session parameters, select &quot;No&quot;.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            type="button"
            onClick={() => onChange({ theoryCurriculumReady: true })}
            className={`flex items-start gap-3 p-4 rounded-md border text-left transition-all ${
              state.theoryCurriculumReady === true
                ? 'border-primary-900 bg-primary-50/20 ring-1 ring-primary-900'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${
                state.theoryCurriculumReady === true ? 'border-primary-900 bg-primary-900' : 'border-gray-400'
              }`}
            >
              {state.theoryCurriculumReady === true && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
            </div>
            <div>
              <div className="text-sm font-medium text-gray-900">Yes, Curriculum Document is Ready</div>
              <div className="text-xs text-gray-500 mt-0.5">
                Upload existing course document in Step 4.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChange({ theoryCurriculumReady: false })}
            className={`flex items-start gap-3 p-4 rounded-md border text-left transition-all ${
              state.theoryCurriculumReady === false
                ? 'border-primary-900 bg-primary-50/20 ring-1 ring-primary-900'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${
                state.theoryCurriculumReady === false ? 'border-primary-900 bg-primary-900' : 'border-gray-400'
              }`}
            >
              {state.theoryCurriculumReady === false && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
            </div>
            <div>
              <div className="text-sm font-medium text-gray-900">No, Synthesize from Session Parameters</div>
              <div className="text-xs text-gray-500 mt-0.5">
                AI will generate pedagogical topics to fit your session capacity.
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Fields F and G: Planned Session Capacity (Always preserved for both cases) */}
      <div className="bg-gray-50 p-5 rounded-lg border border-gray-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Clock className="w-4 h-4 text-primary-900" />
            <span>
              {state.theoryCurriculumReady
                ? 'Theory Session Capacity Budget (Fields F & G)'
                : 'Planned Theory Session Breakdown (Fields F & G)'}
            </span>
          </div>
          <Badge variant="outline" className="text-xs">
            Total Planned: {plannedTotalHours} Hours
          </Badge>
        </div>
        <p className="text-xs text-gray-500">
          {state.theoryCurriculumReady
            ? 'Ingested syllabus documents will be aligned and bounded by this configured academic semester budget.'
            : 'AI curriculum generation will decompose the subject into exactly this number of sessions and hours.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Field F: Number of Planned Theory Sessions (1–150) <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              min={1}
              max={150}
              value={state.theorySessionsCount ?? 15}
              onChange={(e) =>
                onChange({
                  theorySessionsCount: e.target.value ? parseInt(e.target.value, 10) : undefined,
                })
              }
              error={errors?.theorySessionsCount?.[0]}
            />
            <p className="text-[11px] text-gray-400 mt-1">Default: 15 sessions.</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Field G: Hours per Theory Session (0.5–8.0) <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              step="0.5"
              min={0.5}
              max={8.0}
              value={state.theoryHoursPerSession ?? 1.0}
              onChange={(e) =>
                onChange({
                  theoryHoursPerSession: e.target.value ? parseFloat(e.target.value) : undefined,
                })
              }
              error={errors?.theoryHoursPerSession?.[0]}
            />
            <p className="text-[11px] text-gray-400 mt-1">Default: 1.0 hour per lecture.</p>
          </div>
        </div>
      </div>

      {/* Field J: Only shown when D = Yes */}
      {state.theoryCurriculumReady === true && (
        <div className="bg-gray-50 p-5 rounded-lg border border-gray-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <ListChecks className="w-4 h-4 text-primary-900" />
            <span>Field J: Are Specific Theory Topics Already Defined?</span>
          </div>
          <p className="text-xs text-gray-500">
            Indicate whether your syllabus document contains enumerated session-wise topics or broad subject outlines.
          </p>

          <div className="flex gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
              <input
                type="radio"
                name="theoryTopicsAvailable"
                checked={state.theoryTopicsAvailable === true}
                onChange={() => onChange({ theoryTopicsAvailable: true })}
                className="h-4 w-4 text-primary-900 focus:ring-primary-900"
              />
              <span>Yes, session topics are enumerated (Case C: Preserved &amp; validated)</span>
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
              <input
                type="radio"
                name="theoryTopicsAvailable"
                checked={state.theoryTopicsAvailable === false}
                onChange={() => onChange({ theoryTopicsAvailable: false })}
                className="h-4 w-4 text-primary-900 focus:ring-primary-900"
              />
              <span>No, broad outline only (Case B: AI will structure into sessions)</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
