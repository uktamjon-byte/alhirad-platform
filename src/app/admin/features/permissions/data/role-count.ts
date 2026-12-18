import { formatNumber, pluralKey } from '../../../../core/i18n/intl-format';
import { LanguageCode } from '../../../../core/i18n/languages';

/** "3 roles", as a key and its formatted count, with the plural form of the interface language. */
export function roleCountText(count: number, language: LanguageCode): { key: string; count: string } {
  const key = pluralKey(count, language, {
    one: 'permissions.roleCountOne',
    few: 'permissions.roleCountFew',
    many: 'permissions.roleCountMany',
    other: 'permissions.roleCountOther'
  });
  return { key, count: formatNumber(count, language) };
}
