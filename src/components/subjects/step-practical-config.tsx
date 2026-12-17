'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Code2, Clock, ListChecks, Laptop, Wrench, Layers } from 'lucide-react';
import type { SubjectConfigState, PracticalAssessmentType } from '@/lib/subject-config/dependencies';

interface StepPracticalConfigProps {
  state: Partial<SubjectConfigState>;
  onChange: (updates: Partial<SubjectConfigState>) => void;
  errors?: Record<string, string[]>;
}

const COMMON_LANGUAGES = [
  'Python',
  'JavaScript',
  'TypeScript',
  'Java',
  'C++',
  'C#',
  'Go',
  'Rust',
  'SQL',
  'PHP',
  'Kotlin',
  'Swift',
];

const COMMON_TOOLS = [
  'Cisco Packet Tracer',
  'Wireshark',
  'StarUML',
  'Logisim',
  'AutoCAD',
  'Blender',
  'Figma',
  'MATLAB / Simulink',
  'Proteus Design Suite',
  'Tableau',
  'PostgreSQL / pgAdmin',
  'Docker Desktop',
];

export function StepPracticalConfig({ state, onChange, errors }: StepPracticalConfigProps) {
  if (!state.practicalRequired) {
    return (
      <div className="p-8 text-center border border-dashed border-gray-300 rounded-lg bg-gray-50">
        <Code2 className="w-8 h-8 text-gray-400 mx-auto mb-2" />
        <h3 className="text-base font-semibold text-gray-700">Practical Module Disabled</h3>
        <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
          The Practical module was set to &quot;No&quot; in Step 1. To configure lab sessions and technology stack, return to Step 1 and enable it.
        </p>
      </div>
    );
  }

  const assessmentType: PracticalAssessmentType = state.practicalAssessmentType || 'PROGRAMMING';
  const plannedTotalHours =
    ((state.practicalSessionsCount ?? 10) * (state.practicalHoursPerSession ?? 2.0)).toFixed(1);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-gray-900">Practical Module Configuration</h2>
          <Badge variant="outline">Module C: Enabled</Badge>
        </div>
        <p className="text-sm text-gray-500 mt-1">
          Specify whether a laboratory curriculum document is ready, set session capacity, and configure the practical technology track.
        </p>
      </div>

      {/* Field E: Practical Curriculum Ready? */}
      <div className="bg-white p-5 rounded-lg border border-gray-200 space-y-3">
        <label className="block text-sm font-semibold text-gray-900">
          Field E: Is the Practical Curriculum Document Ready? <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-gray-500">
          If you have a pre-existing lab manual or practical syllabus document (.pdf, .docx, .xlsx), select &quot;Yes&quot; to upload it. If you need the system to synthesize lab exercises, select &quot;No&quot;.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            type="button"
            onClick={() => onChange({ practicalCurriculumReady: true })}
            className={`flex items-start gap-3 p-4 rounded-md border text-left transition-all ${
              state.practicalCurriculumReady === true
                ? 'border-primary-900 bg-primary-50/20 ring-1 ring-primary-900'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${
                state.practicalCurriculumReady === true ? 'border-primary-900 bg-primary-900' : 'border-gray-400'
              }`}
            >
              {state.practicalCurriculumReady === true && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
            </div>
            <div>
              <div className="text-sm font-medium text-gray-900">Yes, Lab Manual / Document Ready</div>
              <div className="text-xs text-gray-500 mt-0.5">
                Upload existing practical document in Step 4.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChange({ practicalCurriculumReady: false })}
            className={`flex items-start gap-3 p-4 rounded-md border text-left transition-all ${
              state.practicalCurriculumReady === false
                ? 'border-primary-900 bg-primary-50/20 ring-1 ring-primary-900'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center ${
                state.practicalCurriculumReady === false ? 'border-primary-900 bg-primary-900' : 'border-gray-400'
              }`}
            >
              {state.practicalCurriculumReady === false && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
            </div>
            <div>
              <div className="text-sm font-medium text-gray-900">No, Synthesize Lab Exercises</div>
              <div className="text-xs text-gray-500 mt-0.5">
                AI will generate progressive hands-on lab problems.
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Fields H and I: Practical Session Capacity (Always preserved for Phase 2) */}
      <div className="bg-gray-50 p-5 rounded-lg border border-gray-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Clock className="w-4 h-4 text-primary-900" />
            <span>
              {state.practicalCurriculumReady
                ? 'Practical Session Capacity Budget (Fields H & I)'
                : 'Planned Practical Session Breakdown (Fields H & I)'}
            </span>
          </div>
          <Badge variant="outline" className="text-xs">
            Total Planned: {plannedTotalHours} Hours
          </Badge>
        </div>
        <p className="text-xs text-gray-500">
          {state.practicalCurriculumReady
            ? 'Ingested lab manuals will be aligned and bounded by this configured academic practical semester budget.'
            : 'AI curriculum generation will structure hands-on labs to fit exactly this number of sessions and hours.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Field H: Planned Practical Sessions (1–100) <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              min={1}
              max={100}
              value={state.practicalSessionsCount ?? 10}
              onChange={(e) =>
                onChange({
                  practicalSessionsCount: e.target.value ? parseInt(e.target.value, 10) : undefined,
                })
              }
              error={errors?.practicalSessionsCount?.[0]}
            />
            <p className="text-[11px] text-gray-400 mt-1">Default: 10 sessions.</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Field I: Hours per Practical Session (1.0–8.0) <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              step="0.5"
              min={1.0}
              max={8.0}
              value={state.practicalHoursPerSession ?? 2.0}
              onChange={(e) =>
                onChange({
                  practicalHoursPerSession: e.target.value ? parseFloat(e.target.value) : undefined,
                })
              }
              error={errors?.practicalHoursPerSession?.[0]}
            />
            <p className="text-[11px] text-gray-400 mt-1">Default: 2.0 hours per lab.</p>
          </div>
        </div>
      </div>

      {/* Field K: Shown when E = Yes */}
      {state.practicalCurriculumReady === true && (
        <div className="bg-gray-50 p-5 rounded-lg border border-gray-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <ListChecks className="w-4 h-4 text-primary-900" />
            <span>Field K: Are Specific Practical Topics/Exercises Available?</span>
          </div>
          <p className="text-xs text-gray-500">
            Indicate whether your lab document contains enumerated session-wise exercises or broad lab objectives.
          </p>

          <div className="flex gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
              <input
                type="radio"
                name="practicalTopicsAvailable"
                checked={state.practicalTopicsAvailable === true}
                onChange={() => onChange({ practicalTopicsAvailable: true })}
                className="h-4 w-4 text-primary-900 focus:ring-primary-900"
              />
              <span>Yes, lab exercises are enumerated (Case C: Preserved &amp; validated)</span>
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
              <input
                type="radio"
                name="practicalTopicsAvailable"
                checked={state.practicalTopicsAvailable === false}
                onChange={() => onChange({ practicalTopicsAvailable: false })}
                className="h-4 w-4 text-primary-900 focus:ring-primary-900"
              />
              <span>No, broad themes only (Case B: AI will structure into sessions)</span>
            </label>
          </div>
        </div>
      )}

      {/* Practical Assessment Track Selector */}
      <div className="bg-white p-5 rounded-lg border border-gray-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Laptop className="w-4 h-4 text-primary-900" />
            <span>Practical Assessment Track &amp; Technology Model</span>
          </div>
          <Badge variant="default" className="text-[10px]">Required for Lab</Badge>
        </div>
        <p className="text-xs text-gray-500">
          Select whether this practical course focuses on software programming, systems/simulation tools (e.g. Cisco Packet Tracer, StarUML, Logisim), or a hybrid mixture.
        </p>

        {/* Track Selection Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onChange({ practicalAssessmentType: 'PROGRAMMING' })}
            className={`p-3.5 rounded-lg border text-left transition-all ${
              assessmentType === 'PROGRAMMING'
                ? 'border-primary-900 bg-primary-50/20 ring-1 ring-primary-900'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Code2 className="w-4 h-4 text-primary-900" />
              <span className="text-xs font-semibold text-gray-900">Programming Track</span>
            </div>
            <p className="text-[11px] text-gray-500">
              Languages (Python, Java, C++, TypeScript), compiler, and automated test runners.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChange({ practicalAssessmentType: 'NON_PROGRAMMING' })}
            className={`p-3.5 rounded-lg border text-left transition-all ${
              assessmentType === 'NON_PROGRAMMING'
                ? 'border-primary-900 bg-primary-50/20 ring-1 ring-primary-900'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Wrench className="w-4 h-4 text-primary-900" />
              <span className="text-xs font-semibold text-gray-900">Tool / Systems Track</span>
            </div>
            <p className="text-[11px] text-gray-500">
              Cisco Packet Tracer, StarUML, Logisim, AutoCAD, Blender, or design software.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChange({ practicalAssessmentType: 'MIXED' })}
            className={`p-3.5 rounded-lg border text-left transition-all ${
              assessmentType === 'MIXED'
                ? 'border-primary-900 bg-primary-50/20 ring-1 ring-primary-900'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Layers className="w-4 h-4 text-primary-900" />
              <span className="text-xs font-semibold text-gray-900">Mixed / Hybrid Track</span>
            </div>
            <p className="text-[11px] text-gray-500">
              Combines programming languages with specialized tools (e.g. SQL + DBMS, Python + Network tools).
            </p>
          </button>
        </div>

        {/* Dynamic Fields: PROGRAMMING Track */}
        {(assessmentType === 'PROGRAMMING' || assessmentType === 'MIXED') && (
          <div className="pt-3 border-t border-gray-100 space-y-4">
            <h4 className="text-xs font-semibold uppercase text-gray-700 tracking-wider">
              Programming Language Specification {assessmentType === 'PROGRAMMING' && <span className="text-red-500">*</span>}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Programming Language {assessmentType === 'PROGRAMMING' && <span className="text-red-500">*</span>}
                </label>
                <Input
                  list="common-languages"
                  placeholder="e.g. Python, TypeScript, Java, C++"
                  value={state.programmingLanguage || ''}
                  onChange={(e) => onChange({ programmingLanguage: e.target.value })}
                  error={errors?.programmingLanguage?.[0]}
                />
                <datalist id="common-languages">
                  {COMMON_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Language Version {assessmentType === 'PROGRAMMING' && <span className="text-red-500">*</span>}
                </label>
                <Input
                  placeholder="e.g. 3.11, 20.x, 21-LTS"
                  value={state.languageVersion || ''}
                  onChange={(e) => onChange({ languageVersion: e.target.value })}
                  error={errors?.languageVersion?.[0]}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Framework / Library <span className="text-gray-400">(Optional)</span>
                </label>
                <Input
                  placeholder="e.g. FastAPI, React, PyTorch"
                  value={state.frameworkLibrary || ''}
                  onChange={(e) => onChange({ frameworkLibrary: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Runtime / Compiler <span className="text-gray-400">(Optional)</span>
                </label>
                <Input
                  placeholder="e.g. CPython, Node.js, OpenJDK, GCC"
                  value={state.runtimeCompiler || ''}
                  onChange={(e) => onChange({ runtimeCompiler: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Fields: NON_PROGRAMMING Track */}
        {(assessmentType === 'NON_PROGRAMMING' || assessmentType === 'MIXED') && (
          <div className="pt-3 border-t border-gray-100 space-y-4">
            <h4 className="text-xs font-semibold uppercase text-gray-700 tracking-wider">
              Tool &amp; Platform Specification {assessmentType === 'NON_PROGRAMMING' && <span className="text-red-500">*</span>}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Tool / Platform Name {assessmentType === 'NON_PROGRAMMING' && <span className="text-red-500">*</span>}
                </label>
                <Input
                  list="common-tools"
                  placeholder="e.g. Cisco Packet Tracer, StarUML, Logisim"
                  value={state.toolPlatform || ''}
                  onChange={(e) => onChange({ toolPlatform: e.target.value })}
                  error={errors?.toolPlatform?.[0]}
                />
                <datalist id="common-tools">
                  {COMMON_TOOLS.map((tool) => (
                    <option key={tool} value={tool} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Tool Version {assessmentType === 'NON_PROGRAMMING' && <span className="text-red-500">*</span>}
                </label>
                <Input
                  placeholder="e.g. 8.2, 5.0, Latest"
                  value={state.toolVersion || ''}
                  onChange={(e) => onChange({ toolVersion: e.target.value })}
                  error={errors?.toolVersion?.[0]}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Environment / OS Requirements <span className="text-gray-400">(Optional)</span>
                </label>
                <Input
                  placeholder="e.g. Ubuntu Linux 22.04 LTS, Windows 11 with 8GB RAM"
                  value={state.environmentRequirements || ''}
                  onChange={(e) => onChange({ environmentRequirements: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {/* Development Environment for all tracks */}
        <div className="pt-3 border-t border-gray-100">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Recommended Development Environment / IDE <span className="text-gray-400">(Optional)</span>
          </label>
          <Input
            placeholder="e.g. VS Code with Extensions, IntelliJ IDEA, JupyterLab"
            value={state.devEnvironment || ''}
            onChange={(e) => onChange({ devEnvironment: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
