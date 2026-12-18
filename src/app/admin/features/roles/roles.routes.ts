import { Routes } from '@angular/router';

import { unsavedChangesGuard } from '../../../shared/guards/unsaved-changes.guard';
import { requireAccess } from '../../access/access';
import { Crumb } from '../../admin-navigation';
import { RolePage } from './pages/role-page/role-page';
import { RolePermissionsPage } from './pages/role-permissions-page/role-permissions-page';
import { RolesPage } from './pages/roles-page/roles-page';

// Dashboard › Roles & permissions › Roles › Role. The role's name as the last crumb waits for
// data-driven breadcrumbs (architecture.md).
const roleCrumbs = (label: string): Crumb[] => [
  { label: 'admin.nav.dashboard', route: '/dashboard' },
  { label: 'admin.nav.rolesPermissions' },
  { label: 'admin.nav.roles', route: '/roles' },
  { label }
];

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. RolesService is provided in admin.routes.ts, because permissions use it too.
export const rolesRoutes: Routes = [
  { path: '', component: RolesPage },
  {
    path: ':id',
    component: RolePage,
    title: 'rolesPage.crumbs.role',
    data: { breadcrumb: roleCrumbs('rolesPage.crumbs.role') }
  },
  {
    path: ':id/permissions',
    component: RolePermissionsPage,
    title: 'rolesPage.crumbs.permissions',
    data: { breadcrumb: roleCrumbs('rolesPage.crumbs.permissions') },
    canActivate: [requireAccess('permissions:assign')],
    canDeactivate: [unsavedChangesGuard]
  }
];
