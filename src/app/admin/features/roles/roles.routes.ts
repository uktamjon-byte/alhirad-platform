import { Routes } from '@angular/router';

import { Crumb } from '../../admin-navigation';
import { RolesService } from './data/roles.service';
import { RolePage } from './pages/role-page/role-page';
import { RolesPage } from './pages/roles-page/roles-page';

// Dashboard › Roles › Role. The role's name as the last crumb waits for data-driven breadcrumbs
// (architecture.md).
const roleCrumbs: Crumb[] = [
  { label: 'admin.nav.dashboard', route: '/dashboard' },
  { label: 'admin.nav.roles', route: '/roles' },
  { label: 'rolesPage.crumbs.role' }
];

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. RolesService sits on the parent, so the list and details share it.
export const rolesRoutes: Routes = [
  {
    path: '',
    providers: [RolesService],
    children: [
      { path: '', component: RolesPage },
      {
        path: ':id',
        component: RolePage,
        title: 'rolesPage.crumbs.role',
        data: { breadcrumb: roleCrumbs }
      }
    ]
  }
];
