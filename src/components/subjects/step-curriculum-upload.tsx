'use client';

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UploadCloud, FileCheck, AlertTriangle, RefreshCw, CheckCircle2, FileText, Table as TableIcon } from 'lucide-react';
import type { SubjectConfigState } from '@/lib/subject-config/dependencies';
import type { SubjectDocument } from '@/lib/db/schema/subject_documents';
import { uploadCurriculumDocumentAction } from '@/lib/actions/documents';

interface StepCurriculumUploadProps {
  subjectId?: string;
  state: Partial<SubjectConfigState>;
  documents: SubjectDocument[];
  onDocumentUploaded: (doc: SubjectDocument) => void;
}

export function StepCurriculumUpload({
  subjectId,
  state,
  documents,
  onDocumentUploaded,
}: StepCurriculumUploadProps) {
  const [activeTab, setActiveTab] = useState<'THEORY' | 'PRACTICAL'>(
    state.theoryCurriculumReady ? 'THEORY' : 'PRACTICAL'
  );
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const needsTheoryUpload = state.theoryRequired && state.theoryCurriculumReady === true;
  const needsPracticalUpload = state.practicalRequired && state.practicalCurriculumReady === true;

  if (!needsTheoryUpload && !needsPracticalUpload) {
    return (
      <div className="p-8 text-center border border-dashed border-gray-300 rounded-lg bg-gray-50">
        <FileCheck className="w-8 h-8 text-green-600 mx-auto mb-2" />
        <h3 className="text-base font-semibold text-gray-700">No Document Upload Required</h3>
        <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
          You have configured session breakdown parameters for all enabled modules. The system will synthesize the curriculum structure automatically.
        </p>
        <p className="text-xs text-gray-400 mt-2">
          You may proceed directly to Step 5 (Review &amp; Save).
        </p>
      </div>
    );
  }

  const activeDocuments = documents.filter((doc) => doc.moduleType === activeTab);

  async function handleFileSelected(file: File) {
    if (!subjectId) {
      setUploadError('Please save the course draft before uploading documents.');
      return;
    }

    // Client-side quick checks
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('File size exceeds the 15MB limit.');
      return;
    }

    const validExtensions = ['.pdf', '.docx', '.xlsx'];
    const hasValidExt = validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setUploadError('Unsupported file type. Please upload a .pdf, .docx, or .xlsx file.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('subjectId', subjectId);
    formData.append('moduleType', activeTab);

    try {
      const result = await uploadCurriculumDocumentAction(formData);
      if (!result.success || !result.data) {
        setUploadError(result.error || 'Failed to process curriculum document.');
      } else {
        onDocumentUploaded(result.data.document);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Curriculum Document Ingestion</h2>
        <p className="text-sm text-gray-500">
          Upload official syllabus documents (.pdf, .docx, .xlsx). The system performs magic-byte validation, text extraction, and tabular parsing.
        </p>
      </div>

      {/* Module Tabs */}
      <div className="flex border-b border-gray-200">
        {needsTheoryUpload && (
          <button
            type="button"
            onClick={() => setActiveTab('THEORY')}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'THEORY'
                ? 'border-primary-900 text-primary-900'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Theory Curriculum Document
          </button>
        )}

        {needsPracticalUpload && (
          <button
            type="button"
            onClick={() => setActiveTab('PRACTICAL')}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'PRACTICAL'
                ? 'border-primary-900 text-primary-900'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Practical / Lab Curriculum Document
          </button>
        )}
      </div>

      {!subjectId ? (
        <div className="p-4 rounded-md bg-blue-50 border border-blue-200 text-blue-900 text-xs">
          <strong>Note:</strong> To attach curriculum documents, please click &quot;Save Draft&quot; in Step 5 or proceed through the review step to assign a persistent course ID.
        </div>
      ) : (
        /* Upload Drag & Drop Zone */
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files?.[0]) {
              handleFileSelected(e.dataTransfer.files[0]);
            }
          }}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-all ${
            dragOver
              ? 'border-primary-900 bg-primary-50/20'
              : 'border-gray-300 hover:border-gray-400 bg-white'
          }`}
        >
          <UploadCloud className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <h4 className="text-sm font-semibold text-gray-800">
            Drag &amp; drop your {activeTab.toLowerCase()} document here
          </h4>
          <p className="text-xs text-gray-500 mt-1">
            Supports PDF, DOCX, and XLSX files up to 15 MB.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.xlsx"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                handleFileSelected(e.target.files[0]);
              }
            }}
          />

          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              Select File from Computer
            </Button>
          </div>
        </div>
      )}

      {uploadError && (
        <div className="flex items-center gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Uploaded Documents List for Active Tab */}
      {activeDocuments.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase text-gray-500 tracking-wider">
            Uploaded {activeTab.toLowerCase()} Documents ({activeDocuments.length})
          </h4>

          <div className="space-y-2">
            {activeDocuments.map((doc) => {
              const meta = (doc.parsedMetadata as Record<string, any>) || {};
              const headings = meta.headings || [];
              const tables = meta.tables || [];

              return (
                <div
                  key={doc.id}
                  className="p-4 rounded-lg border border-gray-200 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary-900" />
                      <span className="text-sm font-medium text-gray-900">{doc.fileName}</span>
                      <span className="text-xs text-gray-400">
                        ({(doc.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB)
                      </span>
                    </div>

                    <div>
                      {doc.parseStatus === 'PROCESSED' && (
                        <Badge variant="default" className="bg-green-700 hover:bg-green-800">
                          Processed
                        </Badge>
                      )}
                      {doc.parseStatus === 'PROCESSING' && (
                        <Badge variant="secondary">Processing...</Badge>
                      )}
                      {doc.parseStatus === 'VALIDATING' && (
                        <Badge variant="outline">Validating</Badge>
                      )}
                      {doc.parseStatus === 'FAILED' && (
                        <Badge variant="destructive">Failed</Badge>
                      )}
                    </div>
                  </div>

                  {doc.parseStatus === 'PROCESSED' && (
                    <div className="pt-2 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-gray-600">
                      <div>
                        <span className="text-gray-400">Word count: </span>
                        <strong className="text-gray-800">{meta.metadata?.wordCount ?? 0}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400">Headings detected: </span>
                        <strong className="text-gray-800">{headings.length}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400">Tables extracted: </span>
                        <strong className="text-gray-800">{tables.length}</strong>
                      </div>
                    </div>
                  )}

                  {doc.parseStatus === 'FAILED' && doc.errorMessage && (
                    <div className="p-2 rounded bg-red-50 text-red-700 text-xs mt-1">
                      {doc.errorMessage}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
