import { z } from 'zod';
import { cleanupStaleValues, validateModuleSelection } from '../subject-config/dependencies';

export const practicalAssessmentTypeEnum = z.enum(['PROGRAMMING', 'NON_PROGRAMMING', 'MIXED']);
export type PracticalAssessmentType = z.infer<typeof practicalAssessmentTypeEnum>;

export const technologyContextSchema = z
  .object({
    practicalAssessmentType: practicalAssessmentTypeEnum.default('PROGRAMMING'),
    programmingLanguage: z.string().max(50).optional().nullable(),
    languageVersion: z.string().max(20).optional().nullable(),
    frameworkLibrary: z.string().max(100).optional().nullable(),
    runtimeCompiler: z.string().max(100).optional().nullable(),
    devEnvironment: z.string().max(100).optional().nullable(),
    toolPlatform: z.string().max(100).optional().nullable(),
    toolVersion: z.string().max(50).optional().nullable(),
    environmentRequirements: z.string().max(500).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    const type = data.practicalAssessmentType || 'PROGRAMMING';

    if (type === 'PROGRAMMING') {
      if (!data.programmingLanguage || data.programmingLanguage.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['programmingLanguage'],
          message: 'Programming language is required for programming practical track.',
        });
      }
      if (!data.languageVersion || data.languageVersion.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['languageVersion'],
          message: 'Language version is required for programming practical track.',
        });
      }
    } else if (type === 'NON_PROGRAMMING') {
      if (!data.toolPlatform || data.toolPlatform.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toolPlatform'],
          message: 'Tool or platform name is required (e.g. Cisco Packet Tracer, StarUML, Logisim).',
        });
      }
      if (!data.toolVersion || data.toolVersion.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toolVersion'],
          message: 'Tool version is required for non-programming practical track.',
        });
      }
    } else if (type === 'MIXED') {
      const hasProg = Boolean(data.programmingLanguage?.trim() && data.languageVersion?.trim());
      const hasTool = Boolean(data.toolPlatform?.trim() && data.toolVersion?.trim());
      if (!hasProg && !hasTool) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toolPlatform'],
          message: 'Mixed practical track requires either programming language specification or tool platform specification.',
        });
      }
    }
  });

export type TechnologyContextInput = z.infer<typeof technologyContextSchema>;

/**
 * Draft Subject Schema
 * Allows partial saves so faculty never lose in-progress work.
 */
export const subjectDraftSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, 'Subject name is required').max(255),
  code: z
    .string()
    .min(2, 'Subject code must be at least 2 characters')
    .max(50)
    .regex(/^[A-Z0-9_-]+$/, 'Subject code must contain only uppercase letters, numbers, hyphens, or underscores'),
  theoryRequired: z.boolean().default(true),
  practicalRequired: z.boolean().default(false),
  theoryCurriculumReady: z.boolean().optional().nullable(),
  practicalCurriculumReady: z.boolean().optional().nullable(),
  theorySessionsCount: z.number().int().min(1).max(150).optional().nullable(),
  theoryHoursPerSession: z.number().min(0.5).max(8.0).optional().nullable(),
  practicalSessionsCount: z.number().int().min(1).max(100).optional().nullable(),
  practicalHoursPerSession: z.number().min(1.0).max(8.0).optional().nullable(),
  theoryTopicsAvailable: z.boolean().optional().nullable(),
  practicalTopicsAvailable: z.boolean().optional().nullable(),

  // Practical Assessment Track & Technology Model
  practicalAssessmentType: practicalAssessmentTypeEnum.optional().nullable(),
  programmingLanguage: z.string().max(50).optional().nullable(),
  languageVersion: z.string().max(20).optional().nullable(),
  frameworkLibrary: z.string().max(100).optional().nullable(),
  runtimeCompiler: z.string().max(100).optional().nullable(),
  devEnvironment: z.string().max(100).optional().nullable(),
  toolPlatform: z.string().max(100).optional().nullable(),
  toolVersion: z.string().max(50).optional().nullable(),
  environmentRequirements: z.string().max(500).optional().nullable(),
});

export type SubjectDraftInput = z.infer<typeof subjectDraftSchema>;

export const subjectFoundationSchema = subjectDraftSchema.extend({
  instituteId: z.string().uuid().optional(),
  facultyId: z.string().uuid().optional(),
});
export type SubjectFoundationInput = z.infer<typeof subjectFoundationSchema>;

/**
 * Finalized Subject Configuration Schema
 * Enforces strict consistency and all conditional requirements.
 */
export const subjectFinalizeSchema = subjectDraftSchema
  .superRefine((data, ctx) => {
    // 1. At least one module (theory or practical) must be enabled
    if (!validateModuleSelection(data.theoryRequired, data.practicalRequired)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['theoryRequired'],
        message: 'At least one module (Theory or Practical) must be required for the subject.',
      });
    }

    // 2. Theory validations when B = true
    if (data.theoryRequired) {
      if (typeof data.theoryCurriculumReady !== 'boolean') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['theoryCurriculumReady'],
          message: 'Please specify whether the theory curriculum is ready (Yes / No).',
        });
      } else if (data.theoryCurriculumReady === false) {
        // F and G are mandatory when D = false
        if (!data.theorySessionsCount || data.theorySessionsCount < 1 || data.theorySessionsCount > 150) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['theorySessionsCount'],
            message: 'Number of theory sessions must be between 1 and 150.',
          });
        }
        if (!data.theoryHoursPerSession || data.theoryHoursPerSession < 0.5 || data.theoryHoursPerSession > 8.0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['theoryHoursPerSession'],
            message: 'Hours per theory session must be between 0.5 and 8.0 hours.',
          });
        }
      } else if (data.theoryCurriculumReady === true) {
        // J is mandatory when D = true
        if (typeof data.theoryTopicsAvailable !== 'boolean') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['theoryTopicsAvailable'],
            message: 'Please specify whether session-wise theory topics are available.',
          });
        }
      }
    }

    // 3. Practical validations when C = true
    if (data.practicalRequired) {
      if (typeof data.practicalCurriculumReady !== 'boolean') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['practicalCurriculumReady'],
          message: 'Please specify whether the practical curriculum is ready (Yes / No).',
        });
      } else if (data.practicalCurriculumReady === false) {
        // H and I are mandatory when E = false
        if (!data.practicalSessionsCount || data.practicalSessionsCount < 1 || data.practicalSessionsCount > 100) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['practicalSessionsCount'],
            message: 'Number of practical sessions must be between 1 and 100.',
          });
        }
        if (!data.practicalHoursPerSession || data.practicalHoursPerSession < 1.0 || data.practicalHoursPerSession > 8.0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['practicalHoursPerSession'],
            message: 'Hours per practical session must be between 1.0 and 8.0 hours.',
          });
        }
      } else if (data.practicalCurriculumReady === true) {
        // K is mandatory when E = true
        if (typeof data.practicalTopicsAvailable !== 'boolean') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['practicalTopicsAvailable'],
            message: 'Please specify whether session-wise practical topics are available.',
          });
        }
      }

      // Technology validation when C = true: evaluates against selected track
      const track = data.practicalAssessmentType || 'PROGRAMMING';

      if (track === 'PROGRAMMING') {
        if (!data.programmingLanguage || data.programmingLanguage.trim().length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['programmingLanguage'],
            message: 'Programming language is required for programming practical track.',
          });
        }
        if (!data.languageVersion || data.languageVersion.trim().length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['languageVersion'],
            message: 'Language version is required for programming practical track.',
          });
        }
      } else if (track === 'NON_PROGRAMMING') {
        if (!data.toolPlatform || data.toolPlatform.trim().length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['toolPlatform'],
            message: 'Tool or platform name is required (e.g. Cisco Packet Tracer, StarUML, Logisim).',
          });
        }
        if (!data.toolVersion || data.toolVersion.trim().length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['toolVersion'],
            message: 'Tool version is required for non-programming practical track.',
          });
        }
      } else if (track === 'MIXED') {
        const hasProg = Boolean(data.programmingLanguage?.trim() && data.languageVersion?.trim());
        const hasTool = Boolean(data.toolPlatform?.trim() && data.toolVersion?.trim());
        if (!hasProg && !hasTool) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['toolPlatform'],
            message: 'Mixed practical track requires either programming language specification or tool platform specification.',
          });
        }
      }
    }
  })
  .transform((data) => cleanupStaleValues(data) as SubjectDraftInput);

export type SubjectFinalizeInput = z.infer<typeof subjectFinalizeSchema>;
