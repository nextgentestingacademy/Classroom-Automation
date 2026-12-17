'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertCircle, Save, CheckCheck } from 'lucide-react';
import type { SubjectConfigState } from '@/lib/subject-config/dependencies';
import type { SubjectDocument } from '@/lib/db/schema/subject_documents';

interface StepReviewSaveProps {
  state: Partial<SubjectConfigState>;
  documents: SubjectDocument[];
  isSavingDraft: boolean;
  isFinalizing: boolean;
  onSaveDraft: () => Promise<void>;
  onFinalize: () => Promise<void>;
  generalError?: string | null;
  fieldErrors?: Record<string, string[]>;
}

export function StepReviewSave({
  state,
  documents,
  isSavingDraft,
  isFinalizing,
  onSaveDraft,
  onFinalize,
  generalError,
  fieldErrors,
}: StepReviewSaveProps) {
  // Check conditions
  const hasName = Boolean(state.name && state.name.trim().length > 0);
  const hasCode = Boolean(state.code && state.code.trim().length >= 2);
  const hasModule = Boolean(state.theoryRequired || state.practicalRequired);

  const theoryValid =
    !state.theoryRequired ||
    (Boolean(state.theorySessionsCount) &&
      Boolean(state.theoryHoursPerSession) &&
      (state.theoryCurriculumReady === false || typeof state.theoryTopicsAvailable === 'boolean'));

  const track = state.practicalAssessmentType || 'PROGRAMMING';
  let trackTechValid = false;
  if (track === 'PROGRAMMING') {
    trackTechValid = Boolean(state.programmingLanguage?.trim() && state.languageVersion?.trim());
  } else if (track === 'NON_PROGRAMMING') {
    trackTechValid = Boolean(state.toolPlatform?.trim() && state.toolVersion?.trim());
  } else if (track === 'MIXED') {
    trackTechValid = Boolean(
      (state.programmingLanguage?.trim() && state.languageVersion?.trim()) ||
      (state.toolPlatform?.trim() && state.toolVersion?.trim())
    );
  }

  const practicalValid =
    !state.practicalRequired ||
    (Boolean(state.practicalSessionsCount) &&
      Boolean(state.practicalHoursPerSession) &&
      trackTechValid &&
      (state.practicalCurriculumReady === false || typeof state.practicalTopicsAvailable === 'boolean'));

  const isReadyToFinalize = hasName && hasCode && hasModule && theoryValid && practicalValid;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Review &amp; Finalize Subject Configuration</h2>
        <p className="text-sm text-gray-500">
          Verify all parameters before locking the configuration. You can save a draft at any time and return later.
        </p>
      </div>

      {generalError && (
        <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Unable to finalize configuration:</div>
            <div>{generalError}</div>
          </div>
        </div>
      )}

      {/* Summary Matrix Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Basic Info Card */}
        <div className="p-4 rounded-lg border border-gray-200 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">1. Basic Information</h3>
            <Badge variant="outline">{state.code || 'NO CODE'}</Badge>
          </div>
          <div className="text-xs space-y-1.5 text-gray-600">
            <div>
              <span className="text-gray-400">Course Name: </span>
              <strong className="text-gray-800">{state.name || 'Not provided'}</strong>
            </div>
            <div>
              <span className="text-gray-400">Required Modules: </span>
              <span className="font-medium text-gray-800">
                {[state.theoryRequired && 'Theory', state.practicalRequired && 'Practical']
                  .filter(Boolean)
                  .join(' + ') || 'None selected'}
              </span>
            </div>
          </div>
        </div>

        {/* Theory Card */}
        <div className="p-4 rounded-lg border border-gray-200 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">2. Theory Specification</h3>
            <Badge variant={state.theoryRequired ? 'default' : 'secondary'}>
              {state.theoryRequired ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>
          {state.theoryRequired ? (
            <div className="text-xs space-y-1.5 text-gray-600">
              <div>
                <span className="text-gray-400">Curriculum State: </span>
                <strong className="text-gray-800">
                  {state.theoryCurriculumReady ? 'Ready (Document Upload)' : 'Synthesize via AI'}
                </strong>
              </div>
              <div>
                <span className="text-gray-400">Planned Capacity (F &amp; G): </span>
                <strong className="text-gray-800">
                  {state.theorySessionsCount ?? 15} sessions &times; {state.theoryHoursPerSession ?? 1.0} hrs (Total:{' '}
                  {((state.theorySessionsCount ?? 15) * (state.theoryHoursPerSession ?? 1.0)).toFixed(1)} hrs)
                </strong>
              </div>
              {state.theoryCurriculumReady === true && (
                <div>
                  <span className="text-gray-400">Enumerated Topics (J): </span>
                  <span className="text-gray-800">{state.theoryTopicsAvailable ? 'Yes (Case C)' : 'No (Case B)'}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">Theory instruction not required for this course.</p>
          )}
        </div>

        {/* Practical Card */}
        <div className="p-4 rounded-lg border border-gray-200 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">3. Practical Specification</h3>
            <div className="flex items-center gap-1.5">
              <Badge variant={state.practicalRequired ? 'default' : 'secondary'}>
                {state.practicalRequired ? 'Enabled' : 'Disabled'}
              </Badge>
              {state.practicalRequired && (
                <Badge variant="outline" className="text-[10px]">
                  {track}
                </Badge>
              )}
            </div>
          </div>
          {state.practicalRequired ? (
            <div className="text-xs space-y-1.5 text-gray-600">
              <div>
                <span className="text-gray-400">Curriculum State: </span>
                <strong className="text-gray-800">
                  {state.practicalCurriculumReady ? 'Ready (Lab Manual)' : 'Synthesize via AI'}
                </strong>
              </div>
              <div>
                <span className="text-gray-400">Planned Capacity (H &amp; I): </span>
                <strong className="text-gray-800">
                  {state.practicalSessionsCount ?? 10} sessions &times; {state.practicalHoursPerSession ?? 2.0} hrs (Total:{' '}
                  {((state.practicalSessionsCount ?? 10) * (state.practicalHoursPerSession ?? 2.0)).toFixed(1)} hrs)
                </strong>
              </div>
              {state.practicalCurriculumReady === true && (
                <div>
                  <span className="text-gray-400">Enumerated Exercises (K): </span>
                  <span className="text-gray-800">{state.practicalTopicsAvailable ? 'Yes (Case C)' : 'No (Case B)'}</span>
                </div>
              )}
              <div className="pt-2 border-t border-gray-100">
                {track === 'PROGRAMMING' && (
                  <div>
                    <span className="text-gray-400">Programming Stack: </span>
                    <strong className="text-gray-800">
                      {state.programmingLanguage || 'None'} ({state.languageVersion || 'N/A'})
                    </strong>
                    {state.frameworkLibrary && (
                      <div className="text-gray-500">Framework: {state.frameworkLibrary}</div>
                    )}
                  </div>
                )}
                {track === 'NON_PROGRAMMING' && (
                  <div>
                    <span className="text-gray-400">Tool / Platform: </span>
                    <strong className="text-gray-800">
                      {state.toolPlatform || 'None'} ({state.toolVersion || 'N/A'})
                    </strong>
                    {state.environmentRequirements && (
                      <div className="text-gray-500">Env: {state.environmentRequirements}</div>
                    )}
                  </div>
                )}
                {track === 'MIXED' && (
                  <div>
                    <span className="text-gray-400">Hybrid Stack: </span>
                    <strong className="text-gray-800">
                      {state.programmingLanguage ? `${state.programmingLanguage} (${state.languageVersion})` : ''}{' '}
                      {state.toolPlatform ? `+ ${state.toolPlatform} (${state.toolVersion})` : ''}
                    </strong>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">Practical / Lab instruction not required for this course.</p>
          )}
        </div>

        {/* Ingestion & Documents Summary Card */}
        <div className="p-4 rounded-lg border border-gray-200 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">4. Attached Documents</h3>
            <Badge variant="outline">{documents.length} File(s)</Badge>
          </div>
          {documents.length > 0 ? (
            <div className="space-y-1.5">
              {documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between text-xs text-gray-700">
                  <span className="truncate max-w-[180px]">{d.fileName}</span>
                  <Badge variant="default" className="text-[10px] py-0">
                    {d.parseStatus}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">No curriculum documents uploaded.</p>
          )}
        </div>
      </div>

      {/* Readiness Checklist */}
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-2">
        <h4 className="text-xs font-semibold uppercase text-gray-600 tracking-wider">
          Configuration Readiness Checklist
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`w-4 h-4 ${hasName ? 'text-green-600' : 'text-gray-300'}`} />
            <span>Course Name defined</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`w-4 h-4 ${hasCode ? 'text-green-600' : 'text-gray-300'}`} />
            <span>Subject Code defined</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`w-4 h-4 ${hasModule ? 'text-green-600' : 'text-gray-300'}`} />
            <span>At least one module selected</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`w-4 h-4 ${theoryValid ? 'text-green-600' : 'text-gray-300'}`} />
            <span>Theory parameters &amp; session capacity complete</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`w-4 h-4 ${practicalValid ? 'text-green-600' : 'text-gray-300'}`} />
            <span>Practical capacity &amp; technology track complete</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <Button
          type="button"
          variant="outline"
          isLoading={isSavingDraft}
          onClick={onSaveDraft}
          className="flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>Save as Draft</span>
        </Button>

        <Button
          type="button"
          variant="default"
          isLoading={isFinalizing}
          disabled={!isReadyToFinalize}
          onClick={onFinalize}
          className="flex items-center gap-2 bg-green-700 hover:bg-green-800 focus-visible:ring-green-700"
        >
          <CheckCheck className="w-4 h-4" />
          <span>Finalize Subject Configuration</span>
        </Button>
      </div>
    </div>
  );
}
