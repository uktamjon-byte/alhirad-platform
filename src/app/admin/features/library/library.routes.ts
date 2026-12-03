import { Routes } from '@angular/router';

import { LibraryService } from './data/library.service';
import { LibraryPage } from './pages/library-page/library-page';

// Title and breadcrumb are set where admin.routes.ts claims this path; empty-path children
// inherit them.
export const libraryRoutes: Routes = [
  { path: '', component: LibraryPage, providers: [LibraryService] }
];
