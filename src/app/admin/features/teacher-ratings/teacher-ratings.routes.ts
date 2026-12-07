import { Routes } from '@angular/router';

import { TeacherRatingsService } from './data/teacher-ratings.service';
import { TeacherPage } from './pages/teacher-page/teacher-page';
import { TeacherRatingsPage } from './pages/teacher-ratings-page/teacher-ratings-page';

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. TeacherRatingsService sits on the parent, so both pages share it.
// The teacher's name as the last crumb waits for data-driven breadcrumbs (architecture.md).
export const teacherRatingsRoutes: Routes = [
  {
    path: '',
    providers: [TeacherRatingsService],
    children: [
      { path: '', component: TeacherRatingsPage },
      {
        path: ':teacherId',
        component: TeacherPage,
        title: 'teacherRatings.crumbs.teacher',
        data: {
          breadcrumb: [
            { label: 'admin.nav.dashboard', route: '/dashboard' },
            { label: 'admin.nav.teacherRatings', route: '/teacher-ratings' },
            { label: 'teacherRatings.crumbs.teacher' }
          ]
        }
      }
    ]
  }
];
