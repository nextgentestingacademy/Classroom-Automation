import { UserRole, isValidRole } from './roles';
import { logger } from '../logger';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  instituteId: string;
  firstName?: string;
  lastName?: string;
}

export class AuthorizationError extends Error {
  constructor(message: string, public readonly statusCode: number = 403) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export class AuthenticationError extends Error {
  constructor(message: string = 'Authentication required', public readonly statusCode: number = 401) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

/**
 * Parses user session metadata or JWT claims into a structured AuthenticatedUser.
 */
export function resolveUserFromClaims(claims: {
  sub?: string;
  id?: string;
  email?: string;
  role?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
}): AuthenticatedUser | null {
  const id = claims.sub || claims.id;
  const email = claims.email;
  if (!id || !email) return null;

  // Resolve role from app_metadata or user_metadata or direct claim
  const rawRole =
    claims.app_metadata?.role ||
    claims.user_metadata?.role ||
    claims.role ||
    'PARTICIPANT';

  const role: UserRole = isValidRole(rawRole) ? rawRole : 'PARTICIPANT';

  // Resolve instituteId from metadata
  const instituteId =
    (claims.app_metadata?.institute_id as string) ||
    (claims.user_metadata?.institute_id as string) ||
    '00000000-0000-0000-0000-000000000000';

  const firstName =
    (claims.user_metadata?.first_name as string) ||
    (claims.user_metadata?.firstName as string);

  const lastName =
    (claims.user_metadata?.last_name as string) ||
    (claims.user_metadata?.lastName as string);

  return {
    id,
    email,
    role,
    instituteId,
    firstName,
    lastName,
  };
}

/**
 * Server-side guard: Asserts that an authenticated user has one of the required roles.
 * Throws AuthorizationError if forbidden.
 */
export function assertRole(user: AuthenticatedUser, allowedRoles: UserRole[]): void {
  if (user.role === 'SUPER_ADMIN') {
    return; // Super Admin bypasses role-specific gates
  }

  if (!allowedRoles.includes(user.role)) {
    logger.warn('Unauthorized role access attempt', {
      userId: user.id,
      userRole: user.role,
      allowedRoles,
    });
    throw new AuthorizationError(
      `Access denied. Required role(s): [${allowedRoles.join(', ')}]. Current role: ${user.role}`
    );
  }
}

/**
 * Server-side guard: Asserts that the user belongs to the target institute.
 * Super Admin bypasses this check.
 */
export function assertTenant(user: AuthenticatedUser, targetInstituteId: string): void {
  if (user.role === 'SUPER_ADMIN') {
    return;
  }

  if (user.instituteId !== targetInstituteId) {
    logger.warn('Cross-tenant unauthorized access attempt', {
      userId: user.id,
      userInstitute: user.instituteId,
      targetInstitute: targetInstituteId,
    });
    throw new AuthorizationError('Access denied: You do not belong to this institution.');
  }
}

/**
 * Resolves the authenticated user from the current Supabase session.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  if (process.env.NODE_ENV !== 'production' && process.env.AUTH_BYPASS_DEV === 'true') {
    return {
      id: process.env.AUTH_DEV_USER_ID || '00000000-0000-4000-a000-000000000020',
      email: 'faculty1@demo.institution.edu',
      role: (process.env.AUTH_DEV_ROLE as any) || 'FACULTY',
      instituteId: process.env.AUTH_DEV_INSTITUTE_ID || '00000000-0000-4000-a000-000000000001',
    };
  }

  try {
    const { createClient } = await import('../supabase/server');
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    return resolveUserFromClaims({
      id: user.id,
      email: user.email,
      app_metadata: user.app_metadata,
      user_metadata: user.user_metadata,
    });
  } catch {
    return null;
  }
}

/**
 * Asserts that the caller is authenticated, throwing AuthenticationError if not.
 */
export async function assertAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new AuthenticationError('Authentication required. Please log in.');
  }
  return user;
}

