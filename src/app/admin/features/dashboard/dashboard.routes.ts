import { Routes } from '@angular/router';

import { DashboardService } from './data/dashboard.service';
import { DashboardPage } from './pages/dashboard-page/dashboard-page';

// The title and breadcrumb are set where admin.routes.ts claims this path; the empty-path child
// inherits them.
export const dashboardRoutes: Routes = [
  { path: '', providers: [DashboardService], component: DashboardPage }
];
