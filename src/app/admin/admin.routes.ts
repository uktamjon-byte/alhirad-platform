import { Route, Routes } from '@angular/router';

import { AdminLayout } from './admin-layout/admin-layout';
import { Crumb, breadcrumbFor, navPages } from './navigation';
import { PlaceholderPage } from './placeholder-page/placeholder-page';

// Real feature routes, matched before any placeholder. A feature claims its path and everything
// under it, so no placeholder is generated there. For example:
// { path: 'groups', loadChildren: () => import('../features/groups/groups.routes').then((m) => m.groupsRoutes) },
const featureRoutes: Routes = [];

function isClaimed(path: string): boolean {
  return featureRoutes.some((route) => path === route.path || path.startsWith(`${route.path}/`));
}

// Temporary: stands in for each page until its feature exists. Delete this, PlaceholderPage, and
// shell.mock.ts once every page is a real feature.
function placeholderRoute(path: string, title: string, breadcrumb: Crumb[]): Route {
  return { path, title, component: PlaceholderPage, data: { breadcrumb } };
}

const placeholderRoutes: Routes = [
  ...navPages.map((page) => placeholderRoute(page.route.slice(1), page.label, page.breadcrumb)),
  placeholderRoute('profile', 'nav.profile', breadcrumbFor('nav.profile'))
].filter((route) => !isClaimed(route.path ?? ''));

// No '**' here: unknown URLs fall through to the shared Not Found page in core/foundation.routes.ts.
export const adminRoutes: Routes = [
  {
    path: '',
    component: AdminLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      ...featureRoutes,
      ...placeholderRoutes
    ]
  }
];
