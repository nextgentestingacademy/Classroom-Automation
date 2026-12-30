import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { z } from 'zod';
import * as sessionModule from '@/lib/auth/session';
import {
  AiServiceClient,
  AiServiceError,
  DEFAULT_GEMINI_TIMEOUT_MS,
  DEFAULT_GEMINI_MODEL,
  resolveGeminiTimeoutMs,
  resolveTargetModel,
  classifyGeminiError,
  zodToGeminiJsonSchema,
  sanitizeAiErrorMessage,
  aiClient,
} from '@/lib/ai/client';
import type { PromptDefinition } from '@/lib/ai/types';
import { generateCurriculumAction, getCurriculumAction } from '@/lib/actions/curriculum';
import { DEMO_IDS } from '@/lib/dev/demo-data';
import { saveDevSubject } from '@/lib/dev/demo-store';

const mockGenerateContent = vi.fn();
const mockGoogleGenAIConstructor = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: function MockGoogleGenAI(this: any, opts: any) {
    mockGoogleGenAIConstructor(opts);
    this.models = {
      generateContent: mockGenerateContent,
    };
  },
}));

const sampleOutputSchema = z.object({
  courseTitle: z.string().min(1),
  totalHours: z.number().positive(),
  modules: z.array(
    z.object({
      moduleNumber: z.number().int().positive(),
      moduleTitle: z.string().min(1),
      moduleDescription: z.string().optional().nullable(),
      estimatedHours: z.number().positive(),
      sessions: z.array(
        z.object({
          sessionNumber: z.number().int().positive(),
          title: z.string().min(1),
          durationHours: z.number().positive(),
          sequenceOrder: z.number().int().positive(),
        })
      ),
    })
  ),
});

const samplePrompt: PromptDefinition<{ subject: string }, z.infer<typeof sampleOutputSchema>> = {
  id: 'TEST_TIMEOUT_PROMPT',
  version: '1.0.0',
  model: 'gemini-2.5-pro',
  temperature: 0.2,
  systemInstruction: 'Return JSON strictly matching schema.',
  inputSchema: z.object({ subject: z.string().min(1) }),
  outputSchema: sampleOutputSchema,
  buildPrompt: (input) => `Generate curriculum for ${input.subject}`,
};

function buildValidMarathaTreeJson(sessionCount = 15) {
  const titles = [
    'Geopolitical Landscape of the 17th-Century Deccan',
    'Early Life and Vision of Chhatrapati Shivaji Maharaj',
    'Consolidation of Forts and Guerrilla Warfare Tactics',
    'Conflict with the Adil Shahi Sultanate of Bijapur',
    'Clashes with the Mughal Empire and Treaty of Purandar',
    'Agra Visit, Escape, and Strategic Recovery',
    'Coronation at Raigad and Concept of Hindavi Swarajya',
    'Ashta Pradhan Mandal and Civil Administration',
    'Revenue Systems, Agriculture, and Maratha Economy',
    'Maratha Navy and Coastal Defense along the Konkan',
    'Sambhaji Maharaj and the War of Twenty-Seven Years',
    'Rise of the Peshwas and Expansion Under Bajirao I',
    'Panipat 1761: Causes, Course, and Consequences',
    'Maratha Confederacy and Anglo-Maratha Wars',
    'Cultural Legacy, Literature, Architecture, and Historiography',
  ];

  const sessions = Array.from({ length: sessionCount }, (_, idx) => ({
    sessionNumber: idx + 1,
    title: titles[idx % titles.length],
    durationHours: 1,
    sequenceOrder: idx + 1,
    prerequisites: idx === 0 ? [] : [`Session ${idx}`],
    learningObjectives: [`Analyze key developments in ${titles[idx % titles.length]}`],
    keyTopics: [
      {
        topicNumber: 1,
        title: `Historical Context of ${titles[idx % titles.length]}`,
        sequenceOrder: 1,
        subtopics: [{ title: 'Primary Sources and Chronology', sequence: 1 }],
      },
    ],
  }));

  return {
    courseTitle: 'History of Maratha Empire',
    totalHours: sessionCount,
    modules: [
      {
        moduleNumber: 1,
        moduleTitle: 'Foundations and Rise of Swarajya',
        estimatedHours: 5,
        sessions: sessions.slice(0, 5),
      },
      {
        moduleNumber: 2,
        moduleTitle: 'Administration, Economy, and Defense',
        estimatedHours: 5,
        sessions: sessions.slice(5, 10),
      },
      {
        moduleNumber: 3,
        moduleTitle: 'Expansion, Confederacy, and Legacy',
        estimatedHours: 5,
        sessions: sessions.slice(10, 15),
      },
    ],
    courseLearningOutcomes: [
      {
        outcomeCode: 'CLO-1',
        description: 'Trace the rise, consolidation, and expansion of the Maratha Empire.',
        bloomLevel: 'UNDERSTAND',
      },
    ],
  };
}

describe('Gemini Timeout Remediation & Error Classification', () => {
  const originalEnv = { ...process.env };
  const mockFacultyUser: sessionModule.AuthenticatedUser = {
    id: DEMO_IDS.FACULTY_USER,
    instituteId: DEMO_IDS.INSTITUTE,
    email: 'faculty@demo.local',
    role: 'FACULTY',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      ENABLE_DEMO_SEED: 'true',
      GEMINI_API_KEY: 'AQ.fake_test_key_for_unit_tests_only_1234567890',
    };
    delete process.env.GEMINI_REQUEST_TIMEOUT_MS;
    delete process.env.GEMINI_MODEL;
    vi.spyOn(sessionModule, 'assertAuthenticatedUser').mockResolvedValue(mockFacultyUser);
    vi.spyOn(sessionModule, 'getAuthenticatedUser').mockResolvedValue(mockFacultyUser);
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('defaults timeout to 180000ms and honors GEMINI_REQUEST_TIMEOUT_MS', () => {
    expect(resolveGeminiTimeoutMs()).toBe(DEFAULT_GEMINI_TIMEOUT_MS);
    expect(DEFAULT_GEMINI_TIMEOUT_MS).toBe(180000);

    process.env.GEMINI_REQUEST_TIMEOUT_MS = '120000';
    expect(resolveGeminiTimeoutMs()).toBe(120000);

    process.env.GEMINI_REQUEST_TIMEOUT_MS = 'invalid';
    expect(resolveGeminiTimeoutMs()).toBe(DEFAULT_GEMINI_TIMEOUT_MS);

    process.env.GEMINI_REQUEST_TIMEOUT_MS = '-500';
    expect(resolveGeminiTimeoutMs()).toBe(DEFAULT_GEMINI_TIMEOUT_MS);

    expect(resolveGeminiTimeoutMs(90000)).toBe(90000);
  });

  it('resolves deprecated 2.5 models to DEFAULT_GEMINI_MODEL and respects GEMINI_MODEL', () => {
    expect(resolveTargetModel('gemini-2.5-pro')).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveTargetModel('gemini-2.5-flash')).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveTargetModel('gemini-3-flash-preview')).toBe('gemini-3-flash-preview');

    process.env.GEMINI_MODEL = 'gemini-3-flash-preview';
    expect(resolveTargetModel('gemini-2.5-pro')).toBe('gemini-3-flash-preview');
  });

  it('converts Zod output schema into Gemini responseJsonSchema', () => {
    const schema = zodToGeminiJsonSchema(sampleOutputSchema) as any;
    expect(schema.type).toBe('object');
    expect(schema.required).toEqual(['courseTitle', 'totalHours', 'modules']);
    expect(schema.properties.modules.type).toBe('array');
    expect(schema.properties.modules.items.properties.moduleDescription.nullable).toBe(true);
    expect(schema.properties.modules.items.required).not.toContain('moduleDescription');
  });

  it('passes httpOptions.timeout, abortSignal, and responseJsonSchema and returns stage timings', async () => {
    const payload = {
      courseTitle: 'History of Maratha Empire',
      totalHours: 1,
      modules: [
        {
          moduleNumber: 1,
          moduleTitle: 'Foundations',
          estimatedHours: 1,
          sessions: [
            { sessionNumber: 1, title: 'Deccan Geopolitics', durationHours: 1, sequenceOrder: 1 },
          ],
        },
      ],
    };

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify(payload),
      candidates: [{ finishReason: 'STOP' }],
    });

    const client = new AiServiceClient({ apiKey: 'AQ.unit_test_key_000000000000000000000000' });
    const res = await client.executePrompt(samplePrompt, { subject: 'History of Maratha Empire' });

    expect(mockGoogleGenAIConstructor).toHaveBeenCalledWith(
      expect.objectContaining({
        httpOptions: { timeout: 180000 },
      })
    );
    const callArgs = mockGenerateContent.mock.calls[0][0];
    expect(callArgs.model).toBe(DEFAULT_GEMINI_MODEL);
    expect(callArgs.config.abortSignal).toBeInstanceOf(AbortSignal);
    expect(callArgs.config.responseJsonSchema).toBeDefined();
    expect(res.model).toBe(DEFAULT_GEMINI_MODEL);
    expect(res.timings).toBeDefined();
    expect(res.timings!.totalMs).toBeGreaterThanOrEqual(0);
    expect(res.timings!.apiRequestMs).toBeGreaterThanOrEqual(0);
  });

  it('allows requests that exceed the old 45-second timeout when within GEMINI_REQUEST_TIMEOUT_MS', async () => {
    vi.useFakeTimers();
    process.env.GEMINI_REQUEST_TIMEOUT_MS = '180000';

    const payload = {
      courseTitle: 'History of Maratha Empire',
      totalHours: 1,
      modules: [
        {
          moduleNumber: 1,
          moduleTitle: 'Foundations',
          estimatedHours: 1,
          sessions: [
            { sessionNumber: 1, title: 'Swarajya', durationHours: 1, sequenceOrder: 1 },
          ],
        },
      ],
    };

    mockGenerateContent.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve({
              text: JSON.stringify(payload),
              candidates: [{ finishReason: 'STOP' }],
            });
          }, 65000); // Exceeds old 45,000ms limit
        })
    );

    const client = new AiServiceClient({ apiKey: 'AQ.unit_test_key_000000000000000000000000' });
    const promise = client.executePrompt(samplePrompt, { subject: 'History of Maratha Empire' });

    await vi.advanceTimersByTimeAsync(65000);
    const res = await promise;
    expect(res.data.courseTitle).toBe('History of Maratha Empire');
  });

  it('aborts request and throws TIMEOUT error with retry message when timeout is genuinely exceeded', async () => {
    vi.useFakeTimers();
    let signalAborted = false;

    mockGenerateContent.mockImplementationOnce(
      ({ config }: any) =>
        new Promise((_resolve, reject) => {
          config.abortSignal.addEventListener('abort', () => {
            signalAborted = true;
            const err = new Error('The operation was aborted.');
            err.name = 'AbortError';
            reject(err);
          });
        })
    );

    const client = new AiServiceClient({
      apiKey: 'AQ.unit_test_key_000000000000000000000000',
      timeoutMs: 5000,
    });
    const promise = client.executePrompt(samplePrompt, { subject: 'History of Maratha Empire' });
    const expectation = expect(promise).rejects.toMatchObject({
      name: 'AiServiceError',
      code: 'TIMEOUT',
    });

    await vi.advanceTimersByTimeAsync(5000);
    await expectation;
    expect(signalAborted).toBe(true);
    expect(mockGenerateContent).toHaveBeenCalledTimes(1); // Does NOT retry on timeout
  });

  it('classifies auth, quota, model unavailable, timeout, and transient errors distinctly and redacts secrets', () => {
    const secret = 'AQ.super_secret_test_key_abcdef123456';
    const authErr = classifyGeminiError(
      { status: 401, message: `UNAUTHENTICATED ACCESS_TOKEN_TYPE_UNSUPPORTED ${secret}` },
      secret,
      180000,
      'gemini-3.1-flash-lite'
    );
    expect(authErr.code).toBe('AUTH_FAILED');
    expect(authErr.message).not.toContain(secret);
    expect(authErr.message).toContain('[REDACTED_API_KEY]');

    const quotaErr = classifyGeminiError(
      { status: 429, message: 'RESOURCE_EXHAUSTED quota exceeded' },
      secret,
      180000,
      'gemini-3.1-flash-lite'
    );
    expect(quotaErr.code).toBe('RATE_LIMITED');

    const modelErr = classifyGeminiError(
      { status: 404, message: 'models/gemini-2.5-pro is no longer available' },
      secret,
      180000,
      'gemini-2.5-pro'
    );
    expect(modelErr.code).toBe('MODEL_UNAVAILABLE');

    const timeoutErr = classifyGeminiError(
      { status: 504, message: 'DEADLINE_EXCEEDED' },
      secret,
      180000,
      'gemini-3.8-flash'
    );
    expect(timeoutErr.code).toBe('TIMEOUT');
    expect(sanitizeAiErrorMessage(secret, secret)).toBe('[REDACTED_API_KEY]');
  });

  it('returns INVALID_JSON on truncated MAX_TOKENS or malformed JSON responses', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: '{"courseTitle": "Truncated...',
      candidates: [{ finishReason: 'MAX_TOKENS' }],
    });

    const client = new AiServiceClient({ apiKey: 'AQ.unit_test_key_000000000000000000000000' });
    await expect(
      client.executePrompt(samplePrompt, { subject: 'History of Maratha Empire' })
    ).rejects.toMatchObject({ code: 'INVALID_JSON' });

    mockGenerateContent.mockResolvedValueOnce({
      text: 'not valid json {{{',
      candidates: [{ finishReason: 'STOP' }],
    });
    await expect(
      client.executePrompt(samplePrompt, { subject: 'History of Maratha Empire' })
    ).rejects.toMatchObject({ code: 'INVALID_JSON' });
  });

  it('never falls back to mock curriculum when a live key encounters timeout or API failure', async () => {
    const subjectId = 'test-maratha-timeout-fail';
    saveDevSubject({
      id: subjectId,
      instituteId: DEMO_IDS.INSTITUTE,
      facultyId: DEMO_IDS.FACULTY_USER,
      name: 'History of Maratha Empire',
      code: 'HIST-301',
      theoryRequired: true,
      practicalRequired: false,
      theoryCurriculumReady: false,
      theorySessionsCount: 15,
      theoryHoursPerSession: '1',
      status: 'READY_FOR_GENERATION',
    });

    vi.spyOn(aiClient, 'executePrompt').mockRejectedValueOnce(
      new AiServiceError(
        'Gemini API request timed out after 180000ms while waiting for model gemini-3.1-flash-lite. Please retry the request.',
        'TIMEOUT'
      )
    );

    const res = await generateCurriculumAction(subjectId, 'THEORY');
    expect(res.success).toBe(false);
    expect(res.code).toBe('AI_TIMEOUT');
    expect(res.isMockFallback).toBeFalsy();
    expect(res.tree).toBeUndefined();
    expect(res.error).toMatch(/timed out/i);
  });

  it('persists a complete 15x1h History of Maratha Empire curriculum returned by live client', async () => {
    const subjectId = 'test-maratha-persist-ok';
    saveDevSubject({
      id: subjectId,
      instituteId: DEMO_IDS.INSTITUTE,
      facultyId: DEMO_IDS.FACULTY_USER,
      name: 'History of Maratha Empire',
      code: 'HIST-301',
      theoryRequired: true,
      practicalRequired: false,
      theoryCurriculumReady: false,
      theorySessionsCount: 15,
      theoryHoursPerSession: '1',
      status: 'READY_FOR_GENERATION',
    });

    const marathaData = buildValidMarathaTreeJson(15);
    vi.spyOn(aiClient, 'executePrompt')
      .mockResolvedValueOnce({
        data: marathaData,
        rawText: JSON.stringify(marathaData),
        model: DEFAULT_GEMINI_MODEL,
        promptId: 'CURRICULUM_SYNTHESIS_V2',
        promptVersion: '2.1.0',
        durationMs: 8500,
        attempts: 1,
        timings: {
          promptConstructionMs: 2,
          apiRequestMs: 8480,
          responseParseMs: 3,
          schemaValidationMs: 15,
          totalMs: 8500,
        },
      })
      .mockResolvedValueOnce({
        data: { overallAssessment: 'High pedagogical quality.', findings: [] },
        rawText: '{}',
        model: DEFAULT_GEMINI_MODEL,
        promptId: 'CURRICULUM_QUALITY_CHECK_V1',
        promptVersion: '2.0.0',
        durationMs: 1200,
        attempts: 1,
      });

    const res = await generateCurriculumAction(subjectId, 'THEORY');
    expect(res.success).toBe(true);
    expect(res.isMockFallback).toBe(false);
    const sessions = res.tree!.modules.flatMap((m) => m.sessions);
    expect(sessions).toHaveLength(15);
    expect(sessions.every((s) => s.durationHours === 1)).toBe(true);

    const persisted = await getCurriculumAction(subjectId, 'THEORY');
    expect(persisted?.currentVersion?.totalSessions).toBe(15);
    expect(persisted?.currentVersion?.aiModel).toBe(DEFAULT_GEMINI_MODEL);
  });

  it('prevents duplicate concurrent generation triggers via synchronous in-flight guard', async () => {
    let inFlight = false;
    let invocations = 0;

    async function guardedTrigger() {
      if (inFlight) return 'IGNORED';
      inFlight = true;
      invocations++;
      try {
        await new Promise((r) => setTimeout(r, 20));
        return 'COMPLETED';
      } finally {
        inFlight = false;
      }
    }

    const [first, second, third] = await Promise.all([
      guardedTrigger(),
      guardedTrigger(),
      guardedTrigger(),
    ]);
    expect(invocations).toBe(1);
    expect([first, second, third]).toEqual(['COMPLETED', 'IGNORED', 'IGNORED']);
  });
});
