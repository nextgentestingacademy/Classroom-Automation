import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { logger } from '../logger';
import { getServerEnv } from '../env';
import type {
  PromptDefinition,
  PromptExecutionResult,
  AiClientOptions,
} from './types';

export const DEFAULT_GEMINI_TIMEOUT_MS = 180000;
export const DEFAULT_GEMINI_MODEL = 'gemini-3.1-flash-lite';

export type AiServiceErrorCode =
  | 'API_KEY_MISSING'
  | 'AUTH_FAILED'
  | 'RATE_LIMITED'
  | 'MODEL_UNAVAILABLE'
  | 'TIMEOUT'
  | 'INVALID_JSON'
  | 'VALIDATION_FAILED'
  | 'SERVICE_UNAVAILABLE'
  | 'UPSTREAM_ERROR';

export class AiServiceError extends Error {
  constructor(
    message: string,
    public readonly code: AiServiceErrorCode,
    public readonly originalError?: unknown
  ) {
    super(message);
    this.name = 'AiServiceError';
  }
}

/**
 * Strips surrounding quotes and whitespace from an API key without modifying its content.
 */
function normalizeApiKey(raw?: string | null): string | null {
  if (!raw) return null;
  let key = raw.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  return key.length > 0 ? key : null;
}

/**
 * Removes any secret key material from error strings before logging or returning to callers.
 */
export function sanitizeAiErrorMessage(message: string, apiKey?: string | null): string {
  let out = String(message || 'Unknown Gemini API error');
  if (apiKey && apiKey.length > 5) {
    out = out.split(apiKey).join('[REDACTED_API_KEY]');
  }
  out = out.replace(/AQ\.[A-Za-z0-9._-]+/g, '[REDACTED_API_KEY]');
  out = out.replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED_API_KEY]');
  return out;
}

/**
 * Resolves the Gemini API request timeout from an explicit option or
 * `GEMINI_REQUEST_TIMEOUT_MS`, defaulting to 180000ms (3 minutes).
 */
export function resolveGeminiTimeoutMs(explicitTimeoutMs?: number): number {
  if (
    typeof explicitTimeoutMs === 'number' &&
    Number.isFinite(explicitTimeoutMs) &&
    explicitTimeoutMs > 0
  ) {
    return Math.round(explicitTimeoutMs);
  }
  const envVal = process.env.GEMINI_REQUEST_TIMEOUT_MS?.trim();
  if (envVal) {
    const parsed = Number(envVal);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed);
    }
    logger.warn('Invalid GEMINI_REQUEST_TIMEOUT_MS value; using default timeout', {
      defaultTimeoutMs: DEFAULT_GEMINI_TIMEOUT_MS,
    });
  }
  return DEFAULT_GEMINI_TIMEOUT_MS;
}

/**
 * Resolves the target Gemini model.
 * Honors `GEMINI_MODEL` when set, and maps deprecated 2.5 models (404 for newer keys)
 * to `DEFAULT_GEMINI_MODEL`.
 */
export function resolveTargetModel(declaredModel: string): string {
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (envModel) return envModel;
  if (declaredModel === 'gemini-2.5-pro' || declaredModel === 'gemini-2.5-flash') {
    return DEFAULT_GEMINI_MODEL;
  }
  return declaredModel;
}

/**
 * Converts a Zod v3 output schema into a JSON Schema subset accepted by Gemini's
 * `responseJsonSchema` option so structured output adheres strictly to declared field names.
 */
export function zodToGeminiJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> | undefined {
  const def = schema?._def;
  if (!def) return undefined;

  switch (def.typeName) {
    case 'ZodOptional':
      return zodToGeminiJsonSchema(def.innerType);
    case 'ZodDefault':
      return zodToGeminiJsonSchema(def.innerType);
    case 'ZodEffects':
      return zodToGeminiJsonSchema(def.schema);
    case 'ZodNullable': {
      const inner = zodToGeminiJsonSchema(def.innerType);
      return inner ? { ...inner, nullable: true } : undefined;
    }
    case 'ZodString':
      return { type: 'string' };
    case 'ZodNumber': {
      const isInt = Array.isArray(def.checks) && def.checks.some((c: any) => c.kind === 'int');
      return { type: isInt ? 'integer' : 'number' };
    }
    case 'ZodBoolean':
      return { type: 'boolean' };
    case 'ZodEnum':
      return { type: 'string', enum: def.values };
    case 'ZodNativeEnum': {
      const vals = Object.values(def.values).filter(
        (v) => typeof v === 'string' || typeof v === 'number'
      );
      return {
        type: vals.every((v) => typeof v === 'number') ? 'number' : 'string',
        enum: vals,
      };
    }
    case 'ZodArray': {
      const items = zodToGeminiJsonSchema(def.type);
      return items ? { type: 'array', items } : { type: 'array' };
    }
    case 'ZodObject': {
      const shape = typeof def.shape === 'function' ? def.shape() : def.shape;
      const properties: Record<string, unknown> = {};
      const required: string[] = [];
      for (const [key, fieldSchema] of Object.entries<z.ZodTypeAny>(shape)) {
        const converted = zodToGeminiJsonSchema(fieldSchema);
        if (converted) {
          properties[key] = converted;
          const isOptional =
            (typeof fieldSchema.isOptional === 'function' && fieldSchema.isOptional()) ||
            fieldSchema._def?.typeName === 'ZodOptional' ||
            fieldSchema._def?.typeName === 'ZodDefault';
          if (!isOptional) {
            required.push(key);
          }
        }
      }
      const result: Record<string, unknown> = {
        type: 'object',
        properties,
      };
      if (required.length > 0) {
        result.required = required;
      }
      return result;
    }
    default:
      return undefined;
  }
}

/**
 * Classifies upstream Gemini API failures into explicit, actionable AiServiceError codes
 * without ever exposing API keys or triggering silent mock fallbacks.
 */
export function classifyGeminiError(
  err: unknown,
  apiKey: string | null,
  timeoutMs: number,
  model: string,
  timedOutByClient = false
): AiServiceError {
  if (err instanceof AiServiceError) {
    return new AiServiceError(
      sanitizeAiErrorMessage(err.message, apiKey),
      err.code,
      err.originalError
    );
  }

  const rawMsg =
    err instanceof Error
      ? err.message
      : typeof (err as any)?.message === 'string'
      ? (err as any).message
      : String(err);
  const safeMsg = sanitizeAiErrorMessage(rawMsg, apiKey);
  const status = (err as any)?.status ?? (err as any)?.code;
  const name = err instanceof Error ? err.name : '';

  if (
    timedOutByClient ||
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    status === 504 ||
    /DEADLINE_EXCEEDED|timed out|operation was aborted|abort/i.test(safeMsg)
  ) {
    return new AiServiceError(
      `Gemini API request timed out after ${timeoutMs}ms while waiting for model ${model}. Please retry the request.`,
      'TIMEOUT',
      err
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    /UNAUTHENTICATED|API_KEY_INVALID|ACCESS_TOKEN_TYPE_UNSUPPORTED|API key not valid|PERMISSION_DENIED/i.test(
      safeMsg
    )
  ) {
    return new AiServiceError(
      `Gemini API authentication failed (check GEMINI_API_KEY configuration): ${safeMsg}`,
      'AUTH_FAILED',
      err
    );
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(safeMsg)) {
    return new AiServiceError(
      `Gemini API rate limit or quota exceeded for model ${model}. Please wait and retry. (${safeMsg})`,
      'RATE_LIMITED',
      err
    );
  }

  if (status === 404 || /NOT_FOUND|no longer available|not found for API version/i.test(safeMsg)) {
    return new AiServiceError(
      `Gemini model "${model}" is unavailable or deprecated. Configure GEMINI_MODEL to an active model. (${safeMsg})`,
      'MODEL_UNAVAILABLE',
      err
    );
  }

  if (status === 503 || /UNAVAILABLE|high demand|ECONNRESET/i.test(safeMsg)) {
    return new AiServiceError(
      `Gemini API service is temporarily unavailable for model ${model}. Please retry shortly. (${safeMsg})`,
      'SERVICE_UNAVAILABLE',
      err
    );
  }

  return new AiServiceError(`Gemini API request failed: ${safeMsg}`, 'UPSTREAM_ERROR', err);
}

// Global mock provider registry for automated testing without live API keys
export type TestAiMockProvider =
  | (<TInput, TOutput>(
      def: PromptDefinition<TInput, TOutput>,
      input: TInput
    ) => Promise<TOutput>)
  | ((def: any, input?: any) => Promise<any>)
  | (() => Promise<any>);

let testMockProvider: TestAiMockProvider | null = null;

export function setTestAiMockProvider(provider: TestAiMockProvider | null): void {
  testMockProvider = provider;
}

/**
 * Server-side AI Orchestration Client for Google Gemini API.
 * The browser NEVER receives the Gemini API key.
 */
export class AiServiceClient {
  private apiKey: string | null;
  private explicitTimeoutMs: number | undefined;
  private maxRetries: number;
  private customMockProvider: TestAiMockProvider | null;

  constructor(options?: AiClientOptions) {
    let resolvedApiKey: string | null = null;
    try {
      const env = getServerEnv();
      resolvedApiKey = env.GEMINI_API_KEY || null;
    } catch {
      resolvedApiKey = process.env.GEMINI_API_KEY || null;
    }

    this.apiKey = normalizeApiKey(options?.apiKey ?? resolvedApiKey);
    this.explicitTimeoutMs = options?.timeoutMs;
    this.maxRetries = options?.maxRetries ?? 2;
    this.customMockProvider = options?.mockProvider ?? null;
  }

  /**
   * Returns the effective timeout in milliseconds for Gemini requests.
   */
  getTimeoutMs(): number {
    return resolveGeminiTimeoutMs(this.explicitTimeoutMs);
  }

  /**
   * Performs a lightweight connectivity test with the configured Gemini API key.
   */
  async testConnectivity(
    modelOverride?: string
  ): Promise<{ success: boolean; model: string; durationMs?: number; error?: string }> {
    const rawApiKey = normalizeApiKey(this.apiKey || process.env.GEMINI_API_KEY);
    if (!rawApiKey) {
      return { success: false, model: 'N/A', error: 'GEMINI_API_KEY is not configured' };
    }
    const model = modelOverride || resolveTargetModel('gemini-2.5-pro');
    const timeoutMs = this.getTimeoutMs();
    const startTime = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const ai = new GoogleGenAI({
        apiKey: rawApiKey,
        httpOptions: { timeout: timeoutMs },
      });
      const response = await ai.models.generateContent({
        model,
        contents: 'Respond with exactly: GEMINI_CONNECTION_OK',
        config: { abortSignal: controller.signal },
      });
      const text = response.text || '';
      return {
        success: text.includes('GEMINI_CONNECTION_OK'),
        model,
        durationMs: Date.now() - startTime,
      };
    } catch (err: unknown) {
      const classified = classifyGeminiError(
        err,
        rawApiKey,
        timeoutMs,
        model,
        controller.signal.aborted
      );
      return {
        success: false,
        model,
        durationMs: Date.now() - startTime,
        error: classified.message,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Executes a versioned prompt definition against Google Gemini API with strict structured validation.
   */
  async executePrompt<TInput, TOutput>(
    def: PromptDefinition<TInput, TOutput>,
    input: TInput
  ): Promise<PromptExecutionResult<TOutput>> {
    const startTime = Date.now();

    // 1. Validate Input Payload against inputSchema
    const inputParsed = def.inputSchema.safeParse(input);
    if (!inputParsed.success) {
      throw new AiServiceError(
        `Input payload failed schema validation for prompt [${def.id} v${def.version}]: ${inputParsed.error.message}`,
        'VALIDATION_FAILED',
        inputParsed.error
      );
    }

    // 2. Check for Mock Provider (Testing / Offline mode)
    const activeMock = this.customMockProvider || testMockProvider;
    if (activeMock) {
      logger.info('Executing prompt using mock AI provider', {
        promptId: def.id,
        version: def.version,
      });
      const mockResult = await activeMock(def, inputParsed.data);
      const outputParsed = def.outputSchema.safeParse(mockResult);
      if (!outputParsed.success) {
        throw new AiServiceError(
          `Mock AI output failed validation schema: ${outputParsed.error.message}`,
          'VALIDATION_FAILED',
          outputParsed.error
        );
      }
      const totalMs = Date.now() - startTime;
      return {
        data: outputParsed.data,
        rawText: JSON.stringify(mockResult),
        model: def.model,
        promptId: def.id,
        promptVersion: def.version,
        durationMs: totalMs,
        attempts: 1,
        timings: {
          promptConstructionMs: 0,
          apiRequestMs: 0,
          responseParseMs: 0,
          schemaValidationMs: 0,
          totalMs,
        },
      };
    }

    // 3. Ensure API Key exists for live calls
    const effectiveApiKey = normalizeApiKey(this.apiKey || process.env.GEMINI_API_KEY);
    if (!effectiveApiKey) {
      throw new AiServiceError(
        'Gemini API Key is not configured. Set GEMINI_API_KEY in environment secrets.',
        'API_KEY_MISSING'
      );
    }

    // 4. Construct Prompt String
    const promptStart = Date.now();
    const promptText = def.buildPrompt(inputParsed.data);
    const derivedJsonSchema = !def.responseSchema
      ? zodToGeminiJsonSchema(def.outputSchema)
      : undefined;
    const promptConstructionMs = Date.now() - promptStart;

    const timeoutMs = this.getTimeoutMs();
    const targetModel = resolveTargetModel(def.model);

    // 5. Initialize Official GoogleGenAI client with native SDK timeout configuration
    const ai = new GoogleGenAI({
      apiKey: effectiveApiKey,
      httpOptions: { timeout: timeoutMs },
    });

    let attempts = 0;
    let lastError: AiServiceError | null = null;

    while (attempts <= this.maxRetries) {
      attempts++;
      const controller = new AbortController();
      let timedOutByClient = false;
      const timeoutHandle = setTimeout(() => {
        timedOutByClient = true;
        controller.abort();
      }, timeoutMs);

      const apiStart = Date.now();
      let apiRequestMs = 0;
      try {
        logger.info('Dispatching request to Gemini API', {
          promptId: def.id,
          version: def.version,
          declaredModel: def.model,
          model: targetModel,
          timeoutMs,
          promptChars: promptText.length,
          systemInstructionChars: def.systemInstruction.length,
          hasStructuredSchema: Boolean(def.responseSchema || derivedJsonSchema),
          attempt: attempts,
        });

        const config: Record<string, unknown> = {
          temperature: def.temperature,
          systemInstruction: def.systemInstruction,
          responseMimeType: 'application/json',
          abortSignal: controller.signal,
        };

        if (def.responseSchema) {
          config.responseSchema = def.responseSchema;
        } else if (derivedJsonSchema) {
          config.responseJsonSchema = derivedJsonSchema;
        }

        const response = await ai.models.generateContent({
          model: targetModel,
          contents: promptText,
          config,
        });

        apiRequestMs = Date.now() - apiStart;

        const finishReason = response.candidates?.[0]?.finishReason;
        const rawText = response.text || '';

        if (finishReason === 'MAX_TOKENS') {
          throw new AiServiceError(
            `Gemini response was truncated (finishReason=MAX_TOKENS) after ${apiRequestMs}ms. Please retry or reduce curriculum size.`,
            'INVALID_JSON'
          );
        }

        if (!rawText || rawText.trim().length === 0) {
          throw new AiServiceError(
            `Received empty response from Gemini API (finishReason=${finishReason ?? 'UNKNOWN'})`,
            'INVALID_JSON'
          );
        }

        // 6. Parse JSON Output
        const parseStart = Date.now();
        let parsedJson: unknown;
        try {
          const cleanedText = rawText
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/, '')
            .replace(/\s*```$/, '')
            .trim();
          parsedJson = JSON.parse(cleanedText);
        } catch (jsonErr) {
          throw new AiServiceError(
            `Failed to parse Gemini response as valid JSON (length=${rawText.length}, finishReason=${finishReason ?? 'UNKNOWN'}): ${rawText.substring(0, 200)}...`,
            'INVALID_JSON',
            jsonErr
          );
        }
        const responseParseMs = Date.now() - parseStart;

        // 7. Validate against strict outputSchema
        const validationStart = Date.now();
        const outputValidation = def.outputSchema.safeParse(parsedJson);
        const schemaValidationMs = Date.now() - validationStart;
        if (!outputValidation.success) {
          throw new AiServiceError(
            `Gemini response did not match schema: ${outputValidation.error.message}`,
            'VALIDATION_FAILED',
            outputValidation.error
          );
        }

        const totalMs = Date.now() - startTime;
        logger.info('Gemini API call succeeded and passed validation', {
          promptId: def.id,
          model: targetModel,
          timeoutMs,
          finishReason: finishReason ?? 'STOP',
          responseLength: rawText.length,
          promptConstructionMs,
          apiRequestMs,
          responseParseMs,
          schemaValidationMs,
          totalMs,
          attempts,
        });

        return {
          data: outputValidation.data,
          rawText,
          model: targetModel,
          promptId: def.id,
          promptVersion: def.version,
          durationMs: totalMs,
          attempts,
          timings: {
            promptConstructionMs,
            apiRequestMs,
            responseParseMs,
            schemaValidationMs,
            totalMs,
          },
        };
      } catch (err: unknown) {
        if (!apiRequestMs) {
          apiRequestMs = Date.now() - apiStart;
        }
        const classified = classifyGeminiError(
          err,
          effectiveApiKey,
          timeoutMs,
          targetModel,
          timedOutByClient
        );
        lastError = classified;

        const retryable =
          classified.code === 'RATE_LIMITED' || classified.code === 'SERVICE_UNAVAILABLE';

        if (attempts <= this.maxRetries && retryable) {
          const delayMs = Math.pow(2, attempts) * 1000;
          logger.warn('Retrying Gemini API call after transient error', {
            promptId: def.id,
            model: targetModel,
            attempt: attempts,
            code: classified.code,
            apiRequestMs,
            delayMs,
            error: classified.message,
          });
          await new Promise((res) => setTimeout(res, delayMs));
          continue;
        }

        logger.error('Gemini API call failed', {
          promptId: def.id,
          model: targetModel,
          timeoutMs,
          attempt: attempts,
          code: classified.code,
          apiRequestMs,
          error: classified.message,
        });
        break;
      } finally {
        clearTimeout(timeoutHandle);
      }
    }

    throw (
      lastError ||
      new AiServiceError(
        `Gemini generation failed after ${attempts} attempt(s).`,
        'UPSTREAM_ERROR'
      )
    );
  }
}

export const aiClient = new AiServiceClient();
