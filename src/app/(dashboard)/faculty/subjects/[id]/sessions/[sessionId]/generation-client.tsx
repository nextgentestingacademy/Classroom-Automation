'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2, RotateCcw } from 'lucide-react';
import { generateSessionContentAction } from '@/lib/actions/session-content';

interface SessionContentGenerationClientProps {
  sessionId: string;
  subjectId: string;
  hasContent: boolean;
  sessionType: string;
}

export function SessionContentGenerationClient({
  sessionId,
  subjectId,
  hasContent,
  sessionType,
}: SessionContentGenerationClientProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      await generateSessionContentAction(sessionId);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to generate session content.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      {error && (
        <span className="text-[11px] text-destructive max-w-xs text-right">
          {error}
        </span>
      )}
      <button
        type="button"
        disabled={isGenerating}
        onClick={handleGenerate}
        className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
          hasContent
            ? 'border border-border text-foreground hover:bg-muted'
            : 'bg-primary text-primary-foreground hover:bg-primary/90'
        }`}
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Generating with Gemini 2.5 Pro...
          </>
        ) : hasContent ? (
          <>
            <RotateCcw className="h-3.5 w-3.5" />
            Re-Synthesize Materials
          </>
        ) : (
          <>
            <Sparkles className="h-3.5 w-3.5" />
            Generate {sessionType === 'THEORY' ? 'Presenter Script' : 'Lab Demonstrations'}
          </>
        )}
      </button>
    </div>
  );
}
