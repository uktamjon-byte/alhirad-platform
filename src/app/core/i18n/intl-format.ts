// Formats numbers, file sizes, dates, and plural choices for the interface language with the
// browser's Intl API, so no locale data or plugin is bundled. See code-standards.md → Localization.
//
// Chrome and Edge have no Tajik data, and Intl silently falls back to the browser's own language
// when a locale is missing. So every formatter checks support first and falls back on purpose.

import { LanguageCode } from './languages';

// CLDR gives Tajik the same separators as Russian: 12 345,6.
const numberFallback = 'ru';

export interface PluralKeys {
  one: string;
  few: string;
  many: string;
  other: string;
}

function numberLocale(language: LanguageCode): string {
  return Intl.NumberFormat.supportedLocalesOf(language).length > 0 ? language : numberFallback;
}

export function formatNumber(
  value: number,
  language: LanguageCode,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(numberLocale(language), options).format(value);
}

/** One decimal place, always shown, such as "4,0" in Russian. For averages. */
export function formatDecimal(value: number, language: LanguageCode): string {
  return formatNumber(value, language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** A fraction from 0 to 1 as a whole percentage, such as "45 %" in Russian. */
export function formatPercent(fraction: number, language: LanguageCode): string {
  return new Intl.NumberFormat(numberLocale(language), {
    style: 'percent',
    maximumFractionDigits: 0
  }).format(fraction);
}

const sizeUnits =['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/** Binary steps (1 KB = 1024 bytes), one decimal from KB up, such as "2,4 MB". */
export function formatFileSize(bytes: number, language: LanguageCode): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < sizeUnits.length - 1) {
    value /= 1024;
    unit++;
  }
  return new Intl.NumberFormat(numberLocale(language), {
    style: 'unit',
    unit: sizeUnits[unit],
    unitDisplay: 'short',
    maximumFractionDigits: unit === 0 ? 0 : 1
  }).format(value);
}

/** A short date such as "12 Mar 2026"; numbers only (12.03.2026) where the language has no data. */
export function formatDate(date: Date, language: LanguageCode): string {
  if (Intl.DateTimeFormat.supportedLocalesOf(language).length > 0) {
    return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date);
  }
  return new Intl.DateTimeFormat(numberFallback, { dateStyle: 'short' }).format(date);
}

/** Date and time, for a title attribute. */
export function formatDateTime(date: Date, language: LanguageCode): string {
  const locale =
    Intl.DateTimeFormat.supportedLocalesOf(language).length > 0 ? language : numberFallback;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

/**
 * Picks the translation key for `count`. Callers write all four keys in full, so the i18n checker
 * sees them, and every language file defines all four. Languages without plural data use `other`.
 */
export function pluralKey(count: number, language: LanguageCode, keys: PluralKeys): string {
  if (Intl.PluralRules.supportedLocalesOf(language).length === 0) {
    return keys.other;
  }
  const category = new Intl.PluralRules(language).select(count);
  return category === 'one' || category === 'few' || category === 'many' ? keys[category] : keys.other;
}
