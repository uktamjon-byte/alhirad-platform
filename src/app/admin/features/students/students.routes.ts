import { Routes } from '@angular/router';

import { Crumb } from '../../admin-navigation';
import { unsavedChangesGuard } from '../../../shared/guards/unsaved-changes.guard';
import { StudentsService } from './data/students.service';
import { StudentFormPage } from './pages/student-form-page/student-form-page';
import { StudentProfilePage } from './pages/student-profile-page/student-profile-page';
import { StudentsPage } from './pages/students-page/students-page';

// Dashboard › Users › Students › <page>. The student's name as the last crumb waits for
// data-driven breadcrumbs (architecture.md).
function crumbs(label: string): Crumb[] {
  return [
    { label: 'admin.nav.dashboard', route: '/dashboard' },
    { label: 'admin.nav.users' },
    { label: 'admin.nav.students', route: '/users/students' },
    { label }
  ];
}

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. StudentsService sits on the parent, so the list, profile, and form share it.
export const studentsRoutes: Routes = [
  {
    path: '',
    providers: [StudentsService],
    children: [
      { path: '', component: StudentsPage },
      {
        path: 'new',
        component: StudentFormPage,
        title: 'admin.actions.addStudent',
        data: { breadcrumb: crumbs('students.crumbs.add') },
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: ':id',
        component: StudentProfilePage,
        title: 'students.crumbs.student',
        data: { breadcrumb: crumbs('students.crumbs.student') }
      },
      {
        path: ':id/edit',
        component: StudentFormPage,
        title: 'students.form.editTitle',
        data: { breadcrumb: crumbs('students.crumbs.edit') },
        canDeactivate: [unsavedChangesGuard]
      }
    ]
  }
];
