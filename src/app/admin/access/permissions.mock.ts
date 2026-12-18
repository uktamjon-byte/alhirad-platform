// MOCK DATA. Sample permissions and assignments until a backend exists. The assignments are NOT a
// proposed role matrix, which is an open question (15-permissions.md). Deleted together with
// PermissionsService's in-memory store.

import { permissionTargets } from './permission-targets';
import { Permission } from './permissions.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
const failingSearch = 'error';

export function isFailingSearch(search: string): boolean {
  return search.trim().toLocaleLowerCase() === failingSearch;
}

/** Left without a permission, so that creating one can be tried. */
const freeTargets = new Set([
  'groups:delete',
  'levels:delete',
  'aiDashboard:changeDefaults',
  'profile:view'
]);

/** Custom samples: one that roles have, and one that no role has, so both delete paths show. */
const customPermissions: Readonly<Record<string, { name: string; description: string }>> = {
  'students:delete': {
    name: 'Remove students',
    description: 'For staff who close student records.'
  },
  'library:download': { name: 'Download materials', description: '' }
};
const unusedTarget = 'library:download';

export function createMockPermissions(): Permission[] {
  const day = 24 * 60 * 60 * 1000;
  return permissionTargets
    .filter((target) => !freeTargets.has(target.id))
    .map((target, index) => {
      const custom = customPermissions[target.id];
      return {
        id: `permission-${index + 1}`,
        target,
        system: !custom,
        name: custom?.name ?? '',
        description: custom?.description ?? '',
        menuEntry: null,
        updatedAt: new Date(Date.now() - (custom ? 5 : 60) * day)
      };
    });
}

/** The mock user's role, Administrator, until a session says who is signed in. */
export const mockUserRoleId = 'role-3';

// Role ids as in roles.mock.ts. The three admin roles have everything that's in use.
const fullAccessRoles = ['role-1', 'role-2', 'role-3'];
const sampleAccess: Readonly<Record<string, readonly string[]>> = {
  'role-4': ['dashboard:view', 'students:view', 'groups:view', 'themes:view', 'library:view'],
  'role-6': ['themes:view', 'themes:create', 'themes:edit', 'library:view', 'library:upload'],
  'role-7': ['dashboard:view', 'students:view', 'students:create', 'students:edit']
};

/** The permission ids each role has, by role id. */
export function createMockAssignments(permissions: readonly Permission[]): Map<string, Set<string>> {
  const idsOf = (include: (targetId: string) => boolean) =>
    new Set(permissions.filter(({ target }) => include(target.id)).map(({ id }) => id));
  return new Map([
    ...fullAccessRoles.map(
      (roleId) => [roleId, idsOf((targetId) => targetId !== unusedTarget)] as const
    ),
    ...Object.entries(sampleAccess).map(
      ([roleId, targetIds]) => [roleId, idsOf((targetId) => targetIds.includes(targetId))] as const
    )
  ]);
}
