import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';

import { LanguageCode } from './languages';

// Dynamic imports keep each language in its own chunk, so only the active one downloads.
const translations: Record<LanguageCode, () => Promise<{ default: Translation }>> = {
  en: () => import('./translations/en.json'),
  ru: () => import('./translations/ru.json'),
  tg: () => import('./translations/tg.json'),
  'uz-Cyrl': () => import('./translations/uz-Cyrl.json')
};

@Injectable({ providedIn: 'root' })
export class TranslationLoader implements TranslocoLoader {
  getTranslation(language: string): Promise<Translation> {
    return translations[language as LanguageCode]().then((file) => file.default);
  }
}
