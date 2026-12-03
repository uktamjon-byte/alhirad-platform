import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection
} from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { TitleStrategy, provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { PageTitleStrategy } from './core/page-title/page-title-strategy';
import { Preferences } from './core/preferences/preferences';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    // PrimeNG components animate through @angular/animations. It must be in the root: provided on a
    // lazy route, the animation renderer broke change detection there (zoneless), so lists stopped
    // updating after a sort or page change. The async variant loads the engine itself lazily.
    provideAnimationsAsync(),
    // Synchronous, so the saved theme applies before the first render and before any lazy chunk.
    provideAppInitializer(() => inject(Preferences).restore()),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    { provide: TitleStrategy, useExisting: PageTitleStrategy }
  ]
};
