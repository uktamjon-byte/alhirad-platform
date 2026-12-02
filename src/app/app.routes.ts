import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./core/foundation.routes').then((m) => m.foundationRoutes)
  }
];
