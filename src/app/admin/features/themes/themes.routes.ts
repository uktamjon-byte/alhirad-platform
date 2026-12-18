import { Routes } from '@angular/router';

import { requireAccess } from '../../access/access';
import { Crumb } from '../../admin-navigation';
import { ThemesService } from './data/themes.service';
import { unsavedChangesGuard } from '../../../shared/guards/unsaved-changes.guard';
import { ThemeFormPage } from './pages/theme-form-page/theme-form-page';
import { ThemeViewPage } from './pages/theme-view-page/theme-view-page';
import { ThemesPage } from './pages/themes-page/themes-page';

// Dashboard › Themes › <page>. The theme's own title as the last crumb waits for data-driven
// breadcrumbs (01-design-system.md, B10).
function crumbs(label: string): Crumb[] {
  return [
    { label: 'admin.nav.dashboard', route: '/dashboard' },
    { label: 'admin.nav.themes', route: '/themes' },
    { label }
  ];
}

// The list's title and breadcrumb are set where admin.routes.ts claims this path; the empty-path
// child inherits them. ThemesService sits on the parent, so the list, form, and view share it.
export const themesRoutes: Routes = [
  {
    path: '',
    providers: [ThemesService],
    children: [
      { path: '', component: ThemesPage },
      {
        path: 'new',
        component: ThemeFormPage,
        title: 'admin.actions.createTheme',
        data: { breadcrumb: crumbs('themes.crumbs.create') },
        canActivate: [requireAccess('themes:create')],
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: ':id',
        component: ThemeViewPage,
        title: 'themes.crumbs.theme',
        data: { breadcrumb: crumbs('themes.crumbs.theme') }
      },
      {
        path: ':id/edit',
        component: ThemeFormPage,
        title: 'themes.form.editTitle',
        data: { breadcrumb: crumbs('themes.crumbs.edit') },
        canActivate: [requireAccess('themes:edit')],
        canDeactivate: [unsavedChangesGuard]
      }
    ]
  }
];
