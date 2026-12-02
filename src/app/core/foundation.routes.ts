import { Routes } from '@angular/router';

import { activeLanguageResolver } from './i18n/active-language';
import { provideI18n } from './i18n/i18n.config';
import { NotFoundPage } from './not-found/not-found-page';
import { provideTranslatedTitle } from './page-title/translated-title';

// The shared parent of every interface: admin now, authentication and student later. It's lazy, so
// Transloco stays out of the initial bundle, and each interface below is its own lazy chunk, so
// none downloads another's code. Guards belong on the interfaces, never here.
export const foundationRoutes: Routes = [
  {
    path: '',
    providers: [...provideI18n(), provideTranslatedTitle()],
    resolve: { language: activeLanguageResolver },
    children: [
      // Future interfaces go before admin, which matches every URL that starts at the root.
      {
        path: '',
        loadChildren: () => import('../admin/admin.routes').then((m) => m.adminRoutes)
      },
      { path: '**', title: 'status.notFoundTitle', component: NotFoundPage }
    ]
  }
];
