export type LanguageCode = 'en' | 'ru' | 'tg' | 'uz-Cyrl';

export interface Language {
  code: LanguageCode;
  label: string;
}

export const defaultLanguage: LanguageCode = 'en';

// Labels stay in their own language, so people can always find theirs.
export const languages: readonly Language[] = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'tg', label: 'Тоҷикӣ' },
  { code: 'uz-Cyrl', label: 'Ўзбекча' }
];
