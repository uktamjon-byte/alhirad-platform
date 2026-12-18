import { Routes } from '@angular/router';

import { requireAccess } from '../../access/access';
import { Crumb } from '../../admin-navigation';
import { unsavedChangesGuard } from '../../../shared/guards/unsaved-changes.guard';
import { TeachersService } from './data/teachers.service';
import { TeacherFormPage } from './pages/teacher-form-page/teacher-form-page';
import { TeacherProfilePage } from './pages/teacher-profile-page/teacher-profile-page';
import { TeachersPage } from './pages/teachers-page/teachers-page';

// Dashboard › Users › Teachers › <page>. The teacher's name as the last crumb waits for data-driven
// breadcrumbs (architecture.md).
function crumbs(label: string): Crumb[] {
  return [
    { label: 'admin.nav.dashboard', route: '/dashboard' },
    { label: 'admin.nav.users' },
    { label: 'admin.nav.teachers', route: '/users/teachers' },
    { label }
  ];
}

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. TeachersService sits on the parent, so the list, profile, and form share it.
export const teachersRoutes: Routes = [
  {
    path: '',
    providers: [TeachersService],
    children: [
      { path: '', component: TeachersPage },
      {
        path: 'new',
        component: TeacherFormPage,
        title: 'admin.actions.addTeacher',
        data: { breadcrumb: crumbs('teachers.crumbs.add') },
        canActivate: [requireAccess('teachers:create')],
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: ':id',
        component: TeacherProfilePage,
        title: 'teachers.crumbs.teacher',
        data: { breadcrumb: crumbs('teachers.crumbs.teacher') }
      },
      {
        path: ':id/edit',
        component: TeacherFormPage,
        title: 'teachers.form.editTitle',
        data: { breadcrumb: crumbs('teachers.crumbs.edit') },
        canActivate: [requireAccess('teachers:edit')],
        canDeactivate: [unsavedChangesGuard]
      }
    ]
  }
];
