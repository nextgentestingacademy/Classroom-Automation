import { z } from 'zod';

export const instituteSchema = z.object({
  name: z.string().min(2, 'Institute name must be at least 2 characters').max(255),
  code: z
    .string()
    .min(2, 'Code must be at least 2 characters')
    .max(50)
    .regex(/^[A-Z0-9_-]+$/, 'Code must contain only uppercase alphanumeric characters, underscores, or hyphens'),
  domain: z
    .string()
    .min(3)
    .max(255)
    .regex(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Invalid institutional domain name'),
  logoUrl: z.string().url().optional().or(z.literal('')),
  brandingConfig: z
    .object({
      primaryColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional(),
      accentColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional(),
      emailFooterText: z.string().max(500).optional(),
    })
    .default({}),
});

export type InstituteInput = z.infer<typeof instituteSchema>;
