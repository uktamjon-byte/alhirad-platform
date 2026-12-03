import {
  DestroyRef,
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { PrimeNG } from 'primeng/config';

import { AppPreset } from './app-preset';

/**
 * Sets up PrimeNG for one interface: the app's theme preset, and PrimeNG's own text (paginator and
 * select labels) following the interface language. Provided on each interface's route, never in
 * the root, so PrimeNG and its theme stay out of the initial bundle.
 *
 * Not providePrimeNG(): it applies its config in an app initializer, and app initializers don't run
 * for lazy route providers, so the config would be silently ignored.
 */
export function providePrimeNgSetup(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      const primeng = inject(PrimeNG);
      const transloco = inject(TranslocoService);

      primeng.setConfig({
        theme: { preset: AppPreset, options: { darkModeSelector: '[data-bs-theme="dark"]' } }
      });

      // Runs once the active language's file has loaded, and again after each language change.
      transloco
        .selectTranslation()
        .pipe(takeUntilDestroyed(inject(DestroyRef)))
        .subscribe(() => {
          const t = (key: string, params?: Record<string, unknown>) => transloco.translate(key, params);
          primeng.setTranslation({
            emptyMessage: t('common.select.empty'),
            emptyFilterMessage: t('common.select.noMatches'),
            clear: t('common.clear'),
            aria: {
              ...primeng.translation.aria,
              firstPageLabel: t('common.pagination.first'),
              lastPageLabel: t('common.pagination.last'),
              nextPageLabel: t('common.pagination.next'),
              prevPageLabel: t('common.pagination.previous'),
              previousPageLabel: t('common.pagination.previous'),
              rowsPerPageLabel: t('common.pagination.perPage'),
              jumpToPageDropdownLabel: t('common.pagination.jumpToPage'),
              // PrimeNG fills in {page} itself.
              pageLabel: t('common.pagination.page', { page: '{page}' })
            }
          });
        });
    })
  ]);
}
