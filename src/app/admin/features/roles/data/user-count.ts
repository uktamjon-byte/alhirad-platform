import { formatNumber, pluralKey } from '../../../../core/i18n/intl-format';
import { LanguageCode } from '../../../../core/i18n/languages';

/** "3 users", as a key and its formatted count, with the plural form of the interface language. */
export function userCountText(count: number, language: LanguageCode): { key: string; count: string } {
  const key = pluralKey(count, language, {
    one: 'rolesPage.userCountOne',
    few: 'rolesPage.userCountFew',
    many: 'rolesPage.userCountMany',
    other: 'rolesPage.userCountOther'
  });
  return { key, count: formatNumber(count, language) };
}
