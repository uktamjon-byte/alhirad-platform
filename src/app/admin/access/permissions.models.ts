// View models for permissions. They are NOT an API contract: the backend contract is undecided (see
// context/features/15-permissions.md → Dependencies). Only PermissionsService maps data into them.

import { LanguageCode } from '../../core/i18n/languages';
import { Role } from '../features/roles/data/roles.models';
import { PermissionModule, PermissionTarget, Translate, targetName } from './permission-targets';

/** A sidebar link added together with a permission. Built-in links live in admin-navigation.ts. */
export interface MenuEntry {
  route: string;
  /** English is required. An empty label falls back to it (D5). */
  labels: Readonly<Record<LanguageCode, string>>;
  /** The id of a sidebar section or group. */
  parent: string;
  /** Null inside a group, where links show a bullet. */
  icon: string | null;
}

export interface Permission {
  id: string;
  /** What it controls. The permission's key is the target's id, and neither ever changes. */
  target: PermissionTarget;
  /** Seeded at deployment: view only. */
  system: boolean;
  /** The stored name, empty on system permissions. Show `permissionName()` instead. */
  name: string;
  description: string;
  menuEntry: MenuEntry | null;
  updatedAt: Date;
}

/** A permission with the roles that have it. */
export interface PermissionDetails {
  permission: Permission;
  roles: readonly Role[];
}

/** A module's permissions, with page access first. */
export interface ModulePermissions {
  module: PermissionModule;
  permissions: readonly Permission[];
}

/** Every permission, and which of them one role has. */
export interface RolePermissions {
  role: Role;
  /** In sidebar order, without modules that have no permissions. */
  modules: readonly ModulePermissions[];
  /** Permission ids the role has. */
  granted: ReadonlySet<string>;
  /** Permission ids the role may never have (D10). */
  locked: ReadonlySet<string>;
  /** The signed-in user has this role. */
  own: boolean;
}

/** What the edit form sends. */
export type PermissionChanges = Pick<Permission, 'name' | 'description' | 'menuEntry'>;

/** What the create form sends. */
export interface NewPermission extends PermissionChanges {
  targetId: string;
  roleIds: readonly string[];
}

/** What the create form can offer. */
export interface PermissionOptions {
  /** Targets that have no permission yet. */
  targets: readonly PermissionTarget[];
  roles: readonly Role[];
}

export const permissionLimits = {
  name: 60,
  description: 300,
  menuLabel: 40
} as const;

/** System permissions are named after their target, in the interface language. Custom names are data. */
export function permissionName(permission: Permission, translate: Translate): string {
  return permission.system ? targetName(permission.target, translate) : permission.name;
}

export class PermissionNotFoundError extends Error {
  constructor() {
    super('Permission not found');
  }
}

/** Thrown when the target already has a permission. */
export class TargetTakenError extends Error {
  constructor() {
    super('This page or action already has a permission');
  }
}

/** Thrown when the page already has a sidebar link. */
export class MenuEntryTakenError extends Error {
  constructor() {
    super('This page is already in the sidebar');
  }
}

/** Thrown when changing or deleting a system permission. */
export class SystemPermissionError extends Error {
  constructor() {
    super('System permissions can’t be changed or deleted');
  }
}

/** Thrown when a change would leave nobody able to manage permissions. */
export class LastManagerError extends Error {
  constructor() {
    super('At least one role must be able to manage permissions');
  }
}

/** Thrown when deleting a permission that roles have. */
export class PermissionInUseError extends Error {
  constructor(readonly roleCount: number) {
    super('Roles have this permission');
  }
}
