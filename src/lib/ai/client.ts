import { GoogleGenAI, Type } from '@google/genai';
import { logger } from '../logger';
import { getServerEnv } from '../env';
import type {
  PromptDefinition,
  PromptExecutionResult,
  AiClientOptions,
} from './types';

export class AiServiceError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'API_KEY_MISSING'
      | 'RATE_LIMITED'
      | 'TIMEOUT'
      | 'VALIDATION_FAILED'
      | 'SERVICE_UNAVAILABLE'
      | 'UPSTREAM_ERROR',
    public readonly originalError?: unknown
  ) {
    super(message);
    this.name = 'AiServiceError';
  }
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
  private timeoutMs: number;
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

    let keyToUse = options?.apiKey || resolvedApiKey;
    if (keyToUse) {
      keyToUse = keyToUse.trim();
      if ((keyToUse.startsWith('"') && keyToUse.endsWith('"')) || (keyToUse.startsWith("'") && keyToUse.endsWith("'"))) {
        keyToUse = keyToUse.slice(1, -1).trim();
      }
    }

    this.apiKey = keyToUse;
    this.timeoutMs = options?.timeoutMs ?? 45000;
    this.maxRetries = options?.maxRetries ?? 2;
    this.customMockProvider = options?.mockProvider ?? null;
  }

  /**
   * Performs a lightweight connectivity test with the configured Gemini API key.
   */
  async testConnectivity(modelOverride?: string): Promise<{ success: boolean; model: string; error?: string }> {
    let rawApiKey = this.apiKey || process.env.GEMINI_API_KEY;
    if (rawApiKey) {
      rawApiKey = rawApiKey.trim();
      if ((rawApiKey.startsWith('"') && rawApiKey.endsWith('"')) || (rawApiKey.startsWith("'") && rawApiKey.endsWith("'"))) {
        rawApiKey = rawApiKey.slice(1, -1).trim();
      }
    }
    if (!rawApiKey) {
      return { success: false, model: 'N/A', error: 'GEMINI_API_KEY is not configured' };
    }
    const model = modelOverride || process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    try {
      const ai = new GoogleGenAI({ apiKey: rawApiKey });
      const response = await ai.models.generateContent({
        model,
        contents: 'Respond with exactly: GEMINI_CONNECTION_OK',
      });
      const text = response.text || '';
      return { success: text.includes('GEMINI_CONNECTION_OK'), model };
    } catch (err: any) {
      let msg = err.message || String(err);
      if (rawApiKey && rawApiKey.length > 5) {
        msg = msg.split(rawApiKey).join('[REDACTED_API_KEY]');
      }
      return { success: false, model, error: msg };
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
      return {
        data: outputParsed.data,
        rawText: JSON.stringify(mockResult),
        model: def.model,
        promptId: def.id,
        promptVersion: def.version,
        durationMs: Date.now() - startTime,
        attempts: 1,
      };
    }

    // 3. Ensure API Key exists for live calls
    if (!this.apiKey) {
      throw new AiServiceError(
        'Gemini API Key is not configured. Set GEMINI_API_KEY in environment secrets.',
        'API_KEY_MISSING'
      );
    }

    // 4. Construct Prompt String
    const promptText = def.buildPrompt(inputParsed.data);

    // 5. Initialize Official GoogleGenAI client
    const ai = new GoogleGenAI({ apiKey: this.apiKey });

    let attempts = 0;
    let lastError: unknown = null;

    const targetModel = process.env.GEMINI_MODEL || (def.model === 'gemini-2.5-pro' ? 'gemini-3.8-flash' : def.model);

    while (attempts <= this.maxRetries) {
      attempts++;
      try {
        logger.info('Dispatching request to Gemini API', {
          promptId: def.id,
          version: def.version,
          model: targetModel,
          attempt: attempts,
        });

        // Config with responseSchema if structured
        const config: Record<string, unknown> = {
          temperature: def.temperature,
          systemInstruction: def.systemInstruction,
          responseMimeType: 'application/json',
        };

        if (def.responseSchema) {
          config.responseSchema = def.responseSchema;
        }

        const responsePromise = ai.models.generateContent({
          model: targetModel,
          contents: promptText,
          config,
        });

        // Apply timeout
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(
            () =>
              reject(
                new AiServiceError(
                  `Gemini API request timed out after ${this.timeoutMs}ms`,
                  'TIMEOUT'
                )
              ),
            this.timeoutMs
          )
        );

        const response = await Promise.race([responsePromise, timeoutPromise]);
        const rawText = response.text || '';

        if (!rawText || rawText.trim().length === 0) {
          throw new AiServiceError(
            'Received empty response from Gemini API',
            'UPSTREAM_ERROR'
          );
        }

        // 6. Parse JSON Output
        let parsedJson: unknown;
        try {
          // Strip any extraneous markdown fences if present
          const cleanedText = rawText
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/, '')
            .replace(/\s*```$/, '')
            .trim();
          parsedJson = JSON.parse(cleanedText);
        } catch (jsonErr) {
          throw new AiServiceError(
            `Failed to parse response as JSON: ${rawText.substring(0, 200)}...`,
            'VALIDATION_FAILED',
            jsonErr
          );
        }

        // 7. Validate against strict outputSchema
        const outputValidation = def.outputSchema.safeParse(parsedJson);
        if (!outputValidation.success) {
          throw new AiServiceError(
            `Gemini response did not match schema: ${outputValidation.error.message}`,
            'VALIDATION_FAILED',
            outputValidation.error
          );
        }

        logger.info('Gemini API call succeeded and passed validation', {
          promptId: def.id,
          durationMs: Date.now() - startTime,
          attempts,
        });

        return {
          data: outputValidation.data,
          rawText,
          model: def.model,
          promptId: def.id,
          promptVersion: def.version,
          durationMs: Date.now() - startTime,
          attempts,
        };
      } catch (err: unknown) {
        lastError = err;
        const isRateLimit =
          err instanceof Error &&
          (err.message.includes('429') ||
            err.message.includes('ResourceExhausted'));
        const isTransient =
          err instanceof Error &&
          (err.message.includes('503') ||
            err.message.includes('Unavailable') ||
            err.message.includes('ECONNRESET'));

        if (attempts <= this.maxRetries && (isRateLimit || isTransient)) {
          const delayMs = Math.pow(2, attempts) * 1000;
          logger.warn('Retrying Gemini API call after transient error', {
            attempt: attempts,
            delayMs,
            error: err instanceof Error ? err.message : String(err),
          });
          await new Promise((res) => setTimeout(res, delayMs));
          continue;
        }

        break;
      }
    }

    if (lastError instanceof AiServiceError) {
      throw lastError;
    }

    throw new AiServiceError(
      `Gemini generation failed after ${attempts} attempt(s): ${lastError instanceof Error ? lastError.message : String(lastError)}`,
      'UPSTREAM_ERROR',
      lastError
    );
  }
}

export const aiClient = new AiServiceClient();
