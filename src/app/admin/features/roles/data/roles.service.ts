import { Injectable } from '@angular/core';

import { createMockRoles, isFailingSearch } from './roles.mock';
import {
  DuplicateNameError,
  Role,
  RoleChanges,
  RoleInUseError,
  RoleNotFoundError,
  SystemRoleError
} from './roles.models';

// The Roles feature's only data access. Provided on the admin route, because
// PermissionsService and the permission pages list roles too.
//
// MOCK: an in-memory store with simulated latency. Moving to HTTP changes only this file. It is NOT
// an API contract; see 14-roles.md. The backend must enforce every rule here itself.
@Injectable()
export class RolesService {
  private roles: Role[] = createMockRoles();
  private nextId = this.roles.length + 1;

  /**
   * Every role. The page searches, filters, and orders them, because system names are translated in
   * the browser (D8). `search` only lets the mock fail on "error", for review.
   */
  async list(search: string): Promise<readonly Role[]> {
    await latency();
    if (isFailingSearch(search)) {
      throw new Error('Mock list failure');
    }
    return this.roles;
  }

  async get(id: string): Promise<Role> {
    await latency();
    return this.find(id);
  }

  async create(changes: RoleChanges): Promise<Role> {
    await latency();
    const role: Role = {
      id: `role-${this.nextId++}`,
      systemKey: null,
      ...clean(changes),
      userCount: 0,
      updatedAt: new Date()
    };
    this.assertUniqueName(role);
    this.roles = [...this.roles, role];
    return role;
  }

  async update(id: string, changes: RoleChanges): Promise<Role> {
    await latency();
    const updated: Role = { ...this.findCustom(id), ...clean(changes), updatedAt: new Date() };
    this.assertUniqueName(updated);
    this.roles = this.roles.map((role) => (role.id === id ? updated : role));
    return updated;
  }

  async remove(id: string): Promise<void> {
    await latency();
    const role = this.findCustom(id);
    if (role.userCount > 0) {
      throw new RoleInUseError(role.userCount);
    }
    this.roles = this.roles.filter((candidate) => candidate.id !== id);
  }

  private find(id: string): Role {
    const role = this.roles.find((candidate) => candidate.id === id);
    if (!role) {
      throw new RoleNotFoundError();
    }
    return role;
  }

  private findCustom(id: string): Role {
    const role = this.find(id);
    if (role.systemKey) {
      throw new SystemRoleError();
    }
    return role;
  }

  private assertUniqueName({ id, name }: Role): void {
    const key = name.toLocaleLowerCase();
    if (this.roles.some((role) => role.id !== id && role.name.toLocaleLowerCase() === key)) {
      throw new DuplicateNameError();
    }
  }
}

function clean(changes: RoleChanges): RoleChanges {
  return { name: changes.name.trim(), description: changes.description.trim() };
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}
