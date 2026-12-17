/**
 * User Roles & Permission Hierarchy
 * Aligned with docs/02_user_roles_and_permissions.md
 */

export const USER_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  INSTITUTE_ADMIN: 'INSTITUTE_ADMIN',
  FACULTY: 'FACULTY',
  PARTICIPANT: 'PARTICIPANT',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

/**
 * Role hierarchy weightings for minimum role assertions.
 * Higher number = higher platform privilege.
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  [USER_ROLES.SUPER_ADMIN]: 40,
  [USER_ROLES.INSTITUTE_ADMIN]: 30,
  [USER_ROLES.FACULTY]: 20,
  [USER_ROLES.PARTICIPANT]: 10,
};

export function isValidRole(role: unknown): role is UserRole {
  return typeof role === 'string' && Object.values(USER_ROLES).includes(role as UserRole);
}

export function hasMinimumRole(userRole: UserRole, targetRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[targetRole];
}

export function isSuperAdmin(role: UserRole): boolean {
  return role === USER_ROLES.SUPER_ADMIN;
}

export function isInstituteAdmin(role: UserRole): boolean {
  return role === USER_ROLES.INSTITUTE_ADMIN || role === USER_ROLES.SUPER_ADMIN;
}

export function isFaculty(role: UserRole): boolean {
  return role === USER_ROLES.FACULTY || isInstituteAdmin(role);
}

export function isParticipant(role: UserRole): boolean {
  return role === USER_ROLES.PARTICIPANT;
}
