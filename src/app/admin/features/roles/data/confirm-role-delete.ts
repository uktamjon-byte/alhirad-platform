import { formatNumber, pluralKey } from '../../../../core/i18n/intl-format';
import { LanguageCode } from '../../../../core/i18n/languages';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { Role, RoleInUseError } from './roles.models';
import { RolesService } from './roles.service';

/** `outdated` means users were given the role since the page loaded, so it should load again. */
export type RoleDeleteResult = 'deleted' | 'kept' | 'outdated';

/**
 * Deletes a custom role after asking, as the dialog's action, so the dialog shows the busy state and
 * any error. Used by the list and the details page.
 *
 * A role that users have can't be deleted (D4). Then an alert says so and nothing changes. The
 * service refuses it too, because the count on the page can be out of date.
 */
export async function confirmRoleDelete(
  dialogs: ConfirmDialog,
  roles: RolesService,
  role: Role,
  language: LanguageCode
): Promise<RoleDeleteResult> {
  if (role.userCount > 0) {
    await alertInUse(dialogs, role.name, role.userCount, language);
    return 'kept';
  }
  let usersNow = 0;
  const confirmed = await dialogs.confirm({
    title: 'rolesPage.delete.title',
    message: 'rolesPage.delete.message',
    params: { name: role.name },
    confirmLabel: 'rolesPage.actions.delete',
    tone: 'danger',
    action: async () => {
      try {
        await roles.remove(role.id);
      } catch (error) {
        if (!(error instanceof RoleInUseError)) {
          throw error;
        }
        usersNow = error.userCount;
      }
    }
  });
  if (usersNow > 0) {
    await alertInUse(dialogs, role.name, usersNow, language);
    return 'outdated';
  }
  return confirmed ? 'deleted' : 'kept';
}

function alertInUse(
  dialogs: ConfirmDialog,
  name: string,
  userCount: number,
  language: LanguageCode
): Promise<void> {
  return dialogs.alert({
    title: 'rolesPage.delete.blockedTitle',
    message: pluralKey(userCount, language, {
      one: 'rolesPage.delete.blockedMessageOne',
      few: 'rolesPage.delete.blockedMessageFew',
      many: 'rolesPage.delete.blockedMessageMany',
      other: 'rolesPage.delete.blockedMessageOther'
    }),
    params: { name, count: formatNumber(userCount, language) }
  });
}
