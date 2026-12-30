import { z } from 'zod';

export interface PromptDefinition<TInput, TOutput> {
  id: string;
  version: string;
  model: 'gemini-2.5-pro' | 'gemini-2.5-flash' | string;
  temperature: number;
  systemInstruction: string;
  inputSchema: z.ZodType<TInput, any, any>;
  outputSchema: z.ZodType<TOutput, any, any>;
  responseSchema?: Record<string, unknown>;
  buildPrompt: (input: TInput) => string;
}

export interface PromptExecutionTimings {
  promptConstructionMs: number;
  apiRequestMs: number;
  responseParseMs: number;
  schemaValidationMs: number;
  totalMs: number;
}

export interface PromptExecutionResult<TOutput> {
  data: TOutput;
  rawText: string;
  model: string;
  promptId: string;
  promptVersion: string;
  durationMs: number;
  attempts: number;
  timings?: PromptExecutionTimings;
}

export interface AiClientOptions {
  apiKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
  mockProvider?: <TInput, TOutput>(
    def: PromptDefinition<TInput, TOutput>,
    input: TInput
  ) => Promise<TOutput>;
}
