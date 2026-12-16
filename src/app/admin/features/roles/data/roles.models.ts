// View models for the Roles UI. They are NOT an API contract: the backend contract is undecided
// (see context/features/14-roles.md → Dependencies). Only RolesService maps data into them.

/** The five roles seeded at deployment. These are the frontend's own keys, not backend names. */
export type SystemRoleKey = 'admin' | 'mainAdmin' | 'administrator' | 'teacher' | 'student';

export interface Role {
  id: string;
  /**
   * Set on system roles, null on custom ones. Only for labels and for locking the system roles:
   * never branch on it, or on a name, to decide access.
   */
  systemKey: SystemRoleKey | null;
  /** The stored name. Show `roleName()` instead, which translates system roles. */
  name: string;
  description: string;
  userCount: number;
  updatedAt: Date;
}

/** A role with its name in the interface language. */
export interface RoleRow {
  role: Role;
  name: string;
}

/** What the create and edit dialog sends. */
export type RoleChanges = Pick<Role, 'name' | 'description'>;

export const roleLimits = {
  name: 60,
  description: 300
} as const;

export type RoleTypeFilter = 'all' | 'system' | 'custom';

export const roleTypeFilters: readonly RoleTypeFilter[] = ['all', 'system', 'custom'];

export interface RolesState {
  search: string;
  type: RoleTypeFilter;
}

const systemRoleNames: Readonly<Record<SystemRoleKey, string>> = {
  admin: 'roles.admin',
  mainAdmin: 'roles.mainAdmin',
  administrator: 'roles.administrator',
  teacher: 'roles.teacher',
  student: 'roles.student'
};

/** System role names are translated; custom ones are data, shown as entered. */
export function roleName(role: Role, translate: (key: string) => string): string {
  return role.systemKey ? translate(systemRoleNames[role.systemKey]) : role.name;
}

export class RoleNotFoundError extends Error {
  constructor() {
    super('Role not found');
  }
}

/** Thrown by RolesService when another role already has the name. */
export class DuplicateNameError extends Error {
  constructor() {
    super('A role with this name already exists');
  }
}

/** Thrown by RolesService when changing or deleting a system role. */
export class SystemRoleError extends Error {
  constructor() {
    super('System roles can’t be changed or deleted');
  }
}

/** Thrown by RolesService when deleting a role that users have. */
export class RoleInUseError extends Error {
  constructor(readonly userCount: number) {
    super('Users have this role');
  }
}
