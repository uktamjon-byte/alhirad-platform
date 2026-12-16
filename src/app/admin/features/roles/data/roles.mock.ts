// MOCK DATA. The five system roles (product-overview.md §B.2) and two sample custom roles, until a
// backend exists. User counts are sample numbers with no user records behind them. System roles have
// no description, because how they differ is an open question (14-roles.md). Deleted together with
// RolesService's in-memory store.

import { Role, SystemRoleKey } from './roles.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
const failingSearch = 'error';

export function isFailingSearch(search: string): boolean {
  return search.trim().toLocaleLowerCase() === failingSearch;
}

type Row = [
  systemKey: SystemRoleKey | null,
  name: string,
  description: string,
  userCount: number,
  daysAgo: number
];

const rows: readonly Row[] = [
  ['admin', 'Admin', '', 2, 60],
  ['mainAdmin', 'Main admin', '', 1, 60],
  ['administrator', 'Administrator', '', 4, 60],
  ['teacher', 'Teacher', '', 15, 60],
  ['student', 'Student', '', 60, 60],
  [null, 'Content editor', 'Prepares themes, tasks, and library materials.', 0, 6],
  [null, 'Front desk', 'Answers visitors and keeps student records up to date.', 3, 12]
];

export function createMockRoles(): Role[] {
  const day = 24 * 60 * 60 * 1000;
  return rows.map(([systemKey, name, description, userCount, daysAgo], index) => ({
    id: `role-${index + 1}`,
    systemKey,
    name,
    description,
    userCount,
    updatedAt: new Date(Date.now() - daysAgo * day)
  }));
}
