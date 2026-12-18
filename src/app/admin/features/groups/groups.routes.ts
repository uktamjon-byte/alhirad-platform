import { Routes } from '@angular/router';

import { requireAccess } from '../../access/access';
import { Crumb } from '../../admin-navigation';
import { unsavedChangesGuard } from '../../../shared/guards/unsaved-changes.guard';
import { GroupsService } from './data/groups.service';
import { GroupFormPage } from './pages/group-form-page/group-form-page';
import { GroupViewPage } from './pages/group-view-page/group-view-page';
import { GroupsPage } from './pages/groups-page/groups-page';

// Dashboard › Groups › <page>. The group's name as the last crumb waits for data-driven
// breadcrumbs (architecture.md).
function crumbs(label: string): Crumb[] {
  return [
    { label: 'admin.nav.dashboard', route: '/dashboard' },
    { label: 'admin.nav.groups', route: '/groups' },
    { label }
  ];
}

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. GroupsService sits on the parent, so the list, form, and view share it.
export const groupsRoutes: Routes = [
  {
    path: '',
    providers: [GroupsService],
    children: [
      { path: '', component: GroupsPage },
      {
        path: 'new',
        component: GroupFormPage,
        title: 'admin.actions.createGroup',
        data: { breadcrumb: crumbs('groups.crumbs.create') },
        canActivate: [requireAccess('groups:create')],
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: ':id',
        component: GroupViewPage,
        title: 'groups.crumbs.group',
        data: { breadcrumb: crumbs('groups.crumbs.group') }
      },
      {
        path: ':id/edit',
        component: GroupFormPage,
        title: 'groups.form.editTitle',
        data: { breadcrumb: crumbs('groups.crumbs.edit') },
        canActivate: [requireAccess('groups:edit')],
        canDeactivate: [unsavedChangesGuard]
      }
    ]
  }
];
