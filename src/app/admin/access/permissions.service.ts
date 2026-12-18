import { Injectable, computed, inject, signal } from '@angular/core';

import { navPages } from '../admin-navigation';
import { Role, RoleNotFoundError } from '../features/roles/data/roles.models';
import { RolesService } from '../features/roles/data/roles.service';
import {
  PermissionTarget,
  findTarget,
  permissionModules,
  permissionTargets
} from './permission-targets';
import {
  createMockAssignments,
  createMockPermissions,
  isFailingSearch,
  mockUserRoleId
} from './permissions.mock';
import {
  LastManagerError,
  MenuEntry,
  MenuEntryTakenError,
  NewPermission,
  Permission,
  PermissionChanges,
  PermissionDetails,
  PermissionInUseError,
  PermissionNotFoundError,
  PermissionOptions,
  RolePermissions,
  SystemPermissionError,
  TargetTakenError
} from './permissions.models';

/** A role needs both to change permissions. */
const managerTargets = ['permissions:view', 'permissions:assign'];

// The only access to permissions, which roles have them, and the sidebar links added with them.
// Provided on the admin route, because the sidebar uses it too.
//
// MOCK: an in-memory store. Its delay comes from RolesService.list(). Moving to HTTP changes only
// this file. It is NOT an API contract; see 15-permissions.md. The backend must enforce every rule
// here itself.
@Injectable()
export class PermissionsService {
  private readonly rolesService = inject(RolesService);

  private readonly permissions = signal<readonly Permission[]>(createMockPermissions());
  /** Permission ids by role id. */
  private readonly assignments = signal<ReadonlyMap<string, ReadonlySet<string>>>(
    createMockAssignments(this.permissions())
  );
  private nextId = this.permissions().length + 1;

  /** The sidebar links added with permissions. */
  readonly menuEntries = computed((): readonly MenuEntry[] =>
    this.permissions().flatMap(({ menuEntry }) => menuEntry ?? [])
  );

  /**
   * The ids of the targets that have a permission the signed-in user's role lacks. Only `Access`
   * reads this; the rest of the app asks `Access.can()`. With Authentication, the user's
   * permissions come from the session instead of the mock user's role.
   */
  readonly deniedTargets = computed((): ReadonlySet<string> => {
    const granted = this.assignments().get(mockUserRoleId);
    return new Set(
      this.permissions()
        .filter(({ id }) => !granted?.has(id))
        .map(({ target }) => target.id)
    );
  });

  /**
   * Every permission, in catalogue order. The page searches and filters them, because system names
   * are translated in the browser. `search` only lets the mock fail on "error", for review.
   */
  async list(search: string): Promise<readonly PermissionDetails[]> {
    const roles = await this.rolesService.list('');
    if (isFailingSearch(search)) {
      throw new Error('Mock list failure');
    }
    const order = new Map(permissionTargets.map(({ id }, index) => [id, index]));
    return [...this.permissions()]
      .sort((a, b) => order.get(a.target.id)! - order.get(b.target.id)!)
      .map((permission) => this.details(permission, roles));
  }

  async get(id: string): Promise<PermissionDetails> {
    const roles = await this.rolesService.list('');
    return this.details(this.find(id), roles);
  }

  async options(): Promise<PermissionOptions> {
    const roles = await this.rolesService.list('');
    const taken = new Set(this.permissions().map(({ target }) => target.id));
    return { targets: permissionTargets.filter(({ id }) => !taken.has(id)), roles };
  }

  /**
   * Whether a role may ever have the target (D10): teachers never see Teacher Ratings
   * (product-overview.md §B.12), and students don't use the admin panel. Pages ask this instead of
   * checking the role themselves.
   */
  canGive(role: Role, target: PermissionTarget): boolean {
    return (
      role.systemKey !== 'student' &&
      !(role.systemKey === 'teacher' && target.module.id === 'teacherRatings')
    );
  }

  /** Whether the role can have any permission, so its permission editor is worth opening. */
  canAssign(role: Role): boolean {
    return this.permissions().some(({ target }) => this.canGive(role, target));
  }

  async forRole(roleId: string): Promise<RolePermissions> {
    const role = await this.rolesService.get(roleId);
    const permissions = this.permissions();
    return {
      role,
      modules: permissionModules
        .map((module) => ({
          module,
          permissions: module.actions.flatMap(
            (action) => this.forTarget(`${module.id}:${action}`) ?? []
          )
        }))
        .filter((group) => group.permissions.length > 0),
      granted: this.assignments().get(roleId) ?? new Set(),
      locked: new Set(
        permissions.filter(({ target }) => !this.canGive(role, target)).map(({ id }) => id)
      ),
      own: roleId === mockUserRoleId
    };
  }

  /** Replaces the role's whole set. Permissions deleted in the meantime are dropped. */
  async setForRole(roleId: string, permissionIds: readonly string[]): Promise<void> {
    const roles = await this.rolesService.list('');
    const role = roles.find(({ id }) => id === roleId);
    if (!role) {
      throw new RoleNotFoundError();
    }
    const chosen = this.permissions().filter(({ id }) => permissionIds.includes(id));
    const next = new Set(chosen.map(({ id }) => id));
    for (const { target } of chosen) {
      if (!this.canGive(role, target)) {
        throw new Error('This role can’t have this permission');
      }
      // An action needs its page (D8).
      const page = this.forTarget(`${target.module.id}:view`);
      if (page && !next.has(page.id)) {
        throw new Error('An action needs access to its page');
      }
    }
    // A role that no user has can't manage anything, so it doesn't count.
    const managerIds = managerTargets.flatMap((targetId) => this.forTarget(targetId)?.id ?? []);
    const managed = roles.some(({ id, userCount }) => {
      const granted = id === roleId ? next : this.assignments().get(id);
      return userCount > 0 && managerIds.every((managerId) => granted?.has(managerId));
    });
    if (!managed) {
      throw new LastManagerError();
    }
    this.assignments.update((assignments) => new Map(assignments).set(roleId, next));
  }

  async create({ targetId, roleIds, ...changes }: NewPermission): Promise<Permission> {
    const roles = await this.rolesService.list('');
    const target = findTarget(targetId);
    if (!target || this.forTarget(targetId)) {
      throw new TargetTakenError();
    }
    const chosen = roles.filter(({ id }) => roleIds.includes(id));
    if (chosen.some((role) => !this.canGive(role, target))) {
      throw new Error('This role can’t have this permission');
    }
    const permission: Permission = {
      id: `permission-${this.nextId++}`,
      target,
      system: false,
      ...this.clean(changes, target),
      updatedAt: new Date()
    };
    // An action is no use without its page, so the page comes with it (D8).
    const page = this.forTarget(`${target.module.id}:view`);
    const added = page ? [permission.id, page.id] : [permission.id];
    const assignments = new Map(this.assignments());
    for (const { id } of chosen) {
      assignments.set(id, new Set([...(assignments.get(id) ?? []), ...added]));
    }
    this.permissions.update((permissions) => [...permissions, permission]);
    this.assignments.set(assignments);
    return permission;
  }

  async update(id: string, changes: PermissionChanges): Promise<Permission> {
    await this.rolesService.list('');
    const permission = this.findCustom(id);
    const updated: Permission = {
      ...permission,
      ...this.clean(changes, permission.target),
      updatedAt: new Date()
    };
    this.permissions.update((permissions) =>
      permissions.map((candidate) => (candidate.id === id ? updated : candidate))
    );
    return updated;
  }

  /** Also removes the sidebar link that came with it. */
  async remove(id: string): Promise<void> {
    const roles = await this.rolesService.list('');
    const permission = this.findCustom(id);
    const roleCount = this.details(permission, roles).roles.length;
    if (roleCount > 0) {
      throw new PermissionInUseError(roleCount);
    }
    this.permissions.update((permissions) => permissions.filter((candidate) => candidate.id !== id));
  }

  // From the current roles, so a deleted role no longer counts.
  private details(permission: Permission, roles: readonly Role[]): PermissionDetails {
    return {
      permission,
      roles: roles.filter(({ id }) => this.assignments().get(id)?.has(permission.id))
    };
  }

  private find(id: string): Permission {
    const permission = this.permissions().find((candidate) => candidate.id === id);
    if (!permission) {
      throw new PermissionNotFoundError();
    }
    return permission;
  }

  private findCustom(id: string): Permission {
    const permission = this.find(id);
    if (permission.system) {
      throw new SystemPermissionError();
    }
    return permission;
  }

  private forTarget(targetId: string): Permission | undefined {
    return this.permissions().find(({ target }) => target.id === targetId);
  }

  /** Trims the text. A link must lead to the permission's own page, and a page has at most one. */
  private clean(changes: PermissionChanges, target: PermissionTarget): PermissionChanges {
    const { name, description, menuEntry } = changes;
    if (menuEntry) {
      if (target.action !== 'view' || menuEntry.route !== target.module.route) {
        throw new Error('A sidebar link must lead to the page its permission controls');
      }
      const taken =
        navPages.some(({ route }) => route === menuEntry.route) ||
        this.permissions().some(
          (other) => other.target.id !== target.id && other.menuEntry?.route === menuEntry.route
        );
      if (taken) {
        throw new MenuEntryTakenError();
      }
    }
    return {
      name: name.trim(),
      description: description.trim(),
      menuEntry: menuEntry && {
        ...menuEntry,
        labels: {
          en: menuEntry.labels.en.trim(),
          ru: menuEntry.labels.ru.trim(),
          tg: menuEntry.labels.tg.trim(),
          'uz-Cyrl': menuEntry.labels['uz-Cyrl'].trim()
        }
      }
    };
  }
}
