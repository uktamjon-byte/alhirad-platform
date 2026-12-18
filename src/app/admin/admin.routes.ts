import { inject } from '@angular/core';
import { Route, Routes } from '@angular/router';

import { providePrimeNgSetup } from '../shared/primeng/primeng-setup';
import { ConfirmDialog } from '../shared/ui/confirm-dialog/confirm-dialog';
import { Access, requireAccess } from './access/access';
import { permissionModules } from './access/permission-targets';
import { PermissionsService } from './access/permissions.service';
import { AdminLayout } from './admin-layout/admin-layout';
import { Crumb, breadcrumbFor, navPages } from './admin-navigation';
import { AdminPlaceholderPage } from './admin-placeholder-page/admin-placeholder-page';
import { RolesService } from './features/roles/data/roles.service';

// Real feature routes, matched before any placeholder. A feature claims its path and everything
// under it, so no placeholder is generated there. Admin features live in admin/features/; the
// Library below is the example to follow.
const featureRoutes: Routes = [
  {
    path: 'dashboard',
    title: 'admin.nav.dashboard',
    data: { breadcrumb: breadcrumbFor('admin.nav.dashboard') },
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((m) => m.dashboardRoutes)
  },
  {
    path: 'library',
    title: 'admin.nav.library',
    data: { breadcrumb: breadcrumbFor('admin.nav.library') },
    loadChildren: () =>
      import('./features/library/library.routes').then((m) => m.libraryRoutes)
  },
  {
    path: 'levels',
    title: 'admin.nav.levels',
    data: { breadcrumb: breadcrumbFor('admin.nav.levels') },
    loadChildren: () => import('./features/levels/levels.routes').then((m) => m.levelsRoutes)
  },
  {
    path: 'themes',
    title: 'admin.nav.themes',
    data: { breadcrumb: breadcrumbFor('admin.nav.themes') },
    loadChildren: () => import('./features/themes/themes.routes').then((m) => m.themesRoutes)
  },
  {
    path: 'groups',
    title: 'admin.nav.groups',
    data: { breadcrumb: breadcrumbFor('admin.nav.groups') },
    loadChildren: () => import('./features/groups/groups.routes').then((m) => m.groupsRoutes)
  },
  {
    path: 'users/students',
    title: 'admin.nav.students',
    data: { breadcrumb: breadcrumbFor('admin.nav.students', 'admin.nav.users') },
    loadChildren: () =>
      import('./features/students/students.routes').then((m) => m.studentsRoutes)
  },
  {
    path: 'users/teachers',
    title: 'admin.nav.teachers',
    data: { breadcrumb: breadcrumbFor('admin.nav.teachers', 'admin.nav.users') },
    loadChildren: () =>
      import('./features/teachers/teachers.routes').then((m) => m.teachersRoutes)
  },
  {
    path: 'roles',
    title: 'admin.nav.roles',
    data: { breadcrumb: breadcrumbFor('admin.nav.roles', 'admin.nav.rolesPermissions') },
    loadChildren: () => import('./features/roles/roles.routes').then((m) => m.rolesRoutes)
  },
  {
    path: 'permissions',
    title: 'admin.nav.permissions',
    data: { breadcrumb: breadcrumbFor('admin.nav.permissions', 'admin.nav.rolesPermissions') },
    loadChildren: () =>
      import('./features/permissions/permissions.routes').then((m) => m.permissionsRoutes)
  },
  {
    path: 'teacher-ratings',
    title: 'admin.nav.teacherRatings',
    data: { breadcrumb: breadcrumbFor('admin.nav.teacherRatings', 'admin.nav.insights') },
    loadChildren: () =>
      import('./features/teacher-ratings/teacher-ratings.routes').then((m) => m.teacherRatingsRoutes)
  },
  {
    path: 'ai-dashboard',
    title: 'admin.nav.aiDashboard',
    data: { breadcrumb: breadcrumbFor('admin.nav.aiDashboard', 'admin.nav.insights') },
    loadChildren: () =>
      import('./features/ai-dashboard/ai-dashboard.routes').then((m) => m.aiDashboardRoutes)
  }
];

function isClaimed(path: string): boolean {
  return featureRoutes.some((route) => path === route.path || path.startsWith(`${route.path}/`));
}

// Temporary: stands in for each page until its feature exists. Delete this,
// AdminPlaceholderPage, and admin-shell.mock.ts once every page is a real feature.
function placeholderRoute(path: string, title: string, breadcrumb: Crumb[]): Route {
  return { path, title, component: AdminPlaceholderPage, data: { breadcrumb } };
}

const placeholderRoutes: Routes = [
  ...navPages.map((page) => placeholderRoute(page.route.slice(1), page.label, page.breadcrumb)),
  placeholderRoute('profile', 'admin.nav.profile', breadcrumbFor('admin.nav.profile'))
].filter((route) => !isClaimed(route.path ?? ''));

// Every page checks access to itself, and so do the pages under it, such as details. Both guards are
// needed: a placeholder has no children, and moving between a feature's own pages runs only the
// second. Forms check their action as well, in the feature's routes.
function guarded(route: Route): Route {
  const module = permissionModules.find((candidate) => candidate.route === `/${route.path}`);
  if (!module) {
    throw new Error(`No permission module for the page /${route.path}`);
  }
  const guard = requireAccess(`${module.id}:view`);
  return { ...route, canActivate: [guard], canActivateChild: [guard] };
}

// No '**' here: unknown URLs fall through to the shared Not Found page in core/foundation.routes.ts.
export const adminRoutes: Routes = [
  {
    path: '',
    component: AdminLayout,
    // On the route rather than the root, so dialogs and PrimeNG get this interface's Transloco
    // instance, and PrimeNG stays out of the initial bundle. Roles and permissions are here because
    // the sidebar and several features share them.
    providers: [ConfirmDialog, providePrimeNgSetup(), RolesService, PermissionsService, Access],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () => inject(Access).landingPage() ?? '/no-access'
      },
      ...[...featureRoutes, ...placeholderRoutes].map(guarded)
    ]
  }
];
