import { EnvironmentProviders, Provider, isDevMode } from '@angular/core';
import { TranslocoService, provideTransloco } from '@jsverse/transloco';

import { provideLanguageSync } from './active-language';
import { defaultLanguage, languages } from './languages';
import { TranslationLoader } from './translation-loader';

// Provided once, on the shared lazy route in core/foundation.routes.ts, never in app.config.ts, to
// keep Transloco out of the initial bundle. TranslocoService is listed because it's providedIn
// root, where its dependencies wouldn't exist.
export function provideI18n(): (Provider | EnvironmentProviders)[] {
  return [
    provideTransloco({
      config: {
        availableLangs: languages.map((language) => language.code),
        defaultLang: defaultLanguage,
        fallbackLang: defaultLanguage,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: { useFallbackTranslation: true }
      },
      loader: TranslationLoader
    }),
    TranslocoService,
    provideLanguageSync()
  ];
}
