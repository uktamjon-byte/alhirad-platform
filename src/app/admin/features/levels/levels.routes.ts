import { Routes } from '@angular/router';

import { LevelsService } from './data/levels.service';
import { LevelsPage } from './pages/levels-page/levels-page';

// Title and breadcrumb are set where admin.routes.ts claims this path; empty-path children
// inherit them.
export const levelsRoutes: Routes = [{ path: '', component: LevelsPage, providers: [LevelsService] }];
