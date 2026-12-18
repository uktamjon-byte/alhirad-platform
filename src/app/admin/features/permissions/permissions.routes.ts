import { Routes } from '@angular/router';

import { unsavedChangesGuard } from '../../../shared/guards/unsaved-changes.guard';
import { requireAccess } from '../../access/access';
import { Crumb } from '../../admin-navigation';
import { PermissionFormPage } from './pages/permission-form-page/permission-form-page';
import { PermissionPage } from './pages/permission-page/permission-page';
import { PermissionsPage } from './pages/permissions-page/permissions-page';

// Dashboard › Roles & permissions › Permissions › …
const crumbs = (label: string): Crumb[] => [
  { label: 'admin.nav.dashboard', route: '/dashboard' },
  { label: 'admin.nav.rolesPermissions' },
  { label: 'admin.nav.permissions', route: '/permissions' },
  { label }
];

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. PermissionsService is provided there too, because the sidebar uses it.
export const permissionsRoutes: Routes = [
  { path: '', component: PermissionsPage },
  {
    path: 'new',
    component: PermissionFormPage,
    title: 'admin.actions.createPermission',
    data: { breadcrumb: crumbs('permissions.crumbs.create') },
    canActivate: [requireAccess('permissions:create')],
    canDeactivate: [unsavedChangesGuard]
  },
  {
    path: ':id',
    component: PermissionPage,
    title: 'permissions.crumbs.permission',
    data: { breadcrumb: crumbs('permissions.crumbs.permission') }
  },
  {
    path: ':id/edit',
    component: PermissionFormPage,
    title: 'permissions.form.editTitle',
    data: { breadcrumb: crumbs('permissions.crumbs.edit') },
    canActivate: [requireAccess('permissions:edit')],
    canDeactivate: [unsavedChangesGuard]
  }
];
