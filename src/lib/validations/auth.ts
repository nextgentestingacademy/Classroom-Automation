import { z } from 'zod';
import { USER_ROLES } from '../auth/roles';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').min(5).max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const userRegistrationSchema = z.object({
  email: z.string().email('Invalid email address').min(5).max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  role: z.enum([
    USER_ROLES.SUPER_ADMIN,
    USER_ROLES.INSTITUTE_ADMIN,
    USER_ROLES.FACULTY,
    USER_ROLES.PARTICIPANT,
  ]),
  instituteId: z.string().uuid('Invalid Institute ID'),
  githubUsername: z.string().max(100).optional(),
});

export type UserRegistrationInput = z.infer<typeof userRegistrationSchema>;
