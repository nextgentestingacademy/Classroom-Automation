'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, ChevronRight, ChevronLeft, Save } from 'lucide-react';
import {
  type SubjectConfigState,
  cleanupStaleValues,
} from '@/lib/subject-config/dependencies';
import type { SubjectDocument } from '@/lib/db/schema/subject_documents';
import {
  createSubjectDraftAction,
  updateSubjectConfigAction,
  finalizeSubjectConfigAction,
} from '@/lib/actions/subjects';
import { StepBasicInfo } from './step-basic-info';
import { StepTheoryConfig } from './step-theory-config';
import { StepPracticalConfig } from './step-practical-config';
import { StepCurriculumUpload } from './step-curriculum-upload';
import { StepReviewSave } from './step-review-save';

interface SubjectWizardProps {
  initialSubject?: any;
  initialDocuments?: SubjectDocument[];
}

const STEPS = [
  { step: 1, title: 'Basic Info', desc: 'Course & Modules' },
  { step: 2, title: 'Theory Config', desc: 'Lectures & Syllabus' },
  { step: 3, title: 'Practical Config', desc: 'Lab & Tech Stack' },
  { step: 4, title: 'Curriculum Upload', desc: 'Documents Ingestion' },
  { step: 5, title: 'Review & Save', desc: 'Finalize Setup' },
];

export function SubjectWizard({ initialSubject, initialDocuments = [] }: SubjectWizardProps) {
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(1);
  const [subjectId, setSubjectId] = useState<string | undefined>(initialSubject?.id);
  const [documents, setDocuments] = useState<SubjectDocument[]>(initialDocuments);

  const [formState, setFormState] = useState<Partial<SubjectConfigState>>({
    name: initialSubject?.name || '',
    code: initialSubject?.code || '',
    theoryRequired: initialSubject?.theoryRequired ?? true,
    practicalRequired: initialSubject?.practicalRequired ?? false,
    theoryCurriculumReady: initialSubject?.theoryCurriculumReady ?? false,
    practicalCurriculumReady: initialSubject?.practicalCurriculumReady ?? false,
    theorySessionsCount: initialSubject?.theorySessionsCount ?? 15,
    theoryHoursPerSession: initialSubject?.theoryHoursPerSession
      ? parseFloat(initialSubject.theoryHoursPerSession)
      : 1.0,
    practicalSessionsCount: initialSubject?.practicalSessionsCount ?? 10,
    practicalHoursPerSession: initialSubject?.practicalHoursPerSession
      ? parseFloat(initialSubject.practicalHoursPerSession)
      : 2.0,
    theoryTopicsAvailable: initialSubject?.theoryTopicsAvailable ?? false,
    practicalTopicsAvailable: initialSubject?.practicalTopicsAvailable ?? false,
    practicalAssessmentType: initialSubject?.practicalAssessmentType || 'PROGRAMMING',
    programmingLanguage: initialSubject?.programmingLanguage || '',
    languageVersion: initialSubject?.languageVersion || '',
    frameworkLibrary: initialSubject?.frameworkLibrary || '',
    runtimeCompiler: initialSubject?.runtimeCompiler || '',
    devEnvironment: initialSubject?.devEnvironment || '',
    toolPlatform: initialSubject?.toolPlatform || '',
    toolVersion: initialSubject?.toolVersion || '',
    environmentRequirements: initialSubject?.environmentRequirements || '',
  });

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  function handleStateChange(updates: Partial<SubjectConfigState>) {
    setFormState((prev) => {
      const merged = { ...prev, ...updates };
      // Enforce single source of truth stale value cleanup
      return cleanupStaleValues(merged);
    });
    setErrorMessage(null);
  }

  function handleDocumentUploaded(newDoc: SubjectDocument) {
    setDocuments((prev) => [newDoc, ...prev.filter((d) => d.id !== newDoc.id)]);
    // Auto update curriculum ready flags in state
    if (newDoc.moduleType === 'THEORY') {
      handleStateChange({ theoryCurriculumReady: true });
    } else {
      handleStateChange({ practicalCurriculumReady: true });
    }
    setSuccessBanner(`Curriculum document "${newDoc.fileName}" ingested successfully!`);
    setTimeout(() => setSuccessBanner(null), 5000);
  }

  async function saveDraft(): Promise<string | null> {
    setIsSavingDraft(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const payload: any = {
        ...formState,
      };

      let result;
      if (subjectId) {
        result = await updateSubjectConfigAction(subjectId, payload);
      } else {
        result = await createSubjectDraftAction(payload);
      }

      if (!result.success || !result.data) {
        setErrorMessage(result.error || 'Failed to save subject draft.');
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return null;
      }

      const savedSubject = result.data.subject;
      setSubjectId(savedSubject.id);
      setSuccessBanner('Draft saved successfully.');
      setTimeout(() => setSuccessBanner(null), 4000);
      return savedSubject.id;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Draft save failed';
      setErrorMessage(msg);
      return null;
    } finally {
      setIsSavingDraft(false);
    }
  }

  async function finalizeSubject(): Promise<void> {
    setIsFinalizing(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      // First ensure draft is saved/updated to get ID
      let id = subjectId;
      if (!id) {
        id = (await saveDraft()) || undefined;
        if (!id) return;
      }

      const payload: any = {
        ...formState,
      };

      const result = await finalizeSubjectConfigAction(id, payload);

      if (!result.success) {
        setErrorMessage(result.error || 'Failed to finalize subject configuration.');
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      router.push('/faculty/subjects?success=configured');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Finalization failed';
      setErrorMessage(msg);
    } finally {
      setIsFinalizing(false);
    }
  }

  function handleNext() {
    // Basic step validation before moving forward
    if (currentStep === 1) {
      if (!formState.name || formState.name.trim().length === 0) {
        setFieldErrors({ name: ['Subject name is required.'] });
        return;
      }
      if (!formState.code || formState.code.trim().length < 2) {
        setFieldErrors({ code: ['Valid subject code is required (min 2 characters).'] });
        return;
      }
      if (!formState.theoryRequired && !formState.practicalRequired) {
        setErrorMessage('At least one instructional module (Theory or Practical) must be required.');
        return;
      }
      setFieldErrors({});
      setErrorMessage(null);
    }

    if (currentStep < 5) {
      setCurrentStep((prev) => prev + 1);
    }
  }

  function handleBack() {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      setErrorMessage(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Stepper Progress Bar */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const isCurrent = currentStep === s.step;
            const isComplete = currentStep > s.step;

            return (
              <button
                key={s.step}
                type="button"
                onClick={() => setCurrentStep(s.step)}
                className={`text-left p-2 rounded transition-all ${
                  isCurrent
                    ? 'bg-primary-50/50 border-b-2 border-primary-900'
                    : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      isComplete
                        ? 'bg-green-600 text-white'
                        : isCurrent
                        ? 'bg-primary-900 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {isComplete ? '✓' : s.step}
                  </span>
                  <span
                    className={`text-xs font-semibold truncate ${
                      isCurrent ? 'text-primary-900' : 'text-gray-700'
                    }`}
                  >
                    {s.title}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 truncate hidden sm:block">
                  {s.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="flex items-center gap-2 p-3 rounded-md bg-green-50 border border-green-200 text-green-800 text-xs">
          <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Global Error Banner */}
      {errorMessage && (
        <div className="flex items-center gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Step Components */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 min-h-[400px]">
        {currentStep === 1 && (
          <StepBasicInfo
            state={formState}
            onChange={handleStateChange}
            errors={fieldErrors}
          />
        )}

        {currentStep === 2 && (
          <StepTheoryConfig
            state={formState}
            onChange={handleStateChange}
            errors={fieldErrors}
          />
        )}

        {currentStep === 3 && (
          <StepPracticalConfig
            state={formState}
            onChange={handleStateChange}
            errors={fieldErrors}
          />
        )}

        {currentStep === 4 && (
          <StepCurriculumUpload
            subjectId={subjectId}
            state={formState}
            documents={documents}
            onDocumentUploaded={handleDocumentUploaded}
          />
        )}

        {currentStep === 5 && (
          <StepReviewSave
            state={formState}
            documents={documents}
            isSavingDraft={isSavingDraft}
            isFinalizing={isFinalizing}
            onSaveDraft={async () => {
              await saveDraft();
            }}
            onFinalize={finalizeSubject}
            generalError={errorMessage}
            fieldErrors={fieldErrors}
          />
        )}
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
        <div>
          {currentStep > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBack}
              className="flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>
          ) : (
            <div />
          )}
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            isLoading={isSavingDraft}
            onClick={() => saveDraft()}
            className="flex items-center gap-1.5 text-gray-600"
          >
            <Save className="w-4 h-4" />
            <span>Save In-Progress Draft</span>
          </Button>

          {currentStep < 5 && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleNext}
              className="flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
