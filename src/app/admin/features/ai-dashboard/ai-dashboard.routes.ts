import { Routes } from '@angular/router';

import { AiDashboardService } from './data/ai-dashboard.service';
import { AiDashboardPage } from './pages/ai-dashboard-page/ai-dashboard-page';

// The title and breadcrumb are set where admin.routes.ts claims this path; the empty-path child
// inherits them.
export const aiDashboardRoutes: Routes = [
  { path: '', providers: [AiDashboardService], component: AiDashboardPage }
];
