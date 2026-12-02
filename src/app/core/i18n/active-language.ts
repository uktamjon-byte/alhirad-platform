import { EnvironmentProviders, effect, inject, provideEnvironmentInitializer } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { Preferences } from '../preferences/preferences';

// Loads the saved language before the first render. Always resolves true: a failed download falls
// back to English, and must never leave the app unable to navigate.
export const activeLanguageResolver: ResolveFn<boolean> = async () => {
  const transloco = inject(TranslocoService);
  const language = inject(Preferences).language();
  transloco.setActiveLang(language);
  await firstValueFrom(transloco.load(language)).catch(() => undefined);
  return true;
};

// Preferences owns the chosen language, and Transloco follows it, including later switches.
export function provideLanguageSync(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const transloco = inject(TranslocoService);
    const preferences = inject(Preferences);
    effect(() => transloco.setActiveLang(preferences.language()));
  });
}
